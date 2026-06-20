from pathlib import Path
from PIL import Image


SOURCE = Path("assets/sprites/walk_down_01.png")
TARGET_DIR = Path("assets/sprites")
CANVAS_SIZE = (313, 313)
Y_OFFSETS = (0, -2, 0, 1)


def crop_subject(image):
    alpha = image.getchannel("A")
    bounds = alpha.getbbox()

    if bounds is None:
        raise ValueError(f"No visible pixels found in {SOURCE}")

    return image.crop(bounds)


def main():
    subject = crop_subject(Image.open(SOURCE).convert("RGBA"))

    for index, y_offset in enumerate(Y_OFFSETS, start=1):
        canvas = Image.new("RGBA", CANVAS_SIZE, (0, 0, 0, 0))
        x = (CANVAS_SIZE[0] - subject.width) // 2
        y = (CANVAS_SIZE[1] - subject.height) // 2 + y_offset
        canvas.alpha_composite(subject, (x, y))
        target = TARGET_DIR / f"idle_down_{index:02d}.png"
        canvas.save(target)
        print(f"created {target}")


if __name__ == "__main__":
    main()
