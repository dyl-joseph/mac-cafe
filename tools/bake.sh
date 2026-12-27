#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

opts=(-march=native -fopenmp)
libs=(-l:libembree4.so.4)
if [[ "$(uname -s)" == Darwin ]]; then
  EMBREE_ROOT="${EMBREE_ROOT:-$(brew --prefix embree)}"
  LIBOMP_ROOT="${LIBOMP_ROOT:-$(brew --prefix libomp)}"
  opts=(-mcpu=native -Xpreprocessor -fopenmp "-I$LIBOMP_ROOT/include" "-L$LIBOMP_ROOT/lib")
  libs=(-lembree4 -lomp)
fi
if [[ -n "${EMBREE_ROOT:-}" ]]; then
  opts+=("-I$EMBREE_ROOT/include" "-L$EMBREE_ROOT/lib" "-Wl,-rpath,$EMBREE_ROOT/lib")
elif [[ -f tools/usr/include/embree4/rtcore.h ]]; then
  opts+=(-Itools/usr/include)
fi
"${CXX:-g++}" tools/bake.cpp -o tools/bake -std=c++17 -O3 -ffast-math "${opts[@]}" "${libs[@]}"
# Leave two cores free, but never drop below four threads.
threads=$(($(getconf _NPROCESSORS_ONLN) - 2))
((threads >= 4)) || threads=4
OMP_NUM_THREADS="${OMP_NUM_THREADS:-$threads}" python3 tools/solve.py "$@"
if [[ "${2:-}" == --dorm ]]; then
  cp tools/dorm-gi.bin src/dorm/gi.bin
else
  cp tools/gi.bin public/gi.bin
fi
