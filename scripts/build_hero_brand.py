#!/usr/bin/env python3
"""Regenerate the welcome wordmark from 素材库/字标/.

The source is a flat JPEG: the anime's title lockup (brush lettering plus the
ink rules that run out to both edges) drawn in black and crimson on pure
WHITE. A white rectangle cannot sit on the skin's paper/night backdrops, and
black ink cannot sit on the night one, so this script emits two cuts of the
same art:

    assets/runtime/hero-brand-light.webp   原墨色，透明底  (晨光)
    assets/runtime/hero-brand-dark.webp    暖白 + 玫红，透明底  (夜色)

Both keep the source's full 1920x88 canvas: the thin rules are the point of
the lockup, and cropping them would change the aspect ratio the stylesheet
relies on.

Usage:  python scripts/build_hero_brand.py
"""
from __future__ import annotations

import colorsys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT.parent / "素材库" / "字标"
RUNTIME = ROOT / "assets" / "runtime"
SUFFIXES = (".png", ".webp", ".jpg", ".jpeg")

# Below this coverage a pixel is JPEG noise around the white ground, not ink.
# 0.055 is the value that cleared the speckle in the empty margins without
# eating the 1px rules (their coverage sits around 0.15-0.25).
FLOOR = 0.055

DARK_NEUTRAL = (238, 231, 236)     # 暖白, one step off pure white
DARK_ROSE_HUE = (0.90, 0.995)      # crimson family, JPEG fringes excluded
DARK_ROSE_SAT = 0.72
DARK_ROSE_VAL = 0.94


def find_source() -> Path:
    if not SRC.is_dir():
        raise SystemExit(f"missing source folder: {SRC}")
    for path in sorted(SRC.iterdir()):
        if path.suffix.lower() in SUFFIXES:
            return path
    raise SystemExit(f"no image in {SRC}")


def unmix(r: int, g: int, b: int) -> tuple[float, float, float, float]:
    """Straight-alpha ink over white.

    A pixel is `ink * a + white * (1 - a)`. The channel that moved furthest
    from white gives the coverage, the rest is solved back to the pure ink
    colour. This keeps antialiased edges and the crimson gradient intact
    instead of keying them to a single flat colour.
    """
    a = 1 - min(r, g, b) / 255
    if a < FLOOR:
        return 0.0, 0.0, 0.0, 0.0
    return (
        min(255, max(0, (r - (1 - a) * 255) / a)),
        min(255, max(0, (g - (1 - a) * 255) / a)),
        min(255, max(0, (b - (1 - a) * 255) / a)),
        min(1.0, a * 1.02),
    )


def dark_ink(r: float, g: float, b: float) -> tuple[float, float, float]:
    """Recolour one ink pixel for the night palette.

    Neutral ink (the lettering that is black in the source) becomes warm
    white. Only genuinely crimson pixels keep a hue — JPEG chroma noise in
    the black glyphs used to come out blue and purple when every pixel was
    hue-shifted, so the hue window is narrow and the saturation gate high.
    """
    hue, sat, _ = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
    reddish = sat > 0.45 and (hue >= DARK_ROSE_HUE[0] or hue <= 0.06) and r > 90
    if not reddish:
        return DARK_NEUTRAL
    rose = colorsys.hsv_to_rgb(
        min(DARK_ROSE_HUE[1], max(DARK_ROSE_HUE[0], hue)),
        min(DARK_ROSE_SAT, sat * 0.80),
        DARK_ROSE_VAL,
    )
    return rose[0] * 255, rose[1] * 255, rose[2] * 255


def main() -> None:
    src = find_source()
    image = Image.open(src).convert("RGB")
    width, height = image.size
    pixels = image.load()

    light = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    dark = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    lp, dp = light.load(), dark.load()

    kept = 0
    for y in range(height):
        for x in range(width):
            r, g, b, a = unmix(*pixels[x, y])
            if a <= 0:
                continue
            kept += 1
            alpha = round(a * 255)
            lp[x, y] = (round(r), round(g), round(b), alpha)
            dr, dg, db = dark_ink(r, g, b)
            dp[x, y] = (round(dr), round(dg), round(db), alpha)

    RUNTIME.mkdir(parents=True, exist_ok=True)
    for name, tile in (("hero-brand-light.webp", light), ("hero-brand-dark.webp", dark)):
        target = RUNTIME / name
        tile.save(target, "WEBP", lossless=True, method=6)
        print(f"  {target.relative_to(ROOT)}  {target.stat().st_size // 1024} KB")

    print(f"  source {src.name}  {width}x{height}, {kept} ink pixels")


if __name__ == "__main__":
    main()
