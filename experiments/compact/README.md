# Compact layout experiments (not for the build)

Experimental variants of the synth's face, made on 2026-12-14 to see how far the panel
can shrink, mainly in width, with the current parts and panel stack. Variant B was
picked and became the design on 2026-12-19: it is now `layouts/synth.json`, which the
page draws, and the firmware was brought up to it. Nothing else here is drawn by the page
or used by the hardware files.

- `a3-baseline.json`: layout A3 as it stood when the experiment began (676 x 230 mm).
- `ca-tight-grid.json` (A, notes in `ca-tight-grid.md`): A3's two rows and five columns
  with every number tightened. **496 x 230 mm**, 180 mm narrower. 172 checks, 0 failed.
  Needs a shorter selector leader (14/1.5), so the generic selector board changes for the
  hub too.
- B (now `layouts/synth.json`, was `cb-reflow.json`; notes in `cb-reflow.md`): three rows instead of two. **444.31 x 302.6
  mm**, 231.7 mm narrower and 72.6 mm deeper. The variant picked: revised with the lever
  switches level with the knobs, five knobs moved from encoder pages, two new knobs
  (Vibrato, Fold), and Voice and Osc 2 widened onto four shared columns 30 mm apart. With the tests'
  window tall enough for the panel it fails only the grid check (which hard-codes two rows)
  and four checks that the firmware and the control counts settle. Also
  `cb-reflow-enc.json` (425 x 297, encoders in a square, not revised) and `cb-reflow-4rows.json`
  (351 x 400).
- `cc-restack.json` (C, notes in `cc-restack.md`): A3's two rows and height, selectors
  stacked in pairs. **544 x 230 mm**, 132 mm narrower. 172 checks, 0 failed. Only
  `sectionPaddingEnds` changes (5 to 4); the generic board and the hub are untouched.
- `hb-reflow.json` (notes in `hb-reflow.md`): the clock hub on layout B's rows, **115 x
  302.6 mm**. Tempo in the second knob row, Clock in the fader row, and the badges in the
  spare first row. The hub page's checks: 0 problems. Also `hb-reflow-span.json`, with
  Tempo over both knob rows and smaller badges.
- `hb-116.json` (notes in `hb-116.md`): the hub at **116 x 302.6 mm** with the top row Jonathan
  chose: an Outputs section with the four run switches, Source and Resync, then Tempo, then
  Clock with Beats and Bars. SONAMBULISM stands smaller under the script. The hub page's
  checks: 0 problems.

The three designs were made by separate agents, each with one strategy, on 2026-12-14.

To check a variant and get its pictures:

    sh tests/page/variant.sh experiments/compact/<name>.json

Add `--quick` for the layout checks alone (spacing, grid, lettering, breathing room,
engraved lines, underside) in a couple of seconds, for iterating. The results go to `build/variants/<name>/`: `checks.txt` (the 172 page checks run
against the variant), `face.png` and `underside.png`.

For a hub layout, `sh tests/page/hubvariant.sh <hub-layout.json> [synth-layout.json]` runs the
hub page's own checks and takes `face.png`, `underside.png` and `pair.png` (the hub beside
the synth at one scale) into `build/hub-variants/<name>/`.
