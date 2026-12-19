#!/bin/sh
# Run the page checks and take review screenshots for one variant layout of the synth.
#
#   sh tests/page/variant.sh experiments/compact/c1.json           full run and pictures
#   sh tests/page/variant.sh experiments/compact/c1.json --quick   layout checks only (seconds)
#
# The page always draws layouts/synth.json, so each variant gets a site of its own under
# build/variants/<name>/site with the variant copied in as synth.json. Results:
# build/variants/<name>/checks.txt, face.png and underside.png.
set -e
src="$1"; name=$(basename "$src" .json)
root=$(git rev-parse --show-toplevel)
out="$root/build/variants/$name"; site="$out/site"
main=E:/Jon/Documents/Synth
[ -d "$root/tests/page/node_modules" ] || cp -r "$main/tests/page/node_modules" "$root/tests/page/"
wasm="$root/build/firmware.wasm"; [ -f "$wasm" ] || wasm="$main/build/firmware.wasm"
rm -rf "$site"; mkdir -p "$site/layouts"
cp -r "$root/web/." "$site/"
cp "$root"/layouts/*.json "$site/layouts/"
cp "$src" "$site/layouts/synth.json"
cp "$wasm" "$site/"
printf '{"build":"%s","date":"%s"}\n' "$name" "$(date -u +%Y-%m-%d)" > "$site/build.json"
export PLAYWRIGHT_BROWSERS_PATH="${PLAYWRIGHT_BROWSERS_PATH:-E:/Jon/tools/ms-playwright}"
if [ "$2" = "--quick" ]; then node "$root/tests/page/quick.mjs" "$site"; exit 0; fi
node "$root/tests/page/run.mjs" "$site" "$out/shots" > "$out/checks.txt" 2>&1 || true
grep -E "FAIL|page checks" "$out/checks.txt" || true
node "$root/tests/page/shoot.mjs" "$site" "$out"
