import os
import shutil
import subprocess
from pathlib import Path
from struct import pack
from tempfile import TemporaryDirectory


def triangle(lamp_area):
    vertices = b''.join(
        pack('<9f', x, 0, z, 0, 1, 0, 1, 1, 1) for x, z in [(0, 0), (1, 0), (0, 1)]
    )
    face = pack('<3I', 0, 2, 1)
    lamp = pack('<6f', 0.5, 2, 0.5, 1, 1, lamp_area)
    return pack('<2I', 3, 1) + vertices + face + pack('<I', 1) + lamp


def bake(root, *, reused=False, status=0):
    result = subprocess.run(
        ['bash', 'tools/bake.sh', '32'],
        cwd=root,
        env={**os.environ, 'BAKE_CACHE': '1'},
        text=True,
        capture_output=True,
    )
    assert result.returncode == status, result.stderr
    assert ('Reusing' in result.stdout) == reused, result.stdout
    return (root / 'public/gi.bin').read_bytes()


with TemporaryDirectory() as folder:
    root = Path(folder)
    (root / 'public').mkdir()
    (root / 'tools').mkdir()
    for name in ['tools/bake.sh', 'tools/bake.cpp', 'tools/solve.py', 'public/transmission.png']:
        shutil.copy(Path(__file__).resolve().parents[1] / name, root / name)
    scene = root / 'tools/input.bin'

    scene.write_bytes(triangle(1))
    original = bake(root)
    (root / 'public/gi.bin').unlink()
    assert bake(root, reused=True) == original

    scene.write_bytes(triangle(6))
    changed = bake(root)
    assert len(original) == len(changed) == 9 and changed != original
    (root / 'tools/gi.bin').write_bytes(bytes(9))
    assert bake(root) == changed

    scene.write_bytes(triangle(6)[:-1])
    for _ in range(2):
        assert bake(root, status=3) == changed
    print('Lighting reuse, invalidation, corruption and failed retries passed')
