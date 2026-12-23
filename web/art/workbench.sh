#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
mkdir -p output/render public/art
for shot in kit cup plug parcel;do
  "${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}" -b --factory-startup --offline-mode --disable-autoexec --python-exit-code 1 -P art/workbench.py -- "$shot" "${1:-1560}" "${2:-36}"
  if [ "${1:-1560}" -ge 1200 ]; then cwebp -quiet -sharp_yuv -q 92 output/render/"$shot".png -o public/art/"$shot".webp;fi
done
