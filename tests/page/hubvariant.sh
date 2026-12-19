#!/bin/sh
# The hub page's checks and review pictures for one variant layout of the clock hub.
#
#   sh tests/page/hubvariant.sh experiments/compact/hb-reflow.json [synth-layout.json]
#
# The hub page draws layouts/<name>.json when given ?layout=<name>, so the variant is copied
# into a site of its own under build/hub-variants/<name>/site. The synth it is pictured beside
# is layouts/synth.json unless another synth layout is given. Results in build/hub-variants/<name>:
# checks.txt (the page's own problem list), face.png, underside.png and pair.png.
set -e
src="$1"; name=$(basename "$src" .json)
root=$(git rev-parse --show-toplevel)
out="$root/build/hub-variants/$name"; site="$out/site"
main=E:/Jon/Documents/Synth
[ -d "$root/tests/page/node_modules" ] || cp -r "$main/tests/page/node_modules" "$root/tests/page/"
rm -rf "$site"; mkdir -p "$site/layouts"
cp -r "$root/web/." "$site/"
cp "$root"/layouts/*.json "$site/layouts/"
cp "$src" "$site/layouts/$name.json"
[ -n "$2" ] && cp "$2" "$site/layouts/synth.json"
export PLAYWRIGHT_BROWSERS_PATH="${PLAYWRIGHT_BROWSERS_PATH:-E:/Jon/tools/ms-playwright}"
node "$root/tests/page/hubshot.mjs" "$site" "$name" "$out" | tee "$out/checks.txt"
