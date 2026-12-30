#!/usr/bin/env bash
set -euo pipefail
umask 077
out=$(realpath -m "${1:?new output directory required}")
cd "$(dirname "$0")/.."
mkdir -m700 "$out"
git rev-parse HEAD > "$out/CANDIDATE-BASE"
cp ../VERSION "$out/"
mkdir "$out/comfyui-gateway"
cp -a --reflink=auto src package.json package-lock.json node_modules mock "$out/comfyui-gateway/"
cp --parents -r test/fixtures "$out/comfyui-gateway/"
cd "$out/comfyui-gateway"
for file in src/*.js mock/*.mjs; do node --check "$file"; done
node --input-type=module -e 'await import("./src/gpu-service.js"); await import("./src/server.js")'
find src mock test/fixtures package*.json -type f -print0 | sort -z | xargs -0 sha256sum > ../CANDIDATE-SOURCES
sha256sum -c ../CANDIDATE-SOURCES >/dev/null
