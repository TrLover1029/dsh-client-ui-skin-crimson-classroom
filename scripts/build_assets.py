#!/usr/bin/env python3
"""Regenerate every runtime asset of the skin from ../../素材库.

Run after adding, renaming or removing artwork:

    python scripts/build_assets.py

Only Pillow + NumPy are required.

Sources — three independent galleries, one sub-folder each:
  素材库/主背景/*.webp        full-bleed conversation backdrop
  素材库/侧边栏背景/*.webp    sidebar illustration (dimmed at build time)
  素材库/角框/*.webp          gothic corner sheet (full 1254x1254, UNCUT;
                              an opaque white source gets a real alpha channel)

Every file becomes ONE selectable item, labelled with its own filename. The
three galleries are switched independently in the UI, so a backdrop never
forces a particular sidebar or frame. Folder-name order is the UI order.
  素材库/Q版人物.webp        optional chibi mascot; kept as-is when absent

Outputs: backdrop-N.webp / sidebar-art-N.webp / corner-N.webp, plus
gallery.json, which lib/client.js fetches on every load. Adding artwork only
needs a rebuild — never a code edit.
"""
from __future__ import annotations

import json
import shutil
from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT.parent / "素材库" if (ROOT.parent / "素材库").is_dir() else ROOT / "素材库"
RUNTIME = ROOT / "assets" / "runtime"
ICONS = ROOT / "assets" / "icons"
PREVIEW = ROOT / "preview"

for directory in (RUNTIME, ICONS, PREVIEW):
    directory.mkdir(parents=True, exist_ok=True)

BACKDROP_DIR = SRC / "主背景"
SIDEBAR_DIR = SRC / "侧边栏背景"
CORNER_DIR = SRC / "角框"
CHIBI_SRC = SRC / "Q版人物.webp"        # optional
IMAGE_SUFFIXES = (".png", ".webp", ".jpg", ".jpeg")

# The corner sheet is installed WHOLE: never crop or resize it. The host CSS
# scales it down and reads its top-right corner via background-position/size,
# then flips that same image for the other three corners — exactly like
# maid-atelier. Cropping would destroy the long top/right frame rules.
CORNER_BOX = 62          # visible corner window, in CSS px
CORNER_LINE = 1.5        # connector rule thickness, in CSS px

for directory, label in (
    (BACKDROP_DIR, "主背景"),
    (SIDEBAR_DIR, "侧边栏背景"),
    (CORNER_DIR, "角框"),
):
    if not directory.is_dir():
        raise SystemExit(f"missing artwork folder: 素材库/{label}/")


def image_files(directory: Path) -> list[Path]:
    """Every image in the folder, in filename order (the UI order)."""
    return sorted(
        (path for path in directory.iterdir()
         if path.is_file() and path.suffix.lower() in IMAGE_SUFFIXES),
        key=lambda path: path.name,
    )


def make_sidebar_art(image: Image.Image) -> Image.Image:
    """Dim + desaturate the sidebar illustration before it reaches the UI.

    The sources are bright character art. Baking the dim into the asset means
    the CSS only needs a thin gradient veil, and the art can never blow out the
    light sidebar labels regardless of host opacity.
    """
    art = ImageEnhance.Brightness(image.convert("RGB")).enhance(0.72)
    art = ImageEnhance.Color(art).enhance(0.80)
    art = Image.blend(art, Image.new("RGB", art.size, (10, 14, 34)), 0.15)
    return art


# 晨光 gets a SECOND cut of every sidebar illustration, much closer to the
# source. The original bake above (0.72 brightness / 0.80 colour / 15% ink)
# protects light labels from bright character art, but with the runtime's
# white wash on top of it the pane read flat and grey. The light cut keeps the
# source colour; it only normalises MEAN luminance so one set of wash alphas
# behaves alike on all eight sources (their own L ranges from 101 to 192).
# Hue and saturation are never touched. 夜色 keeps the dimmed original cut,
# so switching the App appearance does not repaint that palette at all.
SIDEBAR_LIGHT_TARGET = 163.0


def make_sidebar_art_light(image: Image.Image) -> Image.Image:
    """Bright twin of make_sidebar_art(), used only by the 晨光 palette."""
    art = ImageEnhance.Brightness(image.convert("RGB")).enhance(0.94)
    art = ImageEnhance.Color(art).enhance(1.0)
    art = Image.blend(art, Image.new("RGB", art.size, (10, 14, 34)), 0.02)
    rgb = np.asarray(art, dtype=float)
    mean = (rgb[:, :, 0] * 299 + rgb[:, :, 1] * 587 + rgb[:, :, 2] * 114).mean() / 1000
    factor = max(0.85, min(1.35, SIDEBAR_LIGHT_TARGET / max(mean, 1)))
    return ImageEnhance.Brightness(art).enhance(factor)


def cut_out_light_background(image: Image.Image) -> Image.Image:
    """Flood-fill near-neutral light pixels from the four borders.

    The Q-version source uses a pale checkerboard backdrop. A brightness +
    chroma test finds those pixels; the flood fill only removes the region
    connected to the canvas edge, so the character's white blouse, face and
    hair highlights stay intact. A 0.6px feather plus white unmixing keeps
    the cutout free of pale fringes on a dark UI.
    """
    rgb = np.asarray(image.convert("RGB"), dtype=np.int16)
    minimum = rgb.min(axis=2)
    maximum = rgb.max(axis=2)
    candidate = (minimum >= 214) & ((maximum - minimum) <= 26)

    height, width = candidate.shape
    background = np.zeros((height, width), dtype=bool)
    queue: deque[tuple[int, int]] = deque()

    def seed(y: int, x: int) -> None:
        if candidate[y, x] and not background[y, x]:
            background[y, x] = True
            queue.append((y, x))

    for x in range(width):
        seed(0, x)
        seed(height - 1, x)
    for y in range(height):
        seed(y, 0)
        seed(y, width - 1)

    while queue:
        y, x = queue.popleft()
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < height and 0 <= nx < width and candidate[ny, nx] and not background[ny, nx]:
                background[ny, nx] = True
                queue.append((ny, nx))

    # Pockets trapped inside the hair outline never reach a border: the pale
    # checkerboard and the two puff tips. They are flat and almost perfectly
    # neutral (channel spread <= 6), whereas the character's white blouse and
    # skin carry a warm tint (spread ~24). Remove only the flat ones.
    trapped = candidate & ~background
    visited = np.zeros((height, width), dtype=bool)
    for y in range(height):
        for x in range(width):
            if not trapped[y, x] or visited[y, x]:
                continue
            visited[y, x] = True
            component = deque([(y, x)])
            pixels: list[tuple[int, int]] = []
            while component:
                cy, cx = component.popleft()
                pixels.append((cy, cx))
                for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    ny, nx = cy + dy, cx + dx
                    if 0 <= ny < height and 0 <= nx < width and trapped[ny, nx] and not visited[ny, nx]:
                        visited[ny, nx] = True
                        component.append((ny, nx))
            coords = np.asarray(pixels)
            values = rgb[coords[:, 0], coords[:, 1]]
            spread = (values.max(axis=1) - values.min(axis=1)).mean()
            brightness = values.mean()
            if spread <= 6.0 and brightness >= 243.0:
                background[coords[:, 0], coords[:, 1]] = True

    alpha = np.where(background, 0, 255).astype(np.uint8)
    # Erode one pixel before feathering: the source blends its dark outline
    # into a pale backdrop, which otherwise leaves a 1px white halo on dark UI.
    alpha = np.asarray(
        Image.fromarray(alpha, "L").filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.6))
    )
    a = alpha.astype(np.float32) / 255.0
    a3 = a[:, :, None]
    unmixed = np.clip((rgb.astype(np.float32) - (1.0 - a3) * 255.0) / np.maximum(a3, 1e-4), 0, 255)
    rgba = np.dstack((unmixed.astype(np.uint8), alpha))
    return Image.fromarray(rgba, "RGBA")


def to_corner_rgba(source: Path) -> tuple[Image.Image, str]:
    """Return the corner sheet as RGBA, uncut and unrecoloured.

    Many of these sheets are opaque RGB WebP: what looks like a transparent
    checkerboard is actually painted near-white pixels. Dropping that on the
    dark sidebar as-is would leave four white squares. So give it a REAL alpha
    channel (white -> transparent, ink -> opaque) while leaving every RGB value
    and the full canvas untouched. A source that already carries transparency
    is passed through byte-for-byte by the caller.
    """
    with Image.open(source) as im:
        if "A" in im.getbands() and im.getchannel("A").getextrema()[0] < 250:
            return im.convert("RGBA"), "already transparent"
        rgb = np.asarray(im.convert("RGB")).astype(np.float32)
        # Ink density = distance from white. Pure black linework -> 255, the
        # ~250/250/252 checkerboard -> ~5 (crushed to 0 below).
        ink = 255.0 - rgb.min(axis=2)
        alpha = np.clip((ink - 18.0) / (255.0 - 18.0) * 255.0, 0, 255)
        alpha[alpha < 14] = 0
        out = Image.fromarray(np.dstack((rgb.astype(np.uint8), alpha.astype(np.uint8))), "RGBA")
        return out, "opaque white checkerboard -> alpha"


def corner_metrics(image: Image.Image) -> dict[str, float]:
    """Derive the CSS geometry for THIS sheet, so switching a frame cannot
    clip the ornament or leave the connector rules floating inside it.

    * `art` is how large the whole sheet must be scaled for the 62px corner
      window to cover the ornament's true extent.
    * `inset` is where the painted border rule sits, in CSS px from the edge,
      so the CSS connector rules line up with the artwork instead of forming
      a second parallel line.
    """
    alpha = np.asarray(image.getchannel("A"))
    height, width = alpha.shape
    mask = alpha > 40
    edge = 6
    inner = mask.copy()
    inner[:edge, :] = False
    inner[-edge:, :] = False
    inner[:, :edge] = False
    inner[:, -edge:] = False

    # Ornament extent: the top-right quadrant, ignoring the border rules.
    quadrant = inner[: height // 2, width // 2:]
    ys, xs = np.where(quadrant)
    if len(xs):
        span = max((xs.max() - xs.min() + 1) / width, (ys.max() - ys.min() + 1) / height)
    else:
        span = 0.48
    art = round(CORNER_BOX / min(0.95, max(0.30, span)))
    art = max(48, min(240, int(round(art / 2.0)) * 2))

    # Border-rule offset, measured on the middle row's left-most ink run.
    row = mask[height // 2]
    columns = np.where(row)[0]
    left = columns[columns < width // 4]
    inset = (left.mean() / width * art) if len(left) else 0.0
    inset = round(max(CORNER_LINE / 2.0, min(6.0, inset)), 2)
    return {"box": CORNER_BOX, "art": art, "inset": inset, "line": CORNER_LINE}


def save_webp(image: Image.Image, path: Path, quality: int = 90) -> None:
    image.save(path, "WEBP", quality=quality, method=6)
    print(f"  {path.relative_to(ROOT)}  {image.size}  {path.stat().st_size:,} bytes")


def make_icon(chibi: Image.Image, size: int = 256) -> Image.Image:
    """Navy rounded tile with the cutout centred, used for favicon / ICO."""
    icon = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(icon)
    draw.rounded_rectangle((0, 0, size - 1, size - 1), radius=int(size * 0.22), fill=(16, 20, 40, 255))
    art = chibi.copy()
    inner = int(size * 0.88)
    art.thumbnail((inner, inner), Image.LANCZOS)
    icon.alpha_composite(art, ((size - art.width) // 2, (size - art.height) // 2 + int(size * 0.03)))
    return icon


print(f"source: {SRC}")

# 0. Drop every generated artwork from the previous layout so an item deleted
#    from 素材库 really disappears, and the old single-set manifest can never
#    be served next to the new one.
for pattern in (
    "backdrop-*.webp", "sidebar-*.webp", "corner-*.webp",
    "background*.webp", "sidebar.webp", "backdrops.json",
):
    for stale in RUNTIME.glob(pattern):
        stale.unlink()
if (RUNTIME / "sidebar-corner.webp").is_file():
    (RUNTIME / "sidebar-corner.webp").unlink()

# 1. Galleries: one item per file, labelled with its filename.
gallery: list[dict[str, object]] = []

backdrop_files = image_files(BACKDROP_DIR)
if not backdrop_files:
    raise SystemExit(f"no images in {BACKDROP_DIR}")
backdrop_items = []
print("主背景:")
for index, source in enumerate(backdrop_files, start=1):
    output = f"backdrop-{index}.webp"
    save_webp(Image.open(source).convert("RGB"), RUNTIME / output, quality=88)
    backdrop_items.append({"id": f"backdrop-{index}", "name": source.stem, "file": output})
gallery.append({"id": "backdrop", "label": "主背景", "items": backdrop_items})

sidebar_files = image_files(SIDEBAR_DIR)
sidebar_items = []
if sidebar_files:
    print("侧边栏背景:")
    for index, source in enumerate(sidebar_files, start=1):
        output = f"sidebar-art-{index}.webp"
        source_image = Image.open(source)
        save_webp(make_sidebar_art(source_image), RUNTIME / output, quality=88)
        # 晨光 only: a brighter twin, selected at runtime by palette. The
        # gallery still lists ONE item per source (the light cut is derived
        # from its filename, never a second selectable tile).
        light_output = f"sidebar-art-{index}-light.webp"
        save_webp(make_sidebar_art_light(source_image), RUNTIME / light_output, quality=88)
        sidebar_items.append({"id": f"sidebar-{index}", "name": source.stem, "file": output})
else:
    print("  (no 素材库/侧边栏背景/ images — the sidebar keeps the backdrop art)")
gallery.append({"id": "sidebar", "label": "侧边栏背景", "items": sidebar_items})

corner_files = image_files(CORNER_DIR)
corner_items = []
if corner_files:
    print("角框:")
    for index, source in enumerate(corner_files, start=1):
        output = f"corner-{index}.webp"
        rgba, note = to_corner_rgba(source)
        # Lossless so the visible RGB is byte-identical to the source: lossy
        # WebP shifts engraving pixels by up to ~18 levels.
        rgba.save(RUNTIME / output, "WEBP", lossless=True, method=6)
        metrics = corner_metrics(rgba)
        print(
            f"  {output}  {rgba.size}  {source.name}  "
            f"{ (RUNTIME / output).stat().st_size:,} bytes ({note}, uncut)  frame={metrics}"
        )
        corner_items.append({
            "id": f"corner-{index}",
            "name": source.stem,
            "file": output,
            "frame": metrics,
        })
else:
    print("  (no 素材库/角框/ images — the frame stays off)")
gallery.append({"id": "corner", "label": "角框", "items": corner_items})

# 2. Optional chibi mascot. The cutout is expensive and the artwork may have
#    moved out of 素材库; keep the last generated file in that case.
if CHIBI_SRC.is_file():
    chibi = cut_out_light_background(Image.open(CHIBI_SRC))
    save_webp(chibi, RUNTIME / "chibi.webp", quality=92)
else:
    chibi = Image.open(RUNTIME / "chibi.webp").convert("RGBA")
    print("  (no 素材库/Q版人物.webp — reusing assets/runtime/chibi.webp)")

# 3. Icons, regenerated from whatever chibi is current.
icon = make_icon(chibi, 256)
icon.save(ROOT / "assets" / "plugin-icon.png")
icon.resize((192, 192), Image.LANCZOS).save(ROOT / "assets" / "plugin-icon-192.png")
icon.resize((32, 32), Image.LANCZOS).save(RUNTIME / "favicon.png")
icon.save(ICONS / "skin.ico", sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)])

# 4. Skin-center previews (same artwork, one slightly dimmed for the dark card).
preview = Image.open(backdrop_files[0]).convert("RGB")
preview.thumbnail((1200, 750), Image.LANCZOS)
save_webp(preview, PREVIEW / "light.webp", quality=80)
save_webp(ImageEnhance.Brightness(preview).enhance(0.72), PREVIEW / "dark.webp", quality=80)

# 5. Asset inventory consumed by the node-side route.
files = sorted(path.name for path in RUNTIME.iterdir() if path.suffix in (".webp", ".png"))
(RUNTIME / "manifest.json").write_text(json.dumps(files, indent=2) + "\n", encoding="utf-8")
print(f"  assets/runtime/manifest.json  {len(files)} files")

# 6. Gallery manifest consumed by the in-app switcher.
(RUNTIME / "gallery.json").write_text(
    json.dumps({"version": 2, "groups": gallery}, ensure_ascii=False, indent=2) + "\n",
    encoding="utf-8",
)
print(
    "  assets/runtime/gallery.json  "
    + ", ".join(f"{group['label']} {len(group['items'])}" for group in gallery)
)
print("done")
