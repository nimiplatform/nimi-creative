#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
mkdir -p public/art output/island
"${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}" -b --factory-startup --offline-mode --disable-autoexec --python-exit-code 1 -P art/island.py -- 1800 48 0
for n in 1 2 3; do
  cwebp -quiet -q 92 -sharp_yuv "output/island/$n.png" -o "public/art/island-$n.webp"
done
