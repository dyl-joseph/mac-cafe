from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw


OUT = Path(__file__).resolve().parents[1] / "public" / "outside"
rng = np.random.default_rng(1961)


def noise(w, h, width, height=None):
    nx = max(2, round(w / width))
    ny = max(2, round(h / (height or width)))
    grid = rng.standard_normal((ny, nx), dtype=np.float32)
    tile = Image.fromarray(np.pad(grid, 2, mode="wrap"))
    return np.asarray(tile.resize((w, h), Image.Resampling.BICUBIC, box=(2, 2, 2 + nx, 2 + ny)))


def save(name, values):
    pixels = np.uint8(np.clip(values, 0, 255))
    Image.fromarray(pixels).save(OUT / f"facade-{name}.webp", quality=89, method=5)


def brick():
    stretchers, courses = 13, 30
    brick_width, course_height = 156, 38
    w, h = stretchers * brick_width, courses * course_height
    y, x = np.indices((h, w), dtype=np.float32)
    grit = noise(w, h, 1)
    clay = noise(w, h, 4, 2)
    stain = noise(w, h, 82, 31) + noise(w, h, 21, 115) * 0.48
    y += 0.48 * noise(w, h, 64, 11) + 0.23 * clay
    row = np.floor(y / course_height).astype(int)
    x += brick_width / 2 * (row % 2) + noise(w, h, 19, 29) * 0.94 + grit * 0.16
    col = np.floor(x / brick_width).astype(int)
    edge_x = brick_width / 2 - abs(x % brick_width - brick_width / 2)
    edge_y = course_height / 2 - abs(y % course_height - course_height / 2)
    corner = np.hypot(np.maximum(0, 6 - edge_x), np.maximum(0, 6 - edge_y))
    distance = 3.75 - corner + 0.32 * clay + 0.29 * grit
    face = np.clip(distance * 1.05 + 0.55, 0, 1)
    eroded = np.exp(-abs(distance + 0.5) * 0.83)
    fire = rng.normal(size=(courses, stretchers))[row % courses, col % stretchers]
    pits = np.maximum(0, -grit - 1.6) * 26
    comb = noise(w, h, 1.35, 20) + .32 * np.cos(1.65 * x)
    detail = 3.8 * grit + 3 * clay + 2.7 * noise(w, h, 13, 6) + 3.9 * stain + 4 * comb - pits
    brick = [180, 106, 68] + fire[..., None] * [8.4, 8.5, 7.1]
    brick += (detail - eroded * 10)[..., None]
    joint = [186, 154, 126] + (6 * stain + 8 * grit + 5 * clay - eroded * 18)[..., None]
    save("brick", joint + face[..., None] * (brick - joint))
    height = np.clip((distance + 1.3) / 3.8, 0, 1)
    relief = 42 + height * 126 + face * (fire * 6 + comb * 8) + 4 * grit + 4 * clay - pits
    save("relief", relief)


def stone():
    n = 768
    dust = noise(n, n, 1)
    veins = noise(n, n, 43, 12)
    wash = noise(n, n, 21, 120) + 0.35 * noise(n, n, 6, 125)
    pits = np.maximum(0, -dust - 1.65) * 36
    grain = dust * 4.3 + veins * 3.6 + noise(n, n, 6) * 3.4
    save("stone", 223 + grain - pits - np.maximum(0, wash - 0.35) * 14)


def boxwood():
    n = 768
    tile = Image.new("RGB", (n, n), "#0d2112")
    draw = ImageDraw.Draw(tile)
    for i in range(1800):
        x, y = rng.uniform(0, n, 2)
        direction = rng.uniform(-np.pi, np.pi)
        light = rng.uniform(0.39, 1.1) * min(1.0, 0.46 + i / 1350)
        color = np.array([rng.uniform(61, 107), rng.uniform(109, 144), rng.uniform(34, 77)])
        for angle in [-1.05, 1.05, 0]:
            a = direction + angle + rng.normal() * 0.33
            dx, dy = np.cos(a), np.sin(a)
            length, width = rng.uniform(13, 29), rng.uniform(4, 9)
            value = light * rng.uniform(0.73, 1.18)
            for side in [-1, 1]:
                leaf = [
                    (x + length * u * dx - side * width * v * dy,
                     y + length * u * dy + side * width * v * dx)
                    for u, v in [(0, 0), (0.24, 0.7), (0.53, 1), (0.82, 0.78), (1, 0)]
                ]
                tone = tuple((color * value * (1 + side * 0.13)).astype(int))
                xs = [0, n] if x < 32 else [0, -n] if x > n - 32 else [0]
                ys = [0, n] if y < 32 else [0, -n] if y > n - 32 else [0]
                for tx in xs:
                    for ty in ys:
                        draw.polygon([(u + tx, v + ty) for u, v in leaf], fill=tone)
    detail = np.asarray(tile) + 3.4 * noise(n, n, 1.2)[..., None]
    save("boxwood", detail)


if __name__ == "__main__":
    brick()
    stone()
    boxwood()
