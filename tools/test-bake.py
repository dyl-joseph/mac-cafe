import os
import shutil
import subprocess
from pathlib import Path
from struct import pack
from tempfile import TemporaryDirectory


def triangle(lamp_area, *, canopy=None):
    vertices = b''.join(
        pack('<9f', x, 0, z, 0, 1, 0, 1, 1, 1) for x, z in [(0, 0), (1, 0), (0, 1)]
    )
    face = pack('<3I', 0, 2, 1)
    if canopy:
        vertices += b''.join(
            pack('<9f', x, 1, z, 0, -1, 0, 0, 0, 0)
            for x, z in [(-4, -4), (9, -4), (-4, 9)]
        )
        face += pack('<3I', 3, 4, 5)
    count = 6 if canopy else 3
    interior = 6 if canopy == 'inside' else 3
    lamp = pack('<6f', 0.5, 2, 0.5, 1, 1, lamp_area)
    openings = pack('<7f2I', 3.1, 14.72, 0.575, -3.75, 7.38, 26.52, 34.5, 3, interior)
    return pack('<2I', count, count // 3) + vertices + face + pack('<I', 1) + lamp + openings


def bake(root, *, reused=False, status=0, threads='2'):
    result = subprocess.run(
        ['bash', 'tools/bake.sh', '32'],
        cwd=root,
        env={**os.environ, 'BAKE_CACHE': '1', 'OMP_NUM_THREADS': threads},
        text=True,
        capture_output=True,
    )
    assert result.returncode == status, result.stderr
    assert ('Reusing' in result.stdout) == reused, result.stdout
    return (root / 'public/gi.bin').read_bytes()


def check_resume(root, expected):
    checkpoint = root / 'tools/bake.checkpoint'
    output = root / 'tools/gi.bin'

    def solve(resume):
        result = subprocess.run(
            ['tools/bake', '32'],
            cwd=root,
            env={**os.environ, 'MAC_CAFE_BAKE_KEY': 'test', 'OMP_NUM_THREADS': '2'},
            capture_output=True,
            text=True,
            check=True,
        )
        assert ('Resuming lighting at pass 3' in result.stderr) == resume, result.stderr
        assert output.read_bytes() == expected

    solve(False)
    output.unlink()
    solve(True)
    damaged = bytearray(checkpoint.read_bytes())
    damaged[-1] ^= 1
    checkpoint.write_bytes(damaged)
    solve(False)


with TemporaryDirectory() as folder:
    root = Path(folder)
    (root / 'public').mkdir()
    (root / 'tools').mkdir()
    for name in ['tools/bake.sh', 'tools/bake.cpp', 'tools/solve.py', 'public/transmission.png']:
        shutil.copy(Path(__file__).resolve().parents[1] / name, root / name)
    scene = root / 'tools/input.bin'

    scene.write_bytes(triangle(1))
    original = bake(root)
    check_resume(root, original)
    (root / 'public/gi.bin').unlink()
    assert bake(root, reused=True, threads='3') == original

    scene.write_bytes(triangle(6))
    changed = bake(root)
    assert len(original) == len(changed) == 9 and changed != original
    (root / 'tools/gi.bin').write_bytes(bytes(9))
    assert bake(root) == changed

    scene.write_bytes(triangle(6, canopy='outside'))
    assert bake(root)[:9] == changed
    scene.write_bytes(triangle(6, canopy='inside'))
    occluded = bake(root)
    assert sum(occluded[:9]) < sum(changed)
    print('Exterior geometry preserves café light and interior geometry blocks it')

    misplaced = bytearray(triangle(6, canopy='outside'))
    face = 8 + 6 * 36
    misplaced[face:face+24] = misplaced[face+12:face+24] + misplaced[face:face+12]
    scene.write_bytes(misplaced)
    assert bake(root, status=4) == occluded

    scene.write_bytes(triangle(6)[:-1])
    for _ in range(2):
        assert bake(root, status=3) == occluded
    print('Lighting reuse, invalidation, corruption and failed retries passed')
