from __future__ import annotations

import math
import shutil
import subprocess
import tempfile
from pathlib import Path

from PIL import Image, features


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "淼1.png"
OUT_DIR = ROOT / "output" / "miao_right_walk"
FRAMES_DIR = OUT_DIR / "frames"

FRAME_COUNT = 16
FPS = 12
CANVAS = (256, 256)


def alpha_bbox(image: Image.Image) -> tuple[int, int, int, int]:
    alpha = image.getchannel("A")
    bbox = alpha.getbbox()
    if bbox is None:
        raise ValueError("source image has no visible pixels")
    return bbox


def paste_center(canvas: Image.Image, sprite: Image.Image, cx: int, cy: int) -> None:
    x = int(round(cx - sprite.width / 2))
    y = int(round(cy - sprite.height / 2))
    canvas.alpha_composite(sprite, (x, y))


def make_frame(sprite: Image.Image, index: int) -> Image.Image:
    phase = math.tau * index / FRAME_COUNT

    # A small in-place right-walk cycle: lean, bob, and subtle squash/stretch.
    lean = math.sin(phase) * 2.0
    bob = -3.0 * (0.5 + 0.5 * math.cos(phase * 2.0))
    sway = math.sin(phase + math.pi / 4.0) * 2.0
    x_push = math.sin(phase) * 1.2
    y_scale = 1.0 + 0.018 * math.cos(phase * 2.0)
    x_scale = 1.0 - 0.010 * math.cos(phase * 2.0)

    scaled = sprite.resize(
        (
            max(1, int(round(sprite.width * x_scale))),
            max(1, int(round(sprite.height * y_scale))),
        ),
        Image.Resampling.NEAREST,
    )
    leaned = scaled.rotate(
        lean,
        resample=Image.Resampling.BICUBIC,
        expand=True,
        fillcolor=(0, 0, 0, 0),
    )

    frame = Image.new("RGBA", CANVAS, (0, 0, 0, 0))
    paste_center(frame, leaned, CANVAS[0] // 2 + int(round(6 + x_push + sway)), CANVAS[1] // 2 + int(round(bob)))
    return frame


def save_sprite_sheet(frames: list[Image.Image]) -> Path:
    sheet = Image.new("RGBA", (CANVAS[0] * len(frames), CANVAS[1]), (0, 0, 0, 0))
    for i, frame in enumerate(frames):
        sheet.alpha_composite(frame, (i * CANVAS[0], 0))
    path = OUT_DIR / "miao_right_walk_spritesheet.png"
    sheet.save(path)
    return path


def encode_webm(ffmpeg: str | None, frames: list[Image.Image]) -> Path | None:
    if not ffmpeg:
        return None

    encoders = subprocess.run(
        [ffmpeg, "-hide_banner", "-encoders"],
        check=False,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
    )
    encoder_list = encoders.stdout.decode("utf-8", errors="replace")
    if "libvpx-vp9" not in encoder_list:
        return None

    output = OUT_DIR / "miao_right_walk_alpha.webm"
    with tempfile.TemporaryDirectory(prefix="miao_walk_") as temp_name:
        temp_dir = Path(temp_name)
        temp_output = temp_dir / "miao_right_walk_alpha.webm"
        for i, frame in enumerate(frames):
            frame.save(temp_dir / f"frame_{i:03d}.png")

        cmd = [
            ffmpeg,
            "-y",
            "-framerate",
            str(FPS),
            "-i",
            str(temp_dir / "frame_%03d.png"),
            "-c:v",
            "libvpx-vp9",
            "-pix_fmt",
            "yuva420p",
            "-metadata:s:v:0",
            "alpha_mode=1",
            "-auto-alt-ref",
            "0",
            "-crf",
            "18",
            "-b:v",
            "0",
            str(temp_output),
        ]
        try:
            subprocess.run(cmd, check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
        except subprocess.CalledProcessError as error:
            return None
        shutil.copy2(temp_output, output)
    return output


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    FRAMES_DIR.mkdir(parents=True, exist_ok=True)

    source = Image.open(SOURCE).convert("RGBA")
    cropped = source.crop(alpha_bbox(source))
    cropped.thumbnail((185, 220), Image.Resampling.NEAREST)

    frames = [make_frame(cropped, i) for i in range(FRAME_COUNT)]

    for old_frame in FRAMES_DIR.glob("frame_*.png"):
        old_frame.unlink()
    for i, frame in enumerate(frames):
        frame.save(FRAMES_DIR / f"frame_{i:03d}.png")

    gif_path = OUT_DIR / "miao_right_walk_loop.gif"
    frames[0].save(
        gif_path,
        save_all=True,
        append_images=frames[1:],
        duration=int(1000 / FPS),
        loop=0,
        disposal=2,
        transparency=0,
    )

    apng_path = OUT_DIR / "miao_right_walk_loop.png"
    frames[0].save(
        apng_path,
        save_all=True,
        append_images=frames[1:],
        duration=int(1000 / FPS),
        loop=0,
        disposal=2,
    )

    webp_path = OUT_DIR / "miao_right_walk_loop.webp"
    if webp_path.exists():
        webp_path.unlink()
    if features.check("webp") and getattr(features, "check_module", lambda _: False)("webp"):
        try:
            frames[0].save(
                webp_path,
                save_all=True,
                append_images=frames[1:],
                duration=int(1000 / FPS),
                loop=0,
                lossless=True,
                exact=True,
            )
            if webp_path.stat().st_size == 0:
                webp_path.unlink()
        except Exception:
            if webp_path.exists():
                webp_path.unlink()

    sheet_path = save_sprite_sheet(frames)

    ffmpeg = shutil.which("ffmpeg")
    if ffmpeg is None:
        try:
            import imageio_ffmpeg

            ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()
        except Exception:
            ffmpeg = None
    bundled = Path.home() / ".marscode" / "ai-chat" / "binary" / "1.6.38" / "modules" / "ai-agent" / "ffmpeg.exe"
    if ffmpeg is None and bundled.exists():
        ffmpeg = str(bundled)

    webm_path = encode_webm(ffmpeg, frames)

    print(f"frames: {FRAMES_DIR}")
    print(f"gif: {gif_path}")
    print(f"apng: {apng_path}")
    print(f"webp: {webp_path if webp_path.exists() else 'unavailable: Pillow lacks animated WebP support'}")
    print(f"spritesheet: {sheet_path}")
    print(f"webm: {webm_path if webm_path else 'unavailable: ffmpeg lacks libvpx-vp9 alpha encoding'}")


if __name__ == "__main__":
    main()
