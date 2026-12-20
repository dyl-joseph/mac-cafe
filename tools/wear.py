"""Generate the post and beam surfaces from the local CC0 oak and a fixed paint seed."""

from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter


rng = np.random.default_rng(717)
out = Path("public")


def noise(size, sx, sy):
    w, h = size
    values = rng.standard_normal((max(2, round(h / sy)), max(2, round(w / sx)))).astype("f")
    return np.asarray(Image.fromarray(values).resize(size, Image.Resampling.BICUBIC))


def blend(base, tint, mask):
    alpha = np.clip(mask, 0, 1)[:, :, None]
    return base * (1 - alpha) + np.asarray(tint) * alpha


def save(name, panels):
    rgb, height, roughness = map(np.vstack, zip(*panels))
    color = Image.fromarray(np.clip(rgb, 0, 255).astype("uint8"))
    color.save(out / (name + ".webp"), quality=88, method=5)
    detail = np.stack([height, roughness, height], 2)
    surface = Image.fromarray(np.clip(detail, 0, 255).astype("uint8"))
    surface.resize((color.width // 2, color.height // 2), Image.Resampling.LANCZOS).save(
        out / (name + "-surface.webp"), quality=87, method=5
    )


def paint():
    size = (1024, 800)
    y, x = np.mgrid[:800, :1024].astype("f")
    edge = abs((x + 128) % 256 - 128)
    base = np.exp(-((800 - y) / 27))
    reachable = (y / 800) ** 2
    roller = noise(size, 5, 165) + 0.6 * noise(size, 2, 89)
    stipple = noise(size, 1.5, 1.5)
    clouds = noise(size, 56, 83)
    patina = noise(size, 18, 22)
    value = roller * 1.35 + stipple * 3.2 + clouds * 3.4 + patina * 1.7
    value -= np.exp(-y / 14) * 16 + base * (15 + 4 * roller)
    value += np.exp(-edge / 3.8) * (8 + 4 * patina)
    color = [86, 127, 145] + value[:, :, None] + rng.uniform(-2.3, 2.3)
    relief = 138 + 16 * stipple + 3 * roller
    roughness = 174 + 12 * patina + 8 * stipple + 6 * clouds

    chips = Image.new("L", size)
    scuffs = Image.new("L", size)
    d = ImageDraw.Draw(chips)
    for i in range(54):
        px = rng.integers(4) * 256 + rng.normal() * 2
        py = 797 - rng.random() ** 1.84 * 776
        r = rng.uniform(0.6, 3.8)
        for j in range(rng.integers(2, 10)):
            u = px + rng.normal() * r
            v = py + rng.normal() * 2.55 * r
            for shift in [0, 1024]:
                d.ellipse(
                    (u - r + shift, v - r, u + r + shift, v + r * 1.8), fill=int(rng.uniform(136, 255))
                )
    for _ in range(58):
        u = rng.uniform(1, 1023)
        v = 788 - rng.random() ** 2 * 762
        r = rng.exponential(0.84)
        d.ellipse((u - r, v - r, u + r, v + r), fill=int(rng.uniform(120, 246)))
    d = ImageDraw.Draw(scuffs)
    for _ in range(60):
        px = rng.uniform(2, 1021)
        py = 783 - rng.random() ** 2.35 * 703
        run, rise = rng.uniform(5, 47), rng.normal() * 6
        for j in range(rng.integers(1, 5)):
            u, v = px + rng.normal() * 3, py + rng.normal() * 2.2
            d.line((u, v, u + run, v + rise), fill=int(rng.uniform(21, 158)), width=rng.integers(1, 3))
    nick = np.asarray(chips.filter(ImageFilter.GaussianBlur(0.53))).astype("f") / 255
    rub = np.asarray(scuffs.filter(ImageFilter.GaussianBlur(0.69))).astype("f") / 255
    scar = np.clip(nick * 1.5 + 0.22 * stipple - 0.55, 0, 1) * np.minimum(nick * 5, 1)
    dirt = np.maximum(-patina * 0.42 - clouds * 0.38 - 0.4, 0) * reachable
    color = blend(color, [46, 59, 62], dirt * 0.37 + rub * 0.94)
    color = blend(color, [189, 183, 159], scar)
    color = blend(color, [69, 65, 58], np.maximum(nick - 0.68, 0) * 2.6)
    return color, relief - scar * 95 - rub * 26, roughness + scar * 49 - rub * 66 - dirt * 14


def timber(source, index):
    size = (2048, 256)
    y, x = np.mgrid[:256, :2048].astype("f")
    edge = np.minimum(y, 255 - y)
    strip = source[256 * index : 256 * (index + 1)]
    if index % 2:
        strip = strip[:, ::-1]
    grain = strip - strip.mean()
    pore = noise(size, 5, 1)
    stain = noise(size, 285, 44)
    varnish = noise(size, 36, 17) + 0.5 * noise(size, 6, 3)
    rub = np.exp(-edge / 7.7) * np.clip(0.40 + 0.19 * varnish + 0.21 * stain, 0, 1)
    tone = grain * 1.34 + 4.5 * pore + 5.7 * stain + 3.4 * varnish
    tone += rng.uniform(-6, 6)
    tone -= 29 * np.exp(-np.minimum(x, 2047 - x) / 10)
    tone -= np.exp(-edge / 1.6) * 24
    color = np.array([145, 97, 58]) + tone[:, :, None] * [1.1, 0.96, 0.7]
    color = blend(color, [210, 169, 111], rub * 0.69)
    scratches = Image.new("L", size)
    holes = Image.new("L", size)
    d, pin = ImageDraw.Draw(scratches), ImageDraw.Draw(holes)
    for i in range(128):
        u, v = rng.random(2) * size
        width = rng.exponential(17)
        rise = rng.normal() * (1.8 + 0.16 * width)
        d.line((u, v, u + width, v + rise), fill=int(rng.uniform(40, 162)), width=rng.integers(1, 3))
    for i in range(32):
        u = rng.uniform(2, 2046)
        v = abs(rng.normal() * 3.7)
        if i % 2:
            v = 255 - v
        for j in range(rng.integers(2, 12)):
            px, py = u + rng.normal() * 4.3, v + rng.normal() * 1.25
            d.ellipse((px - 2.2, py - 0.8, px + 2.2, py + 1.6), fill=int(rng.uniform(116, 247)))
    for i in range(14):
        u = rng.uniform(10, 2038)
        v = rng.uniform(6, 248)
        r = rng.uniform(0.6, 1.85)
        pin.ellipse((u - r, v - r, u + r, v + r), fill=int(rng.uniform(143, 245)))
        if i < 5:
            pin.line((u, v, u + rng.exponential(12), v + rng.normal() * 0.81), fill=138)
    gouge = np.asarray(holes.filter(ImageFilter.GaussianBlur(0.43))).astype("f") / 255
    scratch = np.asarray(scratches.filter(ImageFilter.GaussianBlur(0.41))).astype("f") / 255
    color = blend(color, [218, 185, 141], scratch * (0.88 + 0.19 * pore))
    color = blend(color, [48, 29, 22], gouge)
    relief = 117 + grain * 1.93 + 13 * pore - 84 * scratch - 111 * gouge
    roughness = 126 + 14 * stain + 16 * varnish + 0.6 * grain + 74 * (scratch + rub + gouge)
    return color, relief, roughness


def post_base(i):
    size = (1024, 512)
    weave = np.asarray(Image.open(out / "weave.jpg").convert("L"), dtype="f")
    face = np.roll(weave, 173 * i, axis=0)[:512]
    y, x = np.mgrid[:512, :1024].astype("f")
    edge = np.abs((x + 128) % 256 - 128)
    dirt = noise(size, 10, 21)
    fade = np.exp(-edge / 4.8)
    dark = 24 * np.exp(-y / 14) + (18 + 5 * dirt) * np.exp(-abs(y - 465) / 31)
    tint = face - dark + 3 * dirt + 2 * noise(size, 7, 98) - 10 * fade
    wear = Image.new("L", size)
    pen = ImageDraw.Draw(wear)
    for _ in range(32):
        u = 256 * rng.integers(4) + rng.normal() * 2
        v = rng.uniform(14, 464)
        for shift in [0, 1024]:
            length = rng.exponential(7)
            pen.line(
                (u + shift, v, u + shift + rng.normal(), v + length),
                fill=int(rng.integers(63, 163)),
                width=rng.integers(1, 4),
            )
    for _ in range(23):
        u, v = rng.uniform(0, 1024), rng.uniform(102, 457)
        pen.line(
            (u, v, u + rng.exponential(19), v + rng.normal() * 4),
            fill=int(rng.integers(22, 68)),
            width=rng.integers(1, 4),
        )
    marks = np.asarray(wear.filter(ImageFilter.GaussianBlur(0.53))).astype("f")
    tint -= marks * np.clip(0.71 + 0.29 * noise(size, 1, 1), 0, 1)
    return np.clip(tint, 0, 255).astype("uint8")


if __name__ == "__main__":
    save("columns", [paint() for _ in range(5)])
    oak = Image.open("tools/assets/oak_veneer_01.jpg").transpose(Image.Transpose.ROTATE_90)
    sample = np.asarray(oak.convert("L").resize((2048, 2048), Image.Resampling.BICUBIC)).astype("f")
    save("timber", [timber(sample, i) for i in range(8)])
    base = np.vstack([post_base(i) for i in range(5)])
    Image.fromarray(base).save(out / "post-base.webp", quality=84)
