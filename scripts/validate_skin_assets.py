from __future__ import annotations

import argparse
import json
from pathlib import Path

from PIL import Image


def validate_asset(path: Path) -> dict[str, object]:
    issues: list[str] = []
    with Image.open(path) as source:
        image = source.convert("RGBA")

    if image.size != (96, 96):
        issues.append(f"expected 96x96, got {image.size[0]}x{image.size[1]}")

    alpha = image.getchannel("A")
    alpha_values = set(alpha.tobytes())
    if not alpha_values.issubset({0, 255}):
        issues.append("alpha channel is not binary")

    bbox = alpha.getbbox()
    if bbox is None:
        issues.append("sprite is empty")
    else:
        left, top, right, bottom = bbox
        if left == 0 or top == 0 or right == image.width or bottom == image.height:
            issues.append("visible pixels touch a canvas edge")

    return {"path": str(path), "bbox": bbox, "issues": issues}


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("paths", nargs="+", type=Path)
    args = parser.parse_args()

    results = [validate_asset(path) for path in args.paths]
    print(json.dumps(results, ensure_ascii=False, indent=2))
    if any(result["issues"] for result in results):
        raise SystemExit(1)


if __name__ == "__main__":
    main()
