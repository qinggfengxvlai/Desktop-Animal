from pathlib import Path
from collections import deque
from PIL import Image


SOURCE_DIR = Path("output/pixel_walk_frames")
TARGET_DIR = Path("assets/sprites")
SHEET_PATH = SOURCE_DIR / "pixel_character_walk_4x4_sheet.png"
CANVAS_SIZE = (313, 313)
WHITE_THRESHOLD = 245


def is_subject_pixel(pixel):
    red, green, blue, alpha = pixel
    return alpha > 0 and not (
        red > WHITE_THRESHOLD and green > WHITE_THRESHOLD and blue > WHITE_THRESHOLD
    )


def is_background_candidate(pixel):
    red, green, blue, alpha = pixel
    return alpha == 0 or (
        red > WHITE_THRESHOLD and green > WHITE_THRESHOLD and blue > WHITE_THRESHOLD
    )


def remove_edge_connected_background(image):
    pixels = image.load()
    width, height = image.size
    visited = set()
    queue = deque()

    for x in range(width):
        queue.append((x, 0))
        queue.append((x, height - 1))

    for y in range(height):
        queue.append((0, y))
        queue.append((width - 1, y))

    while queue:
        x, y = queue.popleft()

        if (x, y) in visited:
            continue

        if x < 0 or y < 0 or x >= width or y >= height:
            continue

        if not is_background_candidate(pixels[x, y]):
            continue

        visited.add((x, y))

        queue.append((x - 1, y))
        queue.append((x + 1, y))
        queue.append((x, y - 1))
        queue.append((x, y + 1))

    transparent = Image.new("RGBA", image.size, (0, 0, 0, 0))
    transparent_pixels = transparent.load()

    for y in range(height):
        for x in range(width):
            if (x, y) not in visited:
                transparent_pixels[x, y] = pixels[x, y]

    return transparent


def keep_largest_opaque_component(image):
    pixels = image.load()
    width, height = image.size
    visited = set()
    components = []

    for y in range(height):
        for x in range(width):
            if (x, y) in visited or pixels[x, y][3] == 0:
                continue

            queue = deque([(x, y)])
            visited.add((x, y))
            component = []

            while queue:
                cx, cy = queue.popleft()
                component.append((cx, cy))

                for nx, ny in ((cx - 1, cy), (cx + 1, cy), (cx, cy - 1), (cx, cy + 1)):
                    if (
                        0 <= nx < width
                        and 0 <= ny < height
                        and (nx, ny) not in visited
                        and pixels[nx, ny][3] > 0
                    ):
                        visited.add((nx, ny))
                        queue.append((nx, ny))

            components.append(component)

    if not components:
        return image

    subject_component = max(components, key=len)
    filtered = Image.new("RGBA", image.size, (0, 0, 0, 0))
    filtered_pixels = filtered.load()

    for x, y in subject_component:
        filtered_pixels[x, y] = pixels[x, y]

    return filtered


def smooth_back_hair_right_edge(image):
    pixels = image.load()
    width, height = image.size

    # The generated back-walk frames contain a few right-edge hair pixels that
    # read as a stray black fragment in the app. Limit the cleanup to the hair
    # band so hands, skirt, legs, and shoes keep their walk-cycle shape.
    for y in range(95, min(158, height)):
        opaque_xs = [x for x in range(width) if pixels[x, y][3] > 0]

        if not opaque_xs:
            continue

        right_edge = max(opaque_xs)
        target_edge = min(right_edge, 214)

        for x in range(target_edge + 1, width):
            pixels[x, y] = (0, 0, 0, 0)

    return image


def subject_bounds(image):
    pixels = image.load()
    width, height = image.size
    xs = []
    ys = []

    for y in range(height):
        for x in range(width):
            if is_subject_pixel(pixels[x, y]):
                xs.append(x)
                ys.append(y)

    if not xs:
        return None

    return min(xs), min(ys), max(xs) + 1, max(ys) + 1


def center_image(image, source_name, target_path):
    bounds = subject_bounds(image)

    if bounds is None:
        raise ValueError(f"No subject pixels found in {source_name}")

    subject = image.crop(bounds)
    subject = remove_edge_connected_background(subject)
    subject = keep_largest_opaque_component(subject)
    filtered_bounds = subject.getbbox()

    if filtered_bounds is None:
        raise ValueError(f"No subject pixels remained in {source_name}")

    subject = subject.crop(filtered_bounds)
    canvas = Image.new("RGBA", CANVAS_SIZE, (0, 0, 0, 0))
    x = (CANVAS_SIZE[0] - subject.width) // 2
    y = (CANVAS_SIZE[1] - subject.height) // 2
    canvas.alpha_composite(subject, (x, y))

    canvas.save(target_path)


def center_sprite(source_path, target_path):
    image = Image.open(source_path).convert("RGBA")
    center_image(image, source_path.name, target_path)


def find_subject_components(image):
    pixels = image.load()
    width, height = image.size
    visited = set()
    components = []

    for y in range(height):
        for x in range(width):
            if (x, y) in visited or not is_subject_pixel(pixels[x, y]):
                continue

            queue = deque([(x, y)])
            visited.add((x, y))
            xs = []
            ys = []

            while queue:
                cx, cy = queue.popleft()
                xs.append(cx)
                ys.append(cy)

                for nx, ny in ((cx - 1, cy), (cx + 1, cy), (cx, cy - 1), (cx, cy + 1)):
                    if (
                        0 <= nx < width
                        and 0 <= ny < height
                        and (nx, ny) not in visited
                        and is_subject_pixel(pixels[nx, ny])
                    ):
                        visited.add((nx, ny))
                        queue.append((nx, ny))

            if len(xs) > 500:
                components.append(
                    {
                        "area": len(xs),
                        "box": (min(xs), min(ys), max(xs) + 1, max(ys) + 1),
                    }
                )

    return components


def recut_up_frames_from_sheet():
    sheet = Image.open(SHEET_PATH).convert("RGBA")
    components = find_subject_components(sheet)
    bottom_row = sorted(
        [component for component in components if component["box"][1] > sheet.height * 0.68],
        key=lambda component: component["box"][0],
    )

    if len(bottom_row) != 4:
        raise ValueError(f"Expected 4 bottom-row components, found {len(bottom_row)}")

    for index, component in enumerate(bottom_row, start=1):
        name = f"walk_up_{index:02d}.png"
        crop = sheet.crop(component["box"])
        center_image(crop, name, SOURCE_DIR / name)
        center_image(crop, name, TARGET_DIR / name)
        print(f"recut {name} from sheet box {component['box']}")


def main():
    TARGET_DIR.mkdir(parents=True, exist_ok=True)

    for source_path in sorted(SOURCE_DIR.glob("walk_*.png")):
        if source_path.name.startswith("walk_up_"):
            continue
        center_sprite(source_path, TARGET_DIR / source_path.name)
        print(f"centered {source_path.name}")

    recut_up_frames_from_sheet()


if __name__ == "__main__":
    main()
