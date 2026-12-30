import argparse
import os
import shutil
import sys
import time
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
import rembg


PILOT_TARGETS = [
    "assets/icons/dishes/d10.png",
    "assets/bosses/fish_overlord.png",
    "assets/icons/furniture/round_table.png",
]


def make_checkerboard(width: int, height: int, tile: int = 16) -> Image.Image:
    ys = np.arange(height)[:, None] // tile
    xs = np.arange(width)[None, :] // tile
    grid = ((xs + ys) % 2 == 0)
    arr = np.empty((height, width, 4), dtype=np.uint8)
    arr[grid] = (204, 204, 204, 255)
    arr[~grid] = (153, 153, 153, 255)
    return Image.fromarray(arr, mode="RGBA")


def compute_alpha_stats(img: Image.Image) -> dict:
    rgba = img.convert("RGBA")
    arr = np.array(rgba)
    alpha = arr[:, :, 3]
    total = alpha.size
    trans = int(np.sum(alpha < 10))
    semi = int(np.sum((alpha >= 10) & (alpha <= 245)))
    opaque = int(np.sum(alpha > 245))
    h, w = alpha.shape
    corners = (
        int(alpha[0, 0]),
        int(alpha[0, w - 1]),
        int(alpha[h - 1, 0]),
        int(alpha[h - 1, w - 1]),
    )
    return {
        "width": w,
        "height": h,
        "trans_pct": round(trans * 100.0 / total, 2),
        "semi_pct": round(semi * 100.0 / total, 2),
        "opaque_pct": round(opaque * 100.0 / total, 2),
        "corners": corners,
        "corners_transparent": all(c < 10 for c in corners),
    }


def build_qa_sheet(entries: list, out_path: Path, tile_size: int = 512) -> None:
    cols = 3
    header_h = 34
    label_h = 26
    pad = 14
    width = pad + cols * (tile_size + pad)
    height = header_h + pad + len(entries) * (label_h + tile_size + pad)

    sheet = Image.new("RGBA", (width, height), (36, 19, 11, 255))
    draw = ImageDraw.Draw(sheet)

    headers = ["ORIGINAL (OPAQUE)", "CUTOUT ON CHECKERBOARD", "CUTOUT ON LACQUER #3B2318"]
    for c, text in enumerate(headers):
        x = pad + c * (tile_size + pad)
        draw.text((x + 8, 10), text, fill=(240, 202, 114, 255))

    checker = make_checkerboard(tile_size, tile_size, 16)
    lacquer = Image.new("RGBA", (tile_size, tile_size), (59, 35, 24, 255))

    for r, entry in enumerate(entries):
        y0 = header_h + pad + r * (label_h + tile_size + pad)
        rel = entry["rel"]
        st = entry["stats"]
        row_label = (
            f"{rel}  |  {entry['model']}  |  {entry['seconds']:.1f}s  |  "
            f"trans={st['trans_pct']}% semi={st['semi_pct']}% op={st['opaque_pct']}% corners={st['corners']}"
        )
        draw.text((pad, y0 + 5), row_label, fill=(246, 235, 212, 255))
        y_img = y0 + label_h

        orig_img = Image.open(entry["backup_path"]).convert("RGBA")
        cut_img = Image.open(entry["target_path"]).convert("RGBA")

        orig_fit = orig_img.resize((tile_size, tile_size), Image.Resampling.LANCZOS)
        cut_fit = cut_img.resize((tile_size, tile_size), Image.Resampling.LANCZOS)

        # Col 1: Original
        sheet.paste(orig_fit, (pad, y_img))

        # Col 2: Checkerboard
        comp_cb = Image.alpha_composite(checker.copy(), cut_fit)
        sheet.paste(comp_cb, (pad + (tile_size + pad), y_img))

        # Col 3: Dark Lacquer #3B2318
        comp_lq = Image.alpha_composite(lacquer.copy(), cut_fit)
        sheet.paste(comp_lq, (pad + 2 * (tile_size + pad), y_img))

    out_path.parent.mkdir(parents=True, exist_ok=True)
    sheet.convert("RGB").save(out_path, format="PNG")


def init_session(primary_model: str):
    candidates = [primary_model]
    if primary_model != "isnet-general-use":
        candidates.append("isnet-general-use")
    last_err = None
    for m in candidates:
        try:
            print(f"Loading rembg session '{m}' on CPUExecutionProvider...", flush=True)
            t0 = time.time()
            sess = rembg.new_session(m, providers=["CPUExecutionProvider"])
            print(f"Session '{m}' ready in {time.time() - t0:.1f}s.", flush=True)
            return m, sess
        except Exception as exc:
            last_err = exc
            print(f"  !! Failed to load model '{m}': {exc}", flush=True)
    raise RuntimeError(f"Unable to initialize any rembg model: {last_err}")


def main() -> int:
    parser = argparse.ArgumentParser(description="Neural RGBA cutout tool using rembg")
    parser.add_argument("--pilot", action="store_true", help="Run the 3-item pilot set")
    parser.add_argument("--paths", nargs="*", default=[], help="Relative asset paths")
    parser.add_argument("--model", default="birefnet-general-lite", help="rembg model name")
    parser.add_argument("--alpha-matting", action="store_true", help="Enable pymatting alpha matting")
    parser.add_argument("--backup-dir", default="tools/opaque_backup", help="Write-once opaque backup directory")
    parser.add_argument("--qa-out", default="", help="Optional path for QA contact sheet PNG")
    parser.add_argument("--allow-opaque-corners", action="store_true", help="Skip strict transparent-corner rejection")
    args = parser.parse_args()

    repo_root = Path(__file__).resolve().parent.parent
    targets = PILOT_TARGETS if args.pilot else list(args.paths)
    if not targets:
        print("Error: specify --pilot or --paths <rel1> <rel2> ...", file=sys.stderr)
        return 1

    active_model, session = init_session(args.model)
    backup_root = repo_root / Path(args.backup_dir)
    results = []

    for rel in targets:
        norm_rel = rel.replace("\\", "/")
        target_path = repo_root / Path(norm_rel)
        if not target_path.exists():
            raise FileNotFoundError(f"Target asset not found: {target_path}")

        backup_path = backup_root / Path(norm_rel)
        backup_path.parent.mkdir(parents=True, exist_ok=True)
        if not backup_path.exists():
            shutil.copy2(target_path, backup_path)
            print(f"Backed up original -> {args.backup_dir}/{norm_rel}", flush=True)

        src_img = Image.open(backup_path).convert("RGBA")
        t0 = time.time()
        cut_img = rembg.remove(
            src_img,
            session=session,
            post_process_mask=True,
            alpha_matting=bool(args.alpha_matting),
        ).convert("RGBA")
        elapsed = time.time() - t0

        stats = compute_alpha_stats(cut_img)
        print(
            f"[{norm_rel}] {active_model} in {elapsed:.1f}s | "
            f"{stats['width']}x{stats['height']} | "
            f"trans={stats['trans_pct']}% semi={stats['semi_pct']}% op={stats['opaque_pct']}% | "
            f"corners={stats['corners']}",
            flush=True,
        )

        if stats["trans_pct"] < 1.0:
            raise RuntimeError(f"Cutout rejected for {norm_rel}: transparent area too small ({stats['trans_pct']}%)")
        if not args.allow_opaque_corners and not stats["corners_transparent"]:
            raise RuntimeError(f"Cutout rejected for {norm_rel}: corners not transparent {stats['corners']}")

        tmp_path = target_path.with_suffix(".cutout.tmp.png")
        cut_img.save(tmp_path, format="PNG")
        os.replace(tmp_path, target_path)

        orig_kb = round(backup_path.stat().st_size / 1024.0, 1)
        cut_kb = round(target_path.stat().st_size / 1024.0, 1)
        results.append({
            "rel": norm_rel,
            "model": active_model,
            "seconds": round(elapsed, 1),
            "orig_kb": orig_kb,
            "cut_kb": cut_kb,
            "stats": stats,
            "backup_path": backup_path,
            "target_path": target_path,
        })

    if args.qa_out:
        qa_path = Path(args.qa_out)
        build_qa_sheet(results, qa_path, tile_size=512)
        print(f"\nQA contact sheet saved -> {qa_path}", flush=True)

    print("\n=== CUTOUT SUMMARY ===")
    for r in results:
        st = r["stats"]
        print(
            f"{r['rel']} | {r['model']} | {r['seconds']:.1f}s | "
            f"{st['width']}x{st['height']} | {r['orig_kb']}KB -> {r['cut_kb']}KB | "
            f"trans={st['trans_pct']}% semi={st['semi_pct']}% op={st['opaque_pct']}% | corners={st['corners']}"
        )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
