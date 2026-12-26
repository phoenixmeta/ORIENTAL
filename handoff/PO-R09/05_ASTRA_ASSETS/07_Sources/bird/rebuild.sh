#!/bin/sh
set -eu
cd "$(dirname "$0")"
export OPENBLAS_NUM_THREADS=1
g++ -std=c++17 -fPIC -O3 -ffast-math -shared render.cpp -o render.so
python bird.py render
python export.py
python verify.py > verify.log
cat verify.log
