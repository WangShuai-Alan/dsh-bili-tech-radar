"""Render the community-storefront 180px icon from the same geometry as icon.svg."""

import math
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "icon-180.png"
OUT.parent.mkdir(parents=True, exist_ok=True)

SIZE = 180
SS = 4
SCALE = SIZE * SS / 36.0
PIXELS = SIZE * SS


def pt(x: float, y: float) -> tuple[float, float]:
    return (x * SCALE, y * SCALE)


image = Image.new("RGBA", (PIXELS, PIXELS), (0, 0, 0, 0))
draw = ImageDraw.Draw(image)

center = pt(18.0, 18.0)
radius = 11.2 * SCALE

# Sweep wedge: top center clockwise to the arc's upper-right end.
sweep = []
for i in range(41):
    angle = math.radians(-90.0 + (70.4 * i / 40))
    sweep.append((center[0] + radius * math.cos(angle), center[1] + radius * math.sin(angle)))
draw.polygon([center] + sweep, fill=(35, 173, 229, 51))

# Radar ring, leaving the same bottom-left gap as icon.svg.
draw.arc(
    [center[0] - radius, center[1] - radius, center[0] + radius, center[1] + radius],
    start=-90,
    end=167.1,
    fill=(35, 173, 229, 255),
    width=round(2.4 * SCALE),
)

# Play triangle.
draw.polygon(
    [pt(15.4, 12.9), pt(15.4, 23.1), pt(24.0, 18.7), pt(24.65, 18.0), pt(24.0, 17.3), pt(15.4, 12.9)],
    fill=(251, 114, 153, 255),
)

image = image.resize((SIZE, SIZE), Image.Resampling.LANCZOS)
image.save(OUT, optimize=True)
print(f"wrote {OUT} ({OUT.stat().st_size} bytes, {image.size[0]}x{image.size[1]})")
