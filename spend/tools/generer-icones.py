"""Recrée toutes les icônes à partir de www/assets/logo.png (pip install pillow)."""
from pathlib import Path
from PIL import Image

assets = Path(__file__).resolve().parent.parent / "www" / "assets"
logo = Image.open(assets / "logo.png").convert("RGBA")


def icon(name, size, ratio, background):
    canvas = Image.new("RGBA", (size, size), background)
    copy = logo.copy()
    box = int(size * ratio)
    scale = box / max(copy.size)
    copy = copy.resize((round(copy.width * scale), round(copy.height * scale)), Image.LANCZOS)
    canvas.alpha_composite(copy, ((size - copy.width) // 2, (size - copy.height) // 2))
    canvas.save(assets / "icons" / name)


icon("icon-192.png", 192, 1.0, (0, 0, 0, 0))
icon("icon-512.png", 512, 1.0, (0, 0, 0, 0))
icon("maskable-512.png", 512, 0.72, (255, 255, 255, 255))
icon("apple-touch-icon.png", 180, 0.9, (255, 255, 255, 255))
print("Icônes recréées.")
