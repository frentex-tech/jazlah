"""Builds the launcher icon and splash sources in tool/launcher/ from the brand mark.

python3 scripts/make-launcher-sources.py   (needs Pillow), then see README "App icon and splash".
"""

from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
MARK = Image.open(ROOT / "../../docs/design/brand/mark-jazla-gold.png").convert("RGBA")
OUT = ROOT / "tool/launcher"
BRAND = (0x4A, 0x10, 0x14, 255)  # tokens.json brand


def canvas(size, mark_width, background=(0, 0, 0, 0)):
    img = Image.new("RGBA", (size, size), background)
    h = round(MARK.height * mark_width / MARK.width)
    mark = MARK.resize((mark_width, h), Image.LANCZOS)
    img.alpha_composite(mark, ((size - mark_width) // 2, (size - h) // 2))
    return img


OUT.mkdir(parents=True, exist_ok=True)
# Full icon (iOS, legacy Android): opaque, as iOS rejects transparency.
canvas(1024, 700, BRAND).convert("RGB").save(OUT / "icon.png")
# Adaptive foreground and monochrome: flutter_launcher_icons insets them 16% a side, so the 66/108 safe circle
# is ~90% of this image; the mark's diagonal stays inside it.
canvas(1024, 800).save(OUT / "foreground.png")
# Android 12+ splash icon: content inside the 768 px circle of a 1152 px image.
canvas(1152, 620).save(OUT / "splash-android12.png")
# Classic splash image, read as xxxhdpi (4x): 200 dp wide.
MARK.resize((800, round(MARK.height * 800 / MARK.width)), Image.LANCZOS).save(OUT / "splash.png")
