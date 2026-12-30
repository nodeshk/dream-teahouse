#!/usr/bin/env python3
"""ComfyUI <-> agent-sprite-forge bridge route (local Z-Image Turbo).

Generates a single image via a local/LAN ComfyUI server (default: http://172.18.30.155:8188,
using z_image_turbo_bf16.safetensors + qwen_3_4b.safetensors + ae.safetensors) and prints one
ASCII JSON line compatible with agent-sprite-forge's route_media.py contract.

Optional --reference enables img2img (LoadImage -> ImageScale -> VAEEncode -> KSampler).
Optional --cutout runs local rembg (birefnet-general-lite) with main-component filtering and
clean alpha output without altering the upstream agent-sprite-forge skills folder.
"""
from __future__ import annotations

import argparse
import hashlib
import io
import json
import mimetypes
import os
from pathlib import Path
import random
import shutil
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import uuid

import numpy as np
from PIL import Image
try:
    from scipy import ndimage
except Exception:
    ndimage = None


def _round16(n: int) -> int:
    return max(64, int(round(n / 16.0)) * 16)


def _parse_size(spec: str) -> tuple[int, int]:
    parts = spec.lower().split("x", 1)
    if len(parts) != 2:
        raise ValueError(f"Invalid --size '{spec}', expected WxH")
    return _round16(int(parts[0])), _round16(int(parts[1]))


def _http_json(url: str, data: dict | None = None, timeout: int = 30) -> dict:
    if data is not None:
        raw = json.dumps(data).encode("utf-8")
        req = urllib.request.Request(
            url,
            data=raw,
            headers={"Content-Type": "application/json; charset=utf-8"},
            method="POST",
        )
    else:
        req = urllib.request.Request(url, method="GET")
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8"))


def _upload_image(server: str, ref_path: Path) -> str:
    boundary = f"----ForgeComfy{uuid.uuid4().hex}"
    mime = mimetypes.guess_type(str(ref_path))[0] or "image/png"
    file_bytes = ref_path.read_bytes()
    upload_name = f"forge_ref_{ref_path.stem}_{uuid.uuid4().hex[:6]}{ref_path.suffix or '.png'}"

    body = io.BytesIO()
    body.write(f"--{boundary}\r\n".encode("ascii"))
    body.write(f'Content-Disposition: form-data; name="image"; filename="{upload_name}"\r\n'.encode("utf-8"))
    body.write(f"Content-Type: {mime}\r\n\r\n".encode("ascii"))
    body.write(file_bytes)
    body.write(f"\r\n--{boundary}\r\n".encode("ascii"))
    body.write(b'Content-Disposition: form-data; name="overwrite"\r\n\r\ntrue\r\n')
    body.write(f"--{boundary}--\r\n".encode("ascii"))

    req = urllib.request.Request(
        f"{server}/upload/image",
        data=body.getvalue(),
        headers={"Content-Type": f"multipart/form-data; boundary={boundary}"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=60) as resp:
        meta = json.loads(resp.read().decode("utf-8"))
    subfolder = meta.get("subfolder") or ""
    name = meta["name"]
    return f"{subfolder}/{name}" if subfolder else name


def _build_workflow(
    prompt: str,
    width: int,
    height: int,
    seed: int,
    steps: int,
    cfg: float,
    shift: float,
    denoise: float,
    ref_name: str | None,
    prefix: str,
) -> dict:
    wf: dict = {
        "1": {
            "class_type": "UNETLoader",
            "inputs": {
                "unet_name": "z_image_turbo_bf16.safetensors",
                "weight_dtype": "default",
            },
        },
        "2": {
            "class_type": "ModelSamplingAuraFlow",
            "inputs": {"model": ["1", 0], "shift": float(shift)},
        },
        "3": {
            "class_type": "CLIPLoader",
            "inputs": {"clip_name": "qwen_3_4b.safetensors", "type": "lumina2"},
        },
        "4": {"class_type": "VAELoader", "inputs": {"vae_name": "ae.safetensors"}},
        "5": {"class_type": "CLIPTextEncode", "inputs": {"clip": ["3", 0], "text": prompt}},
        "6": {"class_type": "ConditioningZeroOut", "inputs": {"conditioning": ["5", 0]}},
    }

    if ref_name:
        wf["70"] = {"class_type": "LoadImage", "inputs": {"image": ref_name}}
        wf["71"] = {
            "class_type": "ImageScale",
            "inputs": {
                "image": ["70", 0],
                "upscale_method": "lanczos",
                "width": int(width),
                "height": int(height),
                "crop": "center",
            },
        }
        wf["7"] = {"class_type": "VAEEncode", "inputs": {"pixels": ["71", 0], "vae": ["4", 0]}}
        eff_denoise = float(denoise)
    else:
        wf["7"] = {
            "class_type": "EmptySD3LatentImage",
            "inputs": {"width": int(width), "height": int(height), "batch_size": 1},
        }
        eff_denoise = 1.0

    wf["8"] = {
        "class_type": "KSampler",
        "inputs": {
            "model": ["2", 0],
            "positive": ["5", 0],
            "negative": ["6", 0],
            "latent_image": ["7", 0],
            "seed": int(seed),
            "steps": int(steps),
            "cfg": float(cfg),
            "sampler_name": "euler",
            "scheduler": "simple",
            "denoise": eff_denoise,
        },
    }
    wf["9"] = {"class_type": "VAEDecode", "inputs": {"samples": ["8", 0], "vae": ["4", 0]}}
    wf["11"] = {
        "class_type": "SaveImage",
        "inputs": {"images": ["9", 0], "filename_prefix": prefix},
    }
    return wf


def _keep_main_component(img: Image.Image, alpha_thresh: int = 24, dilate_px: int = 2) -> Image.Image:
    if ndimage is None:
        return img
    arr = np.array(img.convert("RGBA"))
    alpha = arr[:, :, 3]
    fg = alpha >= alpha_thresh
    labeled, num_features = ndimage.label(fg)
    if num_features <= 1:
        return img

    h, w = alpha.shape
    sizes = ndimage.sum(fg, labeled, range(1, num_features + 1))
    max_sz = float(np.max(sizes)) if len(sizes) else 0.0

    # Keep the largest component plus any secondary parts that are >= 8% of it (e.g., floating hat/lid/fan tip)
    keep_mask = np.zeros_like(fg, dtype=bool)
    for idx in range(1, num_features + 1):
        sz = float(sizes[idx - 1])
        if sz >= max_sz * 0.08 and sz >= 40:
            keep_mask |= labeled == idx
    if not keep_mask.any():
        keep_mask = labeled == (int(np.argmax(sizes)) + 1)

    if dilate_px > 0:
        keep_mask = ndimage.binary_dilation(keep_mask, iterations=dilate_px)
    arr[~keep_mask, 3] = 0
    return Image.fromarray(arr, mode="RGBA")


def _floodfill_backdrop_cutout(src_img: Image.Image, inner_tol: float = 18.0, outer_tol: float = 34.0) -> Image.Image:
    """Corner-sampled flat backdrop floodfill matte with soft edge ramp + decontamination.
    Handles flat solid Z-Image backdrops without requiring rembg or scipy.
    """
    from collections import deque

    rgb_img = src_img.convert("RGB")
    arr = np.array(rgb_img, dtype=np.float32)
    h, w, _ = arr.shape

    # Sample background color from the four 12x12 corner patches
    p = min(12, max(4, min(h, w) // 20))
    samples = np.concatenate(
        [
            arr[:p, :p].reshape(-1, 3),
            arr[:p, -p:].reshape(-1, 3),
            arr[-p:, :p].reshape(-1, 3),
            arr[-p:, -p:].reshape(-1, 3),
        ],
        axis=0,
    )
    bg = np.median(samples, axis=0)
    dist = np.linalg.norm(arr - bg[None, None, :], axis=2)

    # Floodfill connected exterior background pixels from all edges
    visited = np.zeros((h, w), dtype=bool)
    bg_mask = np.zeros((h, w), dtype=bool)
    q = deque()
    seed_tol = outer_tol * 0.78
    for x in range(w):
        for y in (0, h - 1):
            if dist[y, x] <= seed_tol and not visited[y, x]:
                visited[y, x] = True
                q.append((y, x))
    for y in range(1, h - 1):
        for x in (0, w - 1):
            if dist[y, x] <= seed_tol and not visited[y, x]:
                visited[y, x] = True
                q.append((y, x))

    while q:
        cy, cx = q.popleft()
        bg_mask[cy, cx] = True
        for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
            if 0 <= ny < h and 0 <= nx < w and not visited[ny, nx]:
                if dist[ny, nx] <= outer_tol:
                    visited[ny, nx] = True
                    q.append((ny, nx))

    # Clear enclosed flat backdrop holes (e.g. between stool/table/cart legs & wheel spokes)
    hole_mask = (dist <= inner_tol * 0.85) & (~bg_mask)
    bg_all = bg_mask | hole_mask

    # Soft alpha ramp within 1px band of bg_all
    near_bg = np.zeros((h, w), dtype=bool)
    near_bg[1:, :] |= bg_all[:-1, :]
    near_bg[:-1, :] |= bg_all[1:, :]
    near_bg[:, 1:] |= bg_all[:, :-1]
    near_bg[:, :-1] |= bg_all[:, 1:]
    edge_band = near_bg & (~bg_all)

    alpha = np.full((h, w), 255.0, dtype=np.float32)
    alpha[bg_all] = 0.0
    ramp = np.clip((dist - inner_tol * 0.7) / max(1.0, (outer_tol - inner_tol * 0.7)), 0.0, 1.0)
    alpha[edge_band] = ramp[edge_band] * 255.0

    # Gentle color decontamination on semi-transparent fringe pixels
    rgba = np.zeros((h, w, 4), dtype=np.uint8)
    out_rgb = arr.copy()
    fringe = edge_band & (alpha > 8) & (alpha < 245)
    a_norm = (alpha[fringe, None] / 255.0).clip(0.15, 1.0)
    out_rgb[fringe] = np.clip((arr[fringe] - (1.0 - a_norm) * bg[None, :]) / a_norm, 0, 255)

    rgba[:, :, :3] = out_rgb.astype(np.uint8)
    rgba[:, :, 3] = np.clip(alpha, 0, 255).astype(np.uint8)
    rgba[rgba[:, :, 3] < 16, 3] = 0
    return Image.fromarray(rgba, mode="RGBA")


def _cutout_rgba(src_img: Image.Image, model_name: str) -> Image.Image:
    try:
        import rembg

        session = rembg.new_session(model_name)
        out = rembg.remove(src_img.convert("RGB"), session=session)
        if not isinstance(out, Image.Image):
            out = Image.open(io.BytesIO(out)).convert("RGBA")
        else:
            out = out.convert("RGBA")
        out = _keep_main_component(out, alpha_thresh=24, dilate_px=1)
        arr = np.array(out)
        arr[arr[:, :, 3] < 16, 3] = 0
        return Image.fromarray(arr, mode="RGBA")
    except Exception:
        return _floodfill_backdrop_cutout(src_img)


def _atomic_save_png(img: Image.Image, target: Path) -> None:
    tmp = target.with_name(f"{target.stem}.{uuid.uuid4().hex[:6]}.tmp.png")
    img.save(tmp, format="PNG", optimize=True)
    for attempt in range(5):
        try:
            tmp.replace(target)
            return
        except OSError:
            if attempt == 4:
                raise
            time.sleep(0.5)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    g = parser.add_mutually_exclusive_group(required=True)
    g.add_argument("--prompt", help="Positive prompt text")
    g.add_argument("--prompt-file", type=Path, help="UTF-8 prompt text file")
    parser.add_argument("--reference", type=Path, help="Optional reference image for img2img")
    parser.add_argument("--denoise", type=float, default=0.65, help="Denoise strength when --reference is set")
    parser.add_argument("--size", default="768x768", help="Target image size WxH")
    parser.add_argument("--seed", type=int, default=None, help="Random seed")
    parser.add_argument("--steps", type=int, default=9, help="Sampler steps")
    parser.add_argument("--cfg", type=float, default=1.0, help="CFG scale")
    parser.add_argument("--shift", type=float, default=3.0, help="ModelSamplingAuraFlow shift")
    parser.add_argument("--server", default="http://172.18.30.155:8188", help="ComfyUI server base URL")
    parser.add_argument("--cutout", action="store_true", help="Remove background locally via rembg")
    parser.add_argument("--rembg-model", default="birefnet-general-lite", help="rembg model name")
    parser.add_argument("--timeout", type=int, default=240, help="Timeout seconds per image")
    parser.add_argument("--out-dir", type=Path, required=True, help="Output directory")
    parser.add_argument("--overwrite", action="store_true", help="Allow writing into an existing --out-dir")
    args = parser.parse_args()

    out_dir: Path = args.out_dir
    if out_dir.exists() and not args.overwrite:
        print(json.dumps({"status": "error", "error": f"out-dir already exists: {out_dir}"}))
        return 2
    out_dir.mkdir(parents=True, exist_ok=True)

    prompt = args.prompt if args.prompt is not None else args.prompt_file.read_text(encoding="utf-8").strip()
    if not prompt:
        print(json.dumps({"status": "error", "error": "empty prompt"}))
        return 2

    width, height = _parse_size(args.size)
    seed = int(args.seed) if args.seed is not None else random.randint(1, 2**31 - 1)
    server = args.server.rstrip("/")

    ref_name = None
    if args.reference is not None:
        if not args.reference.is_file():
            print(json.dumps({"status": "error", "error": f"reference not found: {args.reference}"}))
            return 2
        ref_name = _upload_image(server, args.reference)

    prefix = f"dream_teahouse_forge/{out_dir.name}_{seed}"
    wf = _build_workflow(
        prompt=prompt,
        width=width,
        height=height,
        seed=seed,
        steps=args.steps,
        cfg=args.cfg,
        shift=args.shift,
        denoise=args.denoise,
        ref_name=ref_name,
        prefix=prefix,
    )

    t0 = time.time()
    resp = _http_json(f"{server}/prompt", data={"prompt": wf}, timeout=30)
    prompt_id = resp.get("prompt_id")
    if not prompt_id:
        raise RuntimeError(f"ComfyUI returned no prompt_id: {resp}")

    deadline = t0 + args.timeout
    saved_img = None
    while time.time() < deadline:
        time.sleep(1.5)
        hist = _http_json(f"{server}/history/{prompt_id}", timeout=15)
        if prompt_id in hist:
            entry = hist[prompt_id]
            status = entry.get("status") or {}
            if status.get("status_str") == "error":
                raise RuntimeError(f"ComfyUI error for {prompt_id}: {status}")
            imgs = ((entry.get("outputs") or {}).get("11") or {}).get("images") or []
            if imgs:
                saved_img = imgs[0]
                break

    if not saved_img:
        raise RuntimeError(f"Timed out waiting for ComfyUI prompt {prompt_id}")

    qs = urllib.parse.urlencode(
        {
            "filename": saved_img["filename"],
            "subfolder": saved_img.get("subfolder", ""),
            "type": saved_img.get("type", "output"),
        }
    )
    with urllib.request.urlopen(f"{server}/view?{qs}", timeout=60) as r:
        raw_bytes = r.read()

    raw_path = out_dir / "raw.png"
    art_path = out_dir / "generated.png"
    img = Image.open(io.BytesIO(raw_bytes))

    if args.cutout:
        _atomic_save_png(img.convert("RGB"), raw_path)
        img_out = _cutout_rgba(img, args.rembg_model)
        _atomic_save_png(img_out, art_path)
        final_bytes = art_path.read_bytes()
        final_size = [img_out.width, img_out.height]
    else:
        img_rgb = img.convert("RGB")
        _atomic_save_png(img_rgb, art_path)
        final_bytes = art_path.read_bytes()
        final_size = [img_rgb.width, img_rgb.height]

    sha = hashlib.sha256(final_bytes).hexdigest()
    (out_dir / "prompt.txt").write_text(prompt + "\n", encoding="utf-8")
    meta = {
        "status": "ok",
        "route": "local:comfyui",
        "server": server,
        "model": "z_image_turbo_bf16.safetensors",
        "seed": seed,
        "steps": args.steps,
        "cfg": args.cfg,
        "shift": args.shift,
        "denoise": float(args.denoise) if ref_name else 1.0,
        "reference": str(args.reference) if args.reference else None,
        "cutout": bool(args.cutout),
        "rembg_model": args.rembg_model if args.cutout else None,
        "artifact": str(art_path),
        "sha256": sha,
        "size": final_size,
        "bytes": len(final_bytes),
        "elapsedSec": round(time.time() - t0, 2),
        "estimateUsd": 0.0,
    }
    (out_dir / "route-meta.json").write_text(json.dumps(meta, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(meta, ensure_ascii=True))
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception as exc:
        print(f"error: comfyui: {exc}", file=sys.stderr)
        sys.exit(1)
