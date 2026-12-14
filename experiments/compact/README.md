# Compact layout experiments (not for the build)

Experimental variants of the synth's face, made on 2026-12-14 to see how far the panel
can shrink, mainly in width, with the current parts and panel stack. Nothing here is
drawn by the page or used by the hardware files; `layouts/a3.json` is still the design.

- `a3-baseline.json`: layout A3 as it stood when the experiment began (676 x 230 mm).

To check a variant and get its pictures:

    sh tests/page/variant.sh experiments/compact/<name>.json

Add `--quick` for the layout checks alone (spacing, grid, lettering, breathing room,
engraved lines, underside) in a couple of seconds, for iterating. The results go to `build/variants/<name>/`: `checks.txt` (the 172 page checks run
against the variant), `face.png` and `underside.png`.
