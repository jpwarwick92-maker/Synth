# CA, "tight grid": 496 x 230 mm

Experiment of 2026-12-14, not for the build. `ca-tight-grid.json` is layout A3 with the same
parts, panel stack, control list and design language (two rows on five shared columns, names
and brackets under every control, selector leaders), and every number and position tightened.
The panel is **496 x 230 mm, 180 mm (26.6 %) narrower than A3's 676**. The height is unchanged.

Full run: **172 page checks, 0 failed**, 0 underside clashes. No file in `web/`, `tests/` or
`layouts/` was changed.

## Where the 180 mm came from

| | A3 | CA | What sets the CA width |
|---|---|---|---|
| Side margins | 2 x 10 | 2 x 6 | a decision, see below |
| Gaps between sections | 4 x 4 | 4 x 2 | a decision, see below |
| Column 1: Osc 1 / Filter envelope | 102 | 78 | four faders 19.3 apart (the names SUSTAIN and RELEASE) |
| Column 2: Osc 2 / Amp envelope | 124 | 96.75 | the same four faders, Velocity 18 mm from Release; Osc 2 needs 94.6 |
| Column 3: Voice / Mixer | 130 | 102.75 | four faders at 17, then the Sub pitch board 1 mm from the Sub fader's body |
| Column 4: Filter / Control panel | 134 | 118 | the 77.2 mm display board with an encoder body 1 mm from each end |
| Column 5: LFO / Arp | 150 | 80.5 | two odd selector boards 1 mm apart (LFO); Octaves, HOLD, CHORD in a line (Arp) |

The bottom row sets four of the five columns. The top row has spare room in columns 1, 3 and 4
(about 15, 24 and 10 mm), so knob spacing there was left alone.

## Rules and sizes changed

| Rule or size | A3 | CA | Why it holds |
|---|---|---|---|
| `sizes.selectorLeader` | elbow 15, run 3.5 | elbow 14, run 1.5 | Stop names start 3 mm closer to the knob. The limit is the LED under a 15 degree stop: its corner is now 13.5 mm from the selector's centre, 0.5 mm outside the switch's 26 mm body (it was 16.4). Worth about 30 mm of width, as selectors and their boards set columns 3 and 5 and most of the top row. |
| `sizes.bracket.width` | 19 | 14.5 | Lets the Mixer faders reach the 17 mm that `faderSpacingMin` already allowed (bracket 14.5 + 2.5 clear). Names wider than 13.5 mm get a bracket 0.5 mm past each end, so brackets are no longer all one width. |
| `sizes.bracket.over` | 0.8 | 0.5 | Only for names wider than the bracket. |
| `rules.letteringGapMin` | 2.5 | 2.0 | Leaves 0.8 mm of black shield between two lit pockets (each is the lettering plus 0.6), down from 1.3. Used in a few places only (Sustain/Release, the LFO); 2.5 would cost about 4 mm. |
| `rules.sectionPaddingBody` | 5 | 2.5 | Looks only: the border is an engraved line. Spacing to the neighbour over the border is still held by the spacing rules and the underside checks. |
| `rules.sectionPaddingText` | 3 | 1.5 | Looks only, as above. |
| Side margin (section x) | 10 | 6 | Nothing behind the steel is nearer than 8.4 mm to a side edge (A3: 14.0). |
| Gap between sections | 4 | 2 | Two engraved lines 2 mm apart. The page wants one gap across and down, so the knob row is 80 mm tall (y 39 to 119) instead of 78. The fader row is unchanged (y 121 to 220). |

Not changed: `knobSpacingMin` 22, `faderSpacingMin` 17, `sectionPaddingEnds` 5, `engraveMinLine`
0.25, `minGap` 1, the inlay web 1.5, every `labelY`, the tile, and every part's size.

## Positions changed

- **Osc 1 and Osc 2:** the two selectors no longer sit side by side. Engine and Octave are on
  the upper line, Wave and Macro (Osc 2: Wave, Detune, X-Mod) on the lower. Side by side they
  need 82 mm, and the column is 78.
- **LFO:** Shape and Sync on the upper line; Rate, Target, Depth on the lower. Target sits
  1.1 mm higher than the two knobs (y 95.5 against 96.6), so the lit names PITCH and MACRO
  clear the knobs' nut holes. Three selectors on one line need about 130 mm.
- **Arp:** Tempo, Mode, Gate on the upper line with Mode 7.5 mm higher than the knobs (so
  OFF and PLAY clear the knobs' nut holes); Octaves, HOLD, CHORD on the lower. HOLD and CHORD
  are 22 mm apart.
- **Control panel:** the encoders are as close to the display board as `minGap` allows. The
  board's active area is off-centre, so the display now sits 4.85 mm left of centre between
  the encoders: 5.5 mm from the left pair's caps, 15.2 mm from the right pair's. Buttons are
  23.2 mm apart (A3: 25.75).
- **Faders:** envelopes 19.3 apart (A3: 25 and 23), Mixer 17 (21.75). Velocity is 18 mm from
  Release (23), Sub pitch 25.8 mm from Sub (29.75). The faders sit 0.2 mm higher (y 167.8),
  to keep their names 0.4 mm clear of the bottom padding at this scale.
- **Voice and Filter:** same arrangement, closer together. Knob centres are 22 mm apart at the
  closest (Res/Env amt, Keytrack/Drive), as in A3's rule.
- X-Mod and Chorus keep `underRot` 90. No control changed section. Ids, types and stops are A3's.

## What it needs from the rest of the project

- **The generic selector board changes** for both projects: LED positions follow the new
  leader. The even board becomes 40.05 x 32.5 mm (was 45.98 x 33.3), the odd one 37.25 x 34.9
  (was 42.98 x 35.75). The lever board is unchanged.
- **The hub** must take the same leader in `layouts/hub.json`. Checked in a copy only: the hub
  page reports no problems at 115 mm with leader 14/1.5 and its Tempo section 80 mm tall. Its
  two boards are 11.7 mm narrower together, so the hub could shrink too.
- **Rows, family-wide:** the knob row's bottom border moves from y 117 to 119 and the gap is
  2 mm. No hub control has to move. To match fully, the hub also takes 6 mm margins.
- **Badges:** neither is scaled. The script keeps its place against the left margin and
  SONAMBULISM against the right, at its true size.
- **Enclosure:** 6 mm side margins leave no room for face screws at the sides; they would go
  in the top band and the 10 mm bottom strip. Side walls must stay within about 7 mm.
- **Code and tests:** none changed.

## To decide

1. Whether the generic board may change (about 30 mm depends on it).
2. Whether the knob row may be 80 mm tall. Keeping 78 and a 4 mm gap gives 504 mm, and the
   lower line of names must then move up 0.3 mm.
3. The display off-centre between its encoders. Centring it costs 9.7 mm.
4. 6 mm side margins (each millimetre back costs 2 mm of width).
5. The selectors on alternating lines in Osc 1, Osc 2 and LFO, and the raised Mode in the Arp.

## To check on a mock-up

- The 15 degree LEDs 0.5 mm from the SR2612F's body: measure the real switch and the LED's
  height behind the 0.8 mm board.
- 0.8 mm of shield between lit pockets: does it survive cutting, and does light cross it.
- Mixer faders at 17 mm with 12 mm caps (5 mm between caps), and envelopes at 19.3.
- Velocity 18 mm from the Release fader, Sub pitch 25.8 mm from the Sub fader.
- HOLD and CHORD at 22 mm (2.4 mm between dress nuts); the Control buttons at 23.2.
- The left encoders 5.5 mm from the display bezel.
- Stop names 3 mm closer to the selector knob: are they hidden by the hand on the knob.
- Lettering 1.5 mm and caps 2.5 mm from the section borders, and borders 2 mm apart: looks.
- Wiring room: boards, tiles and bodies sit at the 1 mm `minGap` in many more places than A3.

## Margins

Everything that depends on the width or height of lettering has at least 0.3 mm to spare at
the tests' 1500 px viewport: the layout checks still pass with `letteringGapMin`,
`sectionPaddingText` and the inlay web each 0.3 mm stricter, apart from RELEASE, which then
sits at 1.8 mm exactly. They also pass at viewports of 1100, 1280, 1900 and 2400 px. At
900 px the Velocity bracket comes within 1.5 mm of its border.

One of the three full runs made during the work reported two failures in "Test note" (the
scope and the voice lights). The next run of the same file passed all 172; they are timing
checks, and other runs were sharing the machine.

## Candidates tried

| Candidate | Width | Outcome |
|---|---|---|
| CA with paddings 3 and 2, all else as final | 501.75 | Passed the layout checks. Superseded: the paddings are looks only. |
| CA as final | 496 | Kept. |
| Rows untouched (gap 4, knob row 78) | 503.75 | Fails breathing room by 0.07 mm on the lower names at this scale; fixable by moving the lower line up 0.3. Offered as decision 2. |
| `letteringGapMin` 2.5 with the final positions | 496 | Fails in four places (Sustain/Release, Mixer brackets, FREE against Shape's last pictogram). About 500 mm once re-spaced. |
| LFO with Target between Rate and Depth on the upper line | col 5 about 88 | Rejected: PITCH and MACRO come within the 1.5 mm web of the knobs' nut holes unless the knobs move out. The lower line can dodge them by height; the upper cannot. |
| Arp with Tempo, Mode, Gate level | col 5 about 89 | Rejected for the same reason (OFF and PLAY). Raising Mode 7.5 mm brings the line to 71 mm. |
| Arp as three rows (selector, knob, button) in two columns | col 5 about 85, by sums | Rejected: the knob's tile and the button's packing nut miss by about 2 mm in height. |
| Control panel with the encoders in a row under the display | about 106, by sums | Rejected: the buttons' lugs meet the encoder bodies unless the buttons are 24 mm apart, which is wider than now. |
| Control panel with the encoders two by two beside the display | about 114 to 118, by sums | Rejected: no real gain once the encoders have finger room, and the board's tail pushes into the Mixer's selector board. |
| A3's leader kept (board unchanged) | about 525 to 530, by sums | Not built: selectors stacked in the LFO no longer fit either. |
| Selectors side by side everywhere, as A3 | about 555, by sums | Not built. |

Not taken, each a rule beyond what could be argued: side margins of 5 (2 mm), bracket `over`
0.3 (about 1 mm), Mixer faders at 16 (3 mm). Moving Sub pitch to Osc 1 would save about 12 to
16 mm and Velocity to the top row about 2; both change what the sections mean, so neither was done.
