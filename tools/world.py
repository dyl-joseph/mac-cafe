import hashlib
import math
import sys
from pathlib import Path

import shapefile
from PIL import Image, ImageDraw, ImageFont

root = Path(__file__).resolve().parents[1]
source = Path(sys.argv[1])
digest = hashlib.sha256(source.read_bytes()).hexdigest()
if digest != '5fed433373581fa648920435f937d95f2d3c0200e067409c6478dcdf1b853139':
    raise ValueError('Expected the Natural Earth 5.1.1 Admin 0 countries archive at 1:50m')

scale = 2
width, height = 3072, 1872
paper = '#f2e8cc'
ink = '#26352c'
plate = Image.new('RGB', (width * scale, height * scale), paper)
draw = ImageDraw.Draw(plate)
fonts = {}


def place(x, y):
    return round(x * scale), round(y * scale)


def box(x0, y0, x1, y1, color, outline=None, stroke=1):
    draw.rectangle((place(x0, y0), place(x1, y1)), color, outline, stroke * scale)


def label(x, y, text, size, fill=ink, anchor='mm', italic=False, weight=540):
    key = size, italic, weight
    if key not in fonts:
        family = 'instrumentsans-italic.ttf' if italic else 'instrumentsans.ttf'
        font = ImageFont.truetype(root / 'public' / 'font' / family, size * scale)
        font.set_variation_by_axes([weight])
        fonts[key] = font
    draw.text(place(x, y), text, fill=fill, font=fonts[key], anchor=anchor)


def project(lon, lat):
    lat = math.radians(max(-90, min(90, lat)))
    lon = math.radians(lon)
    angle = math.acos(math.cos(lat) * math.cos(lon / 2))
    ratio = angle / math.sin(angle) if angle else 1
    x = lon / math.pi + ratio * math.cos(lat) * math.sin(lon / 2)
    y = 0.5 * (lat + ratio * math.sin(lat))
    return width / 2 + x * 573, 870 - y * 474


def path(coords):
    return [place(*project(*point)) for point in coords]


def line(coords, color, thickness):
    draw.line(path(coords), fill=color, width=round(thickness * scale))


frame = [(x, 90) for x in range(-180, 181)] + [(180, y) for y in range(90, -91, -1)]
frame += [(x, -90) for x in range(180, -181, -1)] + [(-180, y) for y in range(-90, 91)]
box(14, 14, width - 14, height - 14, None, '#435857', 3)
box(21, 21, width - 21, height - 21, None, '#987c52')
label(126, 73, 'G E O G R A P H Y', 21, anchor='lm', weight=680)
label(width - 126, 73, 'POLITICAL MAP     /     WINKEL TRIPEL', 19, anchor='rm')
label(width / 2, 65, 'T H E   W O R L D', 52, weight=700)
draw.polygon(path(frame), '#88b5cb')
colors = ['#e2bc75', '#e78963', '#92b683', '#d7d479', '#cd8893', '#a99fc5', '#d59d65', '#89b999', '#efc2a5']
countries = []
for item in shapefile.Reader(str(source)).iterShapeRecords():
    row, shape = item.record, item.shape
    color = colors[(row['MAPCOLOR9'] - 1) % len(colors)]
    ends = list(shape.parts) + [len(shape.points)]
    for i, j in zip(ends, ends[1:]):
        ring = shape.points[i:j]
        if len(ring) < 3:
            continue
        sea = shapefile.signed_area(ring) > 0
        draw.polygon(path(ring), '#88b5cb' if sea else color, '#705f4e', width=1)
    countries.append((row['NAME'], row['LABEL_X'], row['LABEL_Y'], row['LABELRANK'], color))

for lon in range(-165, 180, 15):
    line([(lon, lat) for lat in range(-90, 91, 2)], '#658593', 0.5)
    if lon % 30 == 0:
        x, y = project(lon, -90)
        label(x, y + 13, f'{abs(lon)}°', 12)
for lat in range(-75, 90, 15):
    line([(lon, lat) for lon in range(-180, 181, 2)], '#66899a', 0.5 if lat else 1.2)
    for side in (-1, 1):
        x, y = project(side * 180, lat)
        label(x + side * 27, y, f'{abs(lat)}°', 14)
line(frame, '#2e6276', 1.6)
for lon, lat, name in [
    (-153, 10, 'P A C I F I C'), (152, -5, 'P A C I F I C'), (-37, 26, 'A T L A N T I C'),
    (-15, -23, 'A T L A N T I C'), (79, -21, 'I N D I A N'), (6, 83, 'A R C T I C'),
]:
    x, y = project(lon, lat)
    label(x, y, name, 22, '#28495d', italic=True)
    label(x, y + 24, 'O C E A N', 17, '#28495d', italic=True)
occupied = []
for name, lon, lat, rank, color in sorted(countries, key=lambda row: row[3]):
    if rank > 6 or not name:
        continue
    x, y = project(lon, lat)
    size = max(11, 24 - rank * 3)
    if name.startswith('United States'):
        name = 'United States'
        size = 17
    text = name.upper() if rank < 3 else name
    half = size * len(text) * 0.31
    if half > 130 or any(abs(xx-x) < half+w and abs(yy-y) < size+3 for xx, yy, w in occupied):
        continue
    label(x, y, text, size, weight=620)
    occupied.append((x, y, half))
for i, (name, lon, lat, rank, color) in enumerate(sorted(countries)):
    col, row = divmod(i, 11)
    x = 61 + col * 135
    y = 1663 + row * 14
    box(x, y - 4, x + 12, y + 4, color, '#9b8d73')
    label(x + 18, y, name[:22], 10, anchor='lm')
label(61, height - 39, 'COUNTRIES  &  TERRITORIES', 13, anchor='lm', weight=670)
label(width-61, height - 39, 'Made with Natural Earth   •   1:50m', 13, anchor='rm')
plate = plate.resize((width, height), Image.Resampling.LANCZOS)
plate.save(root / 'public' / 'hall-map.webp', quality=95, method=6)
