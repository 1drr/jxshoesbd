#!/usr/bin/env python3
"""
slice-icons.py — build the home-page category icon set (final pipeline).

Sources (AI-generated in one consistent flat-icon style, see
docs/agent/WORKLOG 2026-12-22 (c)): men and women are standalone
generations (the sheet's pump came out tilted); boys and girls come from
the 5-up icon sheet (clusters #3 and #4); babies is the horizontal bootie
edit.

Per icon:
  1. recolor: charcoal (stone-800) with alpha from luminance, white -> clear
  2. connected-component cleanup: keep only the LARGEST opaque blob — this
     removes the baked-in shadow ellipses / reflection echoes, which are
     separate blobs under the shoes
  3. binarize alpha (a >= 110 -> 255 else 0) so no faint shadow survives
  4. normalize height (matched optical size; the bootie slightly smaller
     since its silhouette carries more solid mass)

Output: public/img/categories/{men,women,boys,girls,babies}.png (transparent)
"""
from PIL import Image
import os
import sys

OUT_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "public", "img", "categories")
SHEET = "/tmp/shoe-icons-sheet2.png"      # boys (#3) + girls (#4)
SOURCES = {
    "men": "/tmp/men-oxford.png",
    "women": "/tmp/women-pump.png",
    "babies": "/tmp/baby-bootie-h.png",
}
TARGET_H = {"men": 200, "women": 200, "boys": 200, "girls": 200, "babies": 172}
# geometry-verified facing (ink-height centroid test): these three generated
# right-facing — flip so the whole family points LEFT
FLIP = {"boys", "girls", "babies"}
CHARCOAL = (41, 37, 36)   # stone-800
WHITE_CUT = 205           # luminance above this = transparent (kills grey shadows)


def luminance(px):
    return 0.299 * px[0] + 0.587 * px[1] + 0.114 * px[2]


def recolor(im):
    im = im.convert("RGB")
    out = Image.new("RGBA", im.size, (0, 0, 0, 0))
    sp, op = im.load(), out.load()
    for y in range(im.height):
        for x in range(im.width):
            lum = luminance(sp[x, y])
            if lum >= WHITE_CUT:
                continue
            alpha = int(max(0, min(255, (WHITE_CUT - lum) * 255 / (WHITE_CUT - 40))))
            op[x, y] = (*CHARCOAL, alpha)
    return out


def largest_component(im):
    """keep only the largest connected opaque blob (the shoe)"""
    w, h = im.size
    px = im.load()
    seen = [[False] * w for _ in range(h)]
    best, best_n = None, 0
    for sy in range(h):
        for sx in range(w):
            if seen[sy][sx] or px[sx, sy][3] < 32:
                continue
            stack, blob, n = [(sx, sy)], [], 0
            seen[sy][sx] = True
            while stack:
                x, y = stack.pop()
                blob.append((x, y))
                n += 1
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < w and 0 <= ny < h and not seen[ny][nx] and px[nx, ny][3] >= 32:
                        seen[ny][nx] = True
                        stack.append((nx, ny))
            if n > best_n:
                best, best_n = blob, n
    out = Image.new("RGBA", im.size, (0, 0, 0, 0))
    op = out.load()
    if best:
        for x, y in best:
            op[x, y] = px[x, y]
    return out


def trim_grounded_line(im, max_trim=24):
    """a ground line that TOUCHES the sole stays inside the component — its
    rows span (nearly) the full crop width, unlike any shoe row. Trim such
    rows from the bottom (and top, just in case)."""
    px = im.load()
    for _ in range(max_trim):
        w, h = im.size
        bbox = im.getbbox()
        if not bbox:
            break
        def row_full(y):
            return sum(1 for x in range(bbox[0], bbox[2]) if px[x, y][3] > 0) >= 0.9 * (bbox[2] - bbox[0])
        cut_bottom = row_full(h - 1)
        cut_top = row_full(0)
        if not (cut_bottom or cut_top):
            break
        im = im.crop((0, 1 if cut_top else 0, w, h - 1 if cut_bottom else h))
        px = im.load()
    return im


def binarize(im):
    px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            px[x, y] = (r, g, b, 255 if a >= 110 else 0)
    return im


def normalize_h(im, target):
    b = im.getbbox()
    im = im.crop(b)
    w = max(1, round(im.width * target / im.height))
    return im.resize((w, target), Image.LANCZOS)


def clusters(img, min_gap=12, min_samples=10):
    """column clusters of dark pixels on an RGB image. Columns with very few
    dark samples are ignored — the thin ground line contributes only a couple
    of samples to every gap column and would otherwise bridge all icons."""
    w, h = img.size
    px = img.load()
    dark_col = []
    for x in range(w):
        n = sum(1 for y in range(0, h, 2) if luminance(px[x, y]) < WHITE_CUT - 15)
        dark_col.append(n if n >= min_samples else 0)
    groups, start = [], None
    for x in range(w):
        if dark_col[x] > 0 and start is None:
            start = x
        elif dark_col[x] == 0 and start is not None:
            groups.append((start, x - 1))
            start = None
    if start is not None:
        groups.append((start, w - 1))
    merged = []
    for g in groups:
        if merged and g[0] - merged[-1][1] < min_gap:
            merged[-1] = (merged[-1][0], g[1])
        else:
            merged.append(g)
    return merged


def make(im):
    return normalize_h(binarize(largest_component(recolor(im))), 0)  # target set by caller


def main():
    os.makedirs(OUT_DIR, exist_ok=True)

    # standalone icons
    for name, path in SOURCES.items():
        icon = normalize_h(binarize(trim_grounded_line(largest_component(recolor(Image.open(path))))), TARGET_H[name])
        if name in FLIP:
            icon = icon.transpose(Image.FLIP_LEFT_RIGHT)
        icon.save(os.path.join(OUT_DIR, f"{name}.png"))
        print(f"  {name}: {icon.size}")

    # boys + girls from the sheet (clusters 3 and 4)
    sheet = Image.open(SHEET).convert("RGB")
    groups = clusters(sheet)
    groups = sorted(groups, key=lambda g: g[1] - g[0], reverse=True)[:5]
    groups.sort(key=lambda g: g[0])
    if len(groups) < 4:
        print("ERROR: expected 5 clusters on the sheet", file=sys.stderr)
        sys.exit(1)
    # the sneaker and the Mary Jane are the 2nd and 3rd clusters — the
    # leftmost cluster holds oxford+pump merged by their wide shadow
    # ellipses, and both of those icons come from standalone generations
    for name, (x0, x1) in zip(["boys", "girls"], groups[1:3]):
        crop = sheet.crop((max(0, x0 - 4), 0, min(sheet.width, x1 + 5), sheet.height))
        icon = normalize_h(binarize(trim_grounded_line(largest_component(recolor(crop)))), TARGET_H[name])
        if name in FLIP:
            icon = icon.transpose(Image.FLIP_LEFT_RIGHT)
        icon.save(os.path.join(OUT_DIR, f"{name}.png"))
        print(f"  {name}: {icon.size} (sheet cluster {x0}-{x1})")

    print("done ->", OUT_DIR)


if __name__ == "__main__":
    main()
