# B-48: `python3 scripts/make_halftone.py` writes teal halftone copies of sample bills to public/halftone/ (the landing
# page's one kind of image). Needs Pillow. Large ones keep the bill's width; thumbnails are made small so dots stay visible.
import math
from pathlib import Path
from PIL import Image, ImageDraw, ImageOps

ROOT = Path(__file__).resolve().parent.parent
TEAL = (13, 92, 99, 255)
# name, width, dot pitch, gamma (lower = denser dots; S01 has a dark table around the bill, so it stays light)
JOBS = [("S01", 860, 5, 1.4), ("S03", 860, 5, 0.8), ("S07", 860, 5, 0.8), ("S12", 860, 5, 0.8), ("S05", 860, 5, 0.8), ("S09", 520, 4, 0.8), ("S14", 520, 4, 0.8)]

def halftone(src: Path, width: int, step: int, gamma: float, scale: int = 3) -> Image.Image:
    im = Image.open(src).convert("L")
    im = ImageOps.autocontrast(im.resize((width, round(im.height * width / im.width)), Image.LANCZOS), cutoff=2)
    w, h = im.size
    big = Image.new("RGBA", (w * scale, h * scale), (0, 0, 0, 0))
    d = ImageDraw.Draw(big)
    c = s = math.cos(math.radians(45))
    n = int(math.hypot(w, h) / step) + 2
    for i in range(-n, n):
        for j in range(-n, n):
            x, y = (i * c - j * s) * step + w / 2, (i * s + j * c) * step + h / 2
            if 0 <= x < w and 0 <= y < h:
                v = (1 - im.getpixel((int(x), int(y))) / 255) ** gamma
                r = step * 0.62 * v ** 0.45 if v > 0.06 else 0
                if r > 0.4:
                    d.ellipse([(x - r) * scale, (y - r) * scale, (x + r) * scale, (y + r) * scale], fill=TEAL)
    return big.resize((w, h), Image.LANCZOS)

if __name__ == "__main__":
    out = ROOT / "public" / "halftone"
    out.mkdir(parents=True, exist_ok=True)
    for name, width, step, gamma in JOBS:
        halftone(ROOT / "data" / "sample-bills" / f"{name}.png", width, step, gamma).save(out / f"{name.lower()}.webp", quality=88)
        print(name)
