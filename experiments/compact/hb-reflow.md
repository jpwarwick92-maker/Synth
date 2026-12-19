# Compact experiment: the clock hub on layout B's rows (`hb-reflow.json`)

2026-12-14. An experiment, not the design. It shows how the clock hub looks re-flowed to the
design standard of layout B (`cb-reflow.json`, 444.31 x 302.6), which Jonathan picked.
`layouts/hub.json` (H3) is unchanged.

## Result

| | H3 | `hb-reflow.json` |
|---|---|---|
| Size | 115 x 230 mm | **115 x 302.6 mm** (72.6 deeper, same width) |
| Rows | A3's: badge band to 39, knob row 39-117, tall row 121-220 | B's: badge band to 24, knob rows 24-104.8 and 108.8-189.6, fader row 193.6-292.6 |
| Sections | Tempo (knob row), Clock (tall row) | Tempo (second knob row), Clock (fader row) |

```
y   0    | Dreamcaster script, SONAMBULISM under it  |  as H3: the badge band and
y  24    |   (the first knob row holds no section)   |  the spare first knob row
y 108.8  | Tempo (95)                                |  second knob row, 80.8 tall
y 193.6  | Clock (95)                                |  fader row, 99 tall
```

Beside the synth, the hub's rows are the synth's: Tempo stands beside the Filter, Clock
beside the Control panel, and the two scripts sit on one line at the top.

## What moved

Every control keeps H3's id, type, stops and x. Only y changed:

| Control | H3 (x, y) | Here (x, y) | Rule |
|---|---|---|---|
| Tap | 32.75, 55 | 32.75, 127.3 | Tempo moves with the synth's second-row lines: +72.3 |
| Run (`underRot` 90) | 32.75, 93.3 | 32.75, 165.6 | +72.3 |
| Beat (light) | 79.25, 47.6 | 79.25, 119.9 | +72.3 |
| Tempo (Full Moon) | 79.25, 84 | 79.25, 156.3 | +72.3 |
| Source | 32.75, 193 | 32.75, 265.6 | Clock moves with the synth's fader row: +72.6 |
| Beats | 79.25, 193 | 79.25, 265.6 | +72.6 |

- **Why +72.3 and +72.6.** H3's lines are A3's. Layout B's second knob row sits 69.8 mm
  lower than A3's knob row, and its lines sit 2.5 mm lower again inside the taller row
  (A3's Engine buttons at 55 became B's 127.3; the lower line 96.2 became 168.5). Its fader
  row sits exactly 72.6 lower than A3's tall row, display and button line included.
- **What it keeps.** Tap sits on the synth's second-row button line (127.3), level with
  the oscillators' Engine buttons. Run's and Tempo's names share one baseline (183.5), the
  synth's lower name line in that row. The display window is level with the synth's (y 203.6)
  and Source and Beats are on the synth's button line (y 265.6), as on H3.
- **The badges** keep H3's places and sizes: the Dreamcaster script at 92 x 17.3 from y 5,
  SONAMBULISM at its true size from y 26.5. The script sits within 2 mm of the synth's
  Dreamweaver script (y 3).
- **The REAR note** moves to y 299, as on the synth.
- **Distance from the player is unchanged.** All of the extra height is in the spare row at
  the back. Tap is 175 mm from the front edge (175 on H3), Run and the Full Moon 137 and
  146 (both as H3), Source and Beats 37 (37).

## Rules and sizes changed

| | H3 | Here | Why |
|---|---|---|---|
| `sizes.bracket.width` | 19 | 18.2 | Layout B's bracket, so both faces share one bracket width. |

Nothing else. The rules (`knobSpacingMin` 22, `letteringGapMin` 2.5, the paddings 5 / 3 / 5,
`engraveMinLine` 0.25, `minGap` 1) are H3's, which are B's. **The generic selector board is
unchanged**: `selectorLeader` (elbow 15, run 3.5), `selectorStep` 30 and `ledIn` 1.5 are
H3's and B's. The `underside` block is H3's, unchanged.

## Why the badges take the spare row

Three arrangements were drawn and checked. All three pass the hub page's checks with 0
problems:

1. **Badges in the spare row, where H3 has them (kept: `hb-reflow.json`).**
   - Beside the synth, the two scripts sit on one line at nearly the same size.
   - SONAMBULISM keeps its true size, so the same badge pieces serve.
   - Tempo and Clock keep H3's arrangement exactly, and they line up with the synth's
     second row and fader row.
   - The cost: on its own, the hub has about 75 mm of empty black between SONAMBULISM and
     the Tempo section.
2. **The same, with the badges centred in the spare row (not kept).** On its own the hub
   reads as a nameplate over two sections. Beside the synth, though, the scripts no longer
   share a line, and the hub's logo floats level with the synth's Arp row.
3. **Tempo as one section over both knob rows (kept as an alternative:
   `hb-reflow-span.json`).** It looks the most finished on its own:
   - Tempo is drawn on one centre axis. The Beat light's name is on the synth's first-row
     knob-name line, the Full Moon sits below it, and Tap and Run stand side by side on the
     second row's lower line. Run needs no quarter turn behind the panel there.
   - But the stacked badges must fit layout B's 24 mm band. At 62% of H3's size (script
     56.9 x 10.7, SONAMBULISM 37.6 x 4.2), SONAMBULISM is no longer at its true size, so it
     needs a new badge piece, and it sits close over the TEMPO title.
   - The Full Moon moves about 53 mm further from the player (199 mm from the front edge
     against 146), and the Beat light 72 mm further (255 against 182).

## For Jonathan to decide

1. **Spare row or tall Tempo.** `hb-reflow.json` (badges at the top, Tempo where it was)
   or `hb-reflow-span.json` (Tempo over both knob rows, smaller badges).
2. **What the spare row is for.** As drawn it is the hub's nameplate. It is a 95 x 80.8 mm
   space beside the synth's Arp. It could take controls later, for example the four
   assignable knobs dropped on 2026-12-13, without moving anything else.
3. **The hub grows 72.6 mm deep**, as noted for layout B (`cb-reflow.md`, accommodation 3):
   - its face, shield, steel and enclosure;
   - `FaceHeight` in its Fusion model;
   - the mock STEP files.

## Checks

- **The hub page's own checks** (`window.__hub.problems`): **0 problems** for both files.
  - They cover spacing, the grid (section rows on one column with equal gaps), lettering
    overlaps, breathing room, engraved line widths and the underside.
  - The grid check reads only rows that hold sections. The spare row holds none, so the
    two section rows pass as they stand. For the span file the two section rows are Tempo
    and Clock.
- **Pictures:** face, underside (nothing red in either) and the hub beside layout B at one
  scale.
- **Harness:** `sh tests/page/hubvariant.sh experiments/compact/hb-reflow.json
  experiments/compact/cb-reflow.json` builds a site with the hub variant and the synth
  layout, runs the hub page with `?layout=`, and writes `checks.txt`, `face.png`,
  `underside.png` and `pair.png` to `build/hub-variants/<name>/`.
- **The hub page's "Beside the synth" view** sizes the pair for a 676 mm synth
  (`web/hub.js`). The harness sets the widths itself for the pair picture. The page needs
  the same change, reading the synth's width from its layout, if layout B is adopted.

## To check on a mock-up

- **The empty top** of the hub on its own, and beside the synth at the real tilt.
- **Run's quarter-turned switch:** the same relation to Tap as on H3 (38.3 mm apart),
  so it should behave as on H3.
- **Tempo's labels** with the 18.2 mm brackets instead of 19, by eye beside the synth.
