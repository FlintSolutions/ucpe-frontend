#!/usr/bin/env python3
"""
Converts all .png, .jpg, .jpeg images to .webp (without deleting originals)
and updates all import/src references in /src to use .webp,
commenting out the original line above the new one.
"""

import os
import re
import subprocess
import sys
from pathlib import Path

# ── Config ────────────────────────────────────────────────────────────────────
ROOT = Path(__file__).parent          # root of the React app
ASSETS_DIR = ROOT / "src"            # we search for images everywhere under src too
IMAGE_EXTENSIONS = {".png", ".jpg", ".jpeg"}
# ─────────────────────────────────────────────────────────────────────────────


def check_pillow():
    try:
        from PIL import Image
        return Image
    except ImportError:
        print("Pillow not found. Installing...")
        subprocess.check_call([sys.executable, "-m", "pip", "install", "Pillow"])
        from PIL import Image
        return Image


def convert_images(Image):
    """Walk the whole project and convert every image to .webp."""
    converted = []
    for path in ROOT.rglob("*"):
        if path.suffix.lower() in IMAGE_EXTENSIONS:
            webp_path = path.with_suffix(".webp")
            if webp_path.exists():
                print(f"  [skip] {path.relative_to(ROOT)}  →  already exists")
                continue
            try:
                img = Image.open(path).convert("RGBA")
                img.save(webp_path, "WEBP", quality=90)
                converted.append(path)
                print(f"  [ok]   {path.relative_to(ROOT)}  →  {webp_path.name}")
            except Exception as e:
                print(f"  [err]  {path.relative_to(ROOT)}: {e}")
    return converted


def update_sources():
    """
    In every .ts / .tsx / .js / .jsx / .css / .html file inside /src,
    replace lines that reference .png / .jpg / .jpeg with .webp,
    and comment out the original line just above.
    """
    pattern = re.compile(r'(\.png|\.jpg|\.jpeg)(?=["\'\s?)])', re.IGNORECASE)
    src_dir = ROOT / "src"
    extensions = {".ts", ".tsx", ".js", ".jsx", ".css", ".html", ".scss"}

    files_changed = 0

    for filepath in src_dir.rglob("*"):
        if filepath.suffix.lower() not in extensions:
            continue

        try:
            original = filepath.read_text(encoding="utf-8")
        except Exception:
            continue

        lines = original.splitlines(keepends=True)
        new_lines = []
        changed = False

        for line in lines:
            if pattern.search(line) and not line.lstrip().startswith("//"):
                # Build the commented-out original line
                # preserve indentation
                indent = len(line) - len(line.lstrip())
                comment = line[:indent] + "// " + line[indent:]
                new_line = pattern.sub(".webp", line)
                new_lines.append(comment)
                new_lines.append(new_line)
                changed = True
            else:
                new_lines.append(line)

        if changed:
            filepath.write_text("".join(new_lines), encoding="utf-8")
            print(f"  [updated] {filepath.relative_to(ROOT)}")
            files_changed += 1

    return files_changed


def main():
    Image = check_pillow()

    print("\n── Step 1 : Converting images to .webp ──────────────────────────────")
    converted = convert_images(Image)
    print(f"\n  Done. {len(converted)} image(s) converted.\n")

    print("── Step 2 : Updating references in /src ─────────────────────────────")
    files_changed = update_sources()
    print(f"\n  Done. {files_changed} file(s) updated.\n")

    print("All done! Original images were kept. ✓")


if __name__ == "__main__":
    main()