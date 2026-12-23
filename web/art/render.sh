#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
mkdir -p output/render
for phase in day night; do
  "${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}" --background --factory-startup --offline-mode --disable-autoexec --python-exit-code 1 -P art/coast.py -- 3000 36 "$phase"
  cwebp -quiet -q 93 -sharp_yuv output/render/"$phase".png -o public/art/"$phase".webp
  cwebp -quiet -resize 1600 0 -q 90 -sharp_yuv output/render/"$phase".png -o public/art/"$phase"-s.webp
done
cp output/render/screen.json src/
"${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}" --background --factory-startup --offline-mode --disable-autoexec --python-exit-code 1 -P art/cloud.py
cwebp -quiet -q 90 output/render/cloud.png -o public/art/cloud.webp
"${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}" --background --factory-startup --offline-mode --disable-autoexec --python-exit-code 1 -P art/bookshop.py -- 1600 36
cwebp -quiet -q 92 -sharp_yuv output/render/bookshop.png -o public/art/bookshop.webp
