from __future__ import annotations

import argparse
from pathlib import Path

from PIL import Image


CANVAS_SIZE = 96
MAX_SUBJECT_SIZE = 88
ALPHA_THRESHOLD = 128


def harden_alpha(image: Image.Image) -> Image.Image:
    rgba = image.convert("RGBA")
    alpha = rgba.getchannel("A").point(
        lambda value: 255 if value >= ALPHA_THRESHOLD else 0
    )
    rgba.putalpha(alpha)
    return rgba


def normalize(image: Image.Image, resize_subject: bool) -> Image.Image:
    rgba = harden_alpha(image)
    bbox = rgba.getchannel("A").getbbox()
    if bbox is None:
        raise ValueError("sprite has no visible pixels")

    subject = rgba.crop(bbox)
    if resize_subject:
        scale = min(MAX_SUBJECT_SIZE / subject.width, MAX_SUBJECT_SIZE / subject.height)
        size = (
            max(1, round(subject.width * scale)),
            max(1, round(subject.height * scale)),
        )
        subject = subject.resize(size, Image.Resampling.NEAREST)

    if subject.width > CANVAS_SIZE or subject.height > CANVAS_SIZE:
        raise ValueError(f"sprite is too large after normalization: {subject.size}")

    canvas = Image.new("RGBA", (CANVAS_SIZE, CANVAS_SIZE), (0, 0, 0, 0))
    position = (
        (CANVAS_SIZE - subject.width) // 2,
        (CANVAS_SIZE - subject.height) // 2,
    )
    canvas.alpha_composite(subject, position)
    return harden_alpha(canvas)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("input", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument(
        "--resize-subject",
        action="store_true",
        help="Crop and fit the subject to the standard 88 px safe area.",
    )
    args = parser.parse_args()

    args.output.parent.mkdir(parents=True, exist_ok=True)
    with Image.open(args.input) as image:
        normalize(image, args.resize_subject).save(args.output)


if __name__ == "__main__":
    main()
