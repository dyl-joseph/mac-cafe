import os
import subprocess
import sys
from hashlib import sha256
from pathlib import Path

from PIL import Image

dorm = sys.argv[2:3] == ['--dorm']
scene = Path('tools/dorm-input.bin' if dorm else 'tools/input.bin')
mask = Path('tools/transmission.raw')
solver = Path('tools/bake')
output = Path('tools/dorm-gi.bin' if dorm else 'tools/gi.bin')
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
    mask.write_bytes(image.tobytes())

cache = os.getenv('BAKE_CACHE') == '1'
if cache:
    key = inputs()
    if stamp.is_file() and output.is_file() and stamp.read_bytes() == key + digest(output):
        print('Reusing the previous lighting solve')
        sys.exit(0)

env = os.environ.copy()
env['MAC_CAFE_BAKE_KEY'] = key.hex() if cache else ''
result = subprocess.run([solver, *sys.argv[1:]], env=env)
if result.returncode:
    sys.exit(result.returncode)
if cache:
    with scene.open('rb') as stream:
        vertices = int.from_bytes(stream.read(4), 'little')
    if output.stat().st_size != 3 * vertices or inputs() != key:
        sys.exit('Incomplete lighting or changed inputs. Run the bake again.')
    stamp.write_bytes(key + digest(output))
    Path('tools/bake.checkpoint').unlink(missing_ok=True)
