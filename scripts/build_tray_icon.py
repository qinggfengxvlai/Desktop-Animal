from pathlib import Path

from PIL import Image


ROOT = Path(__file__).resolve().parent.parent
PNG_PATH = ROOT / "assets" / "icons" / "tray-paw-256.png"
ICO_PATH = ROOT / "assets" / "icons" / "tray-paw.ico"
SIZES = (16, 20, 24, 32, 48, 64, 128, 256)


with Image.open(PNG_PATH) as source:
    image = source.convert("RGBA")
    image.save(ICO_PATH, format="ICO", sizes=[(size, size) for size in SIZES])
