#!/usr/bin/env python3
"""convert-hero-images.py — raw generated PNGs -> JPEG q82 hero assets.

Usage: python3 -I convert-hero-images.py <src-dir> <out-dir> <id1> [<id2> ...]
Writes <out-dir>/<id>-wide.jpg (from <id>-wide.png) and <id>-tall.jpg.
JPEG q82, sRGB, exact source dimensions (1536x768 / 768x1536).
"""
import os
import sys
from PIL import Image


def convert(src_dir: str, out_dir: str, slide_id: str) -> list:
    written = []
    for orient in ("wide", "tall"):
        src = os.path.join(src_dir, f"{slide_id}-{orient}.png")
        dst = os.path.join(out_dir, f"{slide_id}-{orient}.jpg")
        if not os.path.exists(src):
            print(f"SKIP missing {src}")
            continue
        with Image.open(src) as im:
            im = im.convert("RGB")
            expected = (1536, 768) if orient == "wide" else (768, 1536)
            if im.size != expected:
                print(f"WARN {slide_id}-{orient}: size {im.size} != {expected}")
            im.save(dst, "JPEG", quality=82, optimize=True, progressive=True)
        written.append(dst)
        print(f"wrote {dst} ({os.path.getsize(dst)} bytes)")
    return written


if __name__ == "__main__":
    if len(sys.argv) < 4:
        sys.exit(__doc__)
    os.makedirs(sys.argv[2], exist_ok=True)
    for sid in sys.argv[3:]:
        convert(sys.argv[1], sys.argv[2], sid)
