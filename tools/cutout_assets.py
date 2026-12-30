import argparse
import os
import shutil
import sys
import time
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
import rembg
from scipy import ndimage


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


def keep_main_connected_component(img: Image.Image, alpha_thresh: int = 20, dilate_px: int = 2) -> Image.Image:
    arr = np.array(img.convert("RGBA"))
    alpha = arr[:, :, 3]
    fg = alpha >= alpha_thresh
    labeled, num_features = ndimage.label(fg)
    if num_features <= 1:
        return img

    h, w = alpha.shape
    y0, y1 = int(h * 0.20), int(h * 0.95)
    x0, x1 = int(w * 0.25), int(w * 0.75)

    sizes = ndimage.sum(fg, labeled, range(1, num_features + 1))
    center_labels = set(np.unique(labeled[y0:y1, x0:x1])) - {0}

    best_label = None
    best_score = -1
    if center_labels:
        for lbl in center_labels:
            sz = float(sizes[lbl - 1])
            if sz > best_score:
                best_score = sz
                best_label = lbl
    else:
        best_label = int(np.argmax(sizes)) + 1

    keep_mask = (labeled == best_label)
    if dilate_px > 0:
        keep_mask = ndimage.binary_dilation(keep_mask, iterations=dilate_px)

    arr[:, :, 3] = np.where(keep_mask, alpha, 0)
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


def is_already_cutout(path: Path) -> bool:
    try:
        img = Image.open(path)
        if img.mode not in ("RGBA", "LA"):
            return False
        st = compute_alpha_stats(img)
        return st["corners_transparent"] and st["trans_pct"] >= 1.0
    except Exception:
        return False


def build_qa_sheet(entries: list, out_path: Path, tile_size: int = 400) -> None:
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
        cut_img = Image.open(entry["output_path"]).convert("RGBA")

        orig_fit = orig_img.resize((tile_size, tile_size), Image.Resampling.LANCZOS)
        cut_fit = cut_img.resize((tile_size, tile_size), Image.Resampling.LANCZOS)

        sheet.paste(orig_fit, (pad, y_img))
        sheet.paste(Image.alpha_composite(checker.copy(), cut_fit), (pad + (tile_size + pad), y_img))
        sheet.paste(Image.alpha_composite(lacquer.copy(), cut_fit), (pad + 2 * (tile_size + pad), y_img))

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


def expand_targets(repo_root: Path, args) -> list:
    targets = []
    if args.pilot:
        targets.extend(PILOT_TARGETS)
    if args.avatars:
        for sub in ("assets/avatars/water_margin", "assets/avatars/red_chamber"):
            folder = repo_root / Path(sub)
            if folder.exists():
                for p in sorted(folder.glob("*.png")):
                    targets.append(f"{sub}/{p.name}")
    if args.patrons:
        folder = repo_root / Path("assets/patrons")
        if folder.exists():
            for p in sorted(folder.glob("*.png")):
                targets.append(f"assets/patrons/{p.name}")
    if args.paths:
        targets.extend(args.paths)

    dedup = []
    seen = set()
    for t in targets:
        norm = t.replace("\\", "/")
        if norm not in seen:
            seen.add(norm)
            dedup.append(norm)
    return dedup


def main() -> int:
    parser = argparse.ArgumentParser(description="Neural RGBA cutout tool using rembg")
    parser.add_argument("--pilot", action="store_true", help="Run the 3-item pilot set")
    parser.add_argument("--avatars", action="store_true", help="Include all 180 staff avatars")
    parser.add_argument("--patrons", action="store_true", help="Include all 11 patron portraits")
    parser.add_argument("--paths", nargs="*", default=[], help="Relative asset paths")
    parser.add_argument("--model", default="birefnet-general-lite", help="rembg model name")
    parser.add_argument("--alpha-matting", action="store_true", help="Enable pymatting alpha matting")
    parser.add_argument("--soft-alpha", action="store_true", help="Preserve soft anti-aliased edges (post_process_mask=False)")
    parser.add_argument("--keep-main-component", action="store_true", help="Remove detached props/figures keeping main centered character")
    parser.add_argument("--skip-done", action="store_true", help="Skip targets that already have transparent RGBA corners")
    parser.add_argument("--no-overwrite", action="store_true", help="Do not overwrite target files; write previews if --preview-dir is set")
    parser.add_argument("--preview-dir", default="", help="Directory to save preview PNGs when --no-overwrite is used")
    parser.add_argument("--backup-dir", default="tools/opaque_backup", help="Write-once opaque backup directory")
    parser.add_argument("--qa-out", default="", help="Optional path for QA contact sheet PNG")
    parser.add_argument("--allow-opaque-corners", action="store_true", help="Skip strict transparent-corner rejection")
    args = parser.parse_args()

    repo_root = Path(__file__).resolve().parent.parent
    targets = expand_targets(repo_root, args)
    if not targets:
        print("Error: specify --pilot, --avatars, --patrons, or --paths <rel1> <rel2> ...", file=sys.stderr)
        return 1

    backup_root = repo_root / Path(args.backup_dir)
    preview_root = Path(args.preview_dir) if args.preview_dir else None

    if args.skip_done:
        todo = []
        skipped = 0
        for rel in targets:
            tp = repo_root / Path(rel)
            if tp.exists() and is_already_cutout(tp):
                skipped += 1
            else:
                todo.append(rel)
        print(f"Targets: {len(targets)} total | {skipped} already transparent (skipped) | {len(todo)} to process", flush=True)
        targets = todo
        if not targets:
            print("Nothing left to process.")
            return 0
    else:
        print(f"Targets: {len(targets)} | model={args.model} | soft_alpha={args.soft_alpha} | keep_main={args.keep_main_component} | no_overwrite={args.no_overwrite}", flush=True)

    active_model, session = init_session(args.model)
    results = []
    warnings = []
    total_count = len(targets)

    for idx, rel in enumerate(targets, 1):
        target_path = repo_root / Path(rel)
        if not target_path.exists():
            raise FileNotFoundError(f"Target asset not found: {target_path}")

        backup_path = backup_root / Path(rel)
        backup_path.parent.mkdir(parents=True, exist_ok=True)
        if not backup_path.exists():
            shutil.copy2(target_path, backup_path)

        src_img = Image.open(backup_path).convert("RGBA")
        t0 = time.time()
        cut_img = rembg.remove(
            src_img,
            session=session,
            post_process_mask=not bool(args.soft_alpha),
            alpha_matting=bool(args.alpha_matting),
        ).convert("RGBA")

        if args.soft_alpha:
            arr = np.array(cut_img)
            arr[:, :, 3] = np.where(arr[:, :, 3] < 12, 0, arr[:, :, 3])
            cut_img = Image.fromarray(arr, mode="RGBA")

        if args.keep_main_component:
            cut_img = keep_main_connected_component(cut_img, alpha_thresh=20, dilate_px=2)

        elapsed = time.time() - t0
        stats = compute_alpha_stats(cut_img)

        print(
            f"[{idx}/{total_count}] {rel} | {active_model} {elapsed:.1f}s | "
            f"trans={stats['trans_pct']}% semi={stats['semi_pct']}% op={stats['opaque_pct']}% | "
            f"corners={stats['corners']}",
            flush=True,
        )

        if stats["trans_pct"] < 1.0:
            warnings.append(f"LOW_TRANS {rel}: trans={stats['trans_pct']}%")
            if not args.no_overwrite:
                print(f"  !! WARNING: transparent area < 1% for {rel}; skipping overwrite.", flush=True)
                continue
        if not args.allow_opaque_corners and not stats["corners_transparent"]:
            warnings.append(f"OPAQUE_CORNER {rel}: corners={stats['corners']}")
            if not args.no_overwrite:
                print(f"  !! WARNING: corners not transparent for {rel} ({stats['corners']}); skipping overwrite.", flush=True)
                continue

        if args.no_overwrite:
            if preview_root is not None:
                out_path = preview_root / Path(rel)
                out_path.parent.mkdir(parents=True, exist_ok=True)
                cut_img.save(out_path, format="PNG")
            else:
                slug = rel.replace("/", "_").replace("\\", "_")
                out_dir = repo_root / "tools" / "_preview_tmp"
                out_dir.mkdir(parents=True, exist_ok=True)
                out_path = out_dir / slug
                cut_img.save(out_path, format="PNG")
        else:
            tmp_path = target_path.with_suffix(".cutout.tmp.png")
            cut_img.save(tmp_path, format="PNG")
            os.replace(tmp_path, target_path)
            out_path = target_path

        orig_kb = round(backup_path.stat().st_size / 1024.0, 1)
        cut_kb = round(out_path.stat().st_size / 1024.0, 1)
        results.append({
            "rel": rel,
            "model": active_model,
            "seconds": round(elapsed, 1),
            "orig_kb": orig_kb,
            "cut_kb": cut_kb,
            "stats": stats,
            "backup_path": backup_path,
            "output_path": out_path,
        })

    if args.qa_out and results:
        qa_path = Path(args.qa_out)
        build_qa_sheet(results, qa_path, tile_size=400 if len(results) <= 6 else 320)
        print(f"\nQA contact sheet saved -> {qa_path}", flush=True)

    print(f"\n=== CUTOUT SUMMARY ({len(results)} processed, {len(warnings)} warnings) ===")
    if len(results) <= 12:
        for r in results:
            st = r["stats"]
            print(
                f"{r['rel']} | {r['model']} | {r['seconds']:.1f}s | "
                f"{st['width']}x{st['height']} | {r['orig_kb']}KB -> {r['cut_kb']}KB | "
                f"trans={st['trans_pct']}% semi={st['semi_pct']}% op={st['opaque_pct']}% | corners={st['corners']}"
            )
    else:
        tot_s = sum(r["seconds"] for r in results)
        tot_orig = sum(r["orig_kb"] for r in results) / 1024.0
        tot_cut = sum(r["cut_kb"] for r in results) / 1024.0
        avg_trans = sum(r["stats"]["trans_pct"] for r in results) / len(results)
        print(f"Total time: {tot_s:.1f}s | Orig: {tot_orig:.1f}MB -> Cutout: {tot_cut:.1f}MB | Avg trans: {avg_trans:.1f}%")
    if warnings:
        print("WARNINGS:")
        for w in warnings:
            print("  " + w)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
