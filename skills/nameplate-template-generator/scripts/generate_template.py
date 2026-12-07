import argparse
import math
import re
from pathlib import Path
from typing import List, Optional, Tuple

from PIL import Image, ImageDraw, ImageFont


def parse_color(value: str) -> Tuple[int, int, int]:
    if not re.fullmatch(r"#[0-9a-fA-F]{6}", value):
        raise argparse.ArgumentTypeError("颜色必须使用 #RRGGBB 格式")
    return tuple(int(value[index:index + 2], 16) for index in (1, 3, 5))


FONT_CANDIDATES = (
    Path("C:/Windows/Fonts/msyh.ttc"),
    Path("C:/Windows/Fonts/simhei.ttf"),
    Path("/System/Library/Fonts/PingFang.ttc"),
    Path("/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc"),
    Path("/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc"),
)


def resolve_font(path: Optional[str], text: str) -> Optional[Path]:
    if path:
        font_path = Path(path).expanduser()
        if not font_path.is_file():
            raise FileNotFoundError("找不到字体文件：{}".format(font_path))
        return font_path
    for candidate in FONT_CANDIDATES:
        if candidate.is_file():
            return candidate
    if any(ord(character) > 127 for character in text):
        raise RuntimeError("未找到可用的中文字体，请使用 --font 指定字体文件")
    return None


def load_font(path: Optional[Path], size: int):
    if path:
        return ImageFont.truetype(str(path), size)
    return ImageFont.load_default()


def fit_font(draw: ImageDraw.ImageDraw, text: str, path: Optional[Path], maximum_size: int, maximum_width: int):
    size = maximum_size
    while size > 20:
        font = load_font(path, size)
        if draw.textbbox((0, 0), text, font=font)[2] <= maximum_width:
            return font
        size -= 2
    return load_font(path, size)


def wave_points(width: int, baseline: float, amplitude: float, phase: float) -> List[Tuple[int, int]]:
    points = [(0, int(baseline))]
    for x in range(0, width + 1, 16):
        y = baseline + math.sin(x / width * math.pi * 1.35 + phase) * amplitude
        points.append((x, int(y)))
    points.extend([(width, 5328), (0, 5328)])
    return points


def main() -> None:
    parser = argparse.ArgumentParser(description="生成桌签 JPG 背景模板")
    parser.add_argument("--logo", type=Path)
    parser.add_argument("--name-zh", required=True)
    parser.add_argument("--name-en", default="")
    parser.add_argument("--primary", type=parse_color, required=True)
    parser.add_argument("--secondary", type=parse_color, required=True)
    parser.add_argument("--font")
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()

    width, height = 11223, 5328
    canvas = Image.new("RGB", (width, height), "white")
    draw = ImageDraw.Draw(canvas)
    primary = args.primary
    secondary = args.secondary
    pale = tuple(round(channel * 0.2 + 255 * 0.8) for channel in secondary)

    draw.polygon(wave_points(width, 4280, 250, 0.2), fill=pale)
    draw.polygon(wave_points(width, 4540, 290, 0.75), fill=secondary)
    draw.polygon(wave_points(width, 4820, 260, 1.2), fill=primary)

    logo_size = 760
    logo_center_x = width // 2
    if args.logo:
        logo = Image.open(args.logo).convert("RGBA")
        logo.thumbnail((logo_size, logo_size), Image.Resampling.LANCZOS)
        logo_x = logo_center_x - logo.width // 2
        canvas.paste(logo, (logo_x, 170), logo)
    else:
        mark_box = (logo_center_x - 290, 170, logo_center_x + 290, 750)
        draw.rounded_rectangle(mark_box, radius=120, fill=primary)
        draw.arc((logo_center_x - 180, 270, logo_center_x + 180, 630), 205, 515, fill="white", width=48)
        draw.ellipse((logo_center_x + 85, 255, logo_center_x + 155, 325), fill=secondary)

    font_path = resolve_font(args.font, args.name_zh + args.name_en)
    name_font = fit_font(draw, args.name_zh, font_path, 300, 3600)
    english_font = fit_font(draw, args.name_en, font_path, 210, 3600) if args.name_en else None
    draw.text((1050, 500), args.name_zh, font=name_font, fill=primary, anchor="lm")
    if english_font:
        draw.text((width - 1050, 500), args.name_en, font=english_font, fill=primary, anchor="rm")

    args.output.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(args.output, format="JPEG", quality=92, optimize=True, subsampling=0)


if __name__ == "__main__":
    main()
