import os
import subprocess
import sys
from hashlib import sha256
from pathlib import Path
from shutil import copy
from tempfile import TemporaryDirectory

from PIL import Image

dorm = sys.argv[2:3] == ['--dorm']
scene = Path('tools/dorm-input.bin' if dorm else 'tools/input.bin')
mask = Path('tools/transmission.raw')
solver = Path('tools/bake')
output = Path('tools/dorm-gi.bin' if dorm else 'tools/gi.bin')
destination = Path('src/dorm/gi.bin' if dorm else 'public/gi.bin')
stamp = output.with_name(output.name + '.sha256')


def digest(path):
    value = sha256()
    with path.open('rb') as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b''):
            value.update(block)
    return value.digest()


def inputs():
    args = [os.environ['OMP_NUM_THREADS'], *sys.argv[1:]]
    key = sha256(os.fsencode('\0'.join(args)))
    for path in (scene, mask, solver):
        key.update(digest(path))
    return key.digest()


with Image.open('public/transmission.png') as image:
    if image.size != (3072, 512) or image.mode not in ('L', 'RGB'):
        sys.exit('Expected a 3072 x 512 grayscale or RGB canopy mask.')
    mask.write_bytes(image.getchannel(0).tobytes())

cache = os.getenv('BAKE_CACHE') == '1'
key = inputs() if cache else b''
reused = cache and stamp.is_file() and output.is_file() and stamp.read_bytes() == key + digest(output)
if reused:
    print('Reusing the previous lighting solve')
else:
    env = {**os.environ, 'MAC_CAFE_BAKE_KEY': key.hex()}
    result = subprocess.run([solver, *sys.argv[1:]], env=env)
    if result.returncode:
        sys.exit(result.returncode)
    if cache and inputs() != key:
        sys.exit('Changed inputs. Run the bake again.')

with scene.open('rb') as stream:
    vertices = int.from_bytes(stream.read(4), 'little')
with TemporaryDirectory(dir=destination.parent) as folder:
    staged = Path(folder) / destination.name
    copy(output, staged)
    if staged.stat().st_size != 3 * vertices:
        sys.exit('Incomplete lighting. Run the bake again.')
    if cache and not reused:
        stamp.write_bytes(key + digest(output))
        Path('tools/bake.checkpoint').unlink(missing_ok=True)
    staged.replace(destination)
