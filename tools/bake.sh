#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

# Debian 13 has Embree 4 in libembree-dev. EMBREE_ROOT also supports a
# separate Embree 4 installation with include/ and lib/ directories.
opts=()
if [[ -n "${EMBREE_ROOT:-}" ]]; then
  opts+=("-I$EMBREE_ROOT/include" "-L$EMBREE_ROOT/lib" "-Wl,-rpath,$EMBREE_ROOT/lib")
elif [[ -f tools/usr/include/embree4/rtcore.h ]]; then
  opts+=(-Itools/usr/include)
fi
python3 -c "from PIL import Image; open('tools/transmission.raw','wb').write(Image.open('public/transmission.png').tobytes())"
"${CXX:-g++}" tools/bake.cpp -o tools/bake -std=c++17 -O3 -march=native -ffast-math -fopenmp "${opts[@]}" -l:libembree4.so.4
OMP_NUM_THREADS="${OMP_NUM_THREADS:-4}" tools/bake "${1:-192}"
cp tools/gi.bin public/gi.bin
