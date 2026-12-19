# Compact experiment C: re-stacked sections

`cc-restack.json`, 2026-12-14. An experiment, not the design.

**544 x 230 mm, against A3's 676 x 230: 132 mm narrower.** Same parts, same panel stack,
same two rows (knob row y 39-117, fader row y 121-220), same generic selector board, same
controls, ids and stops. One rule changed: `sectionPaddingEnds` 5 to 4. No code or test
changes. No `underRot` anywhere.

## The idea

On A3 all nine selectors of the knob row stand side by side on its lower line, each about
47 mm wide behind the steel, while the upper line is half empty. And the Mixer and the Amp
envelope each carry a passenger (Sub pitch, Velocity) that makes a fader column wider than
its four faders need.

So:

- **Selectors stacked in pairs.** Octave over Wave in each oscillator, Sync over Target in
  the LFO, Mode over Octaves in the Arp. A stack is one board wide (47 mm) and holds two.
- **Sub pitch moved up into Osc 1**, on the lower line beside Wave, with Macro and Engine
  over it. **Velocity moved into Voice**, under Spread. The three fader sections now hold
  four faders and nothing else.
- **Singles in two-high columns** beside the stacks: Sync over X-Mod, Engine over Detune,
  Type over Chorus, Spread over Velocity, Drive over Keytrack.
- **A lone selector takes two knobs** over it (Glide and Drift over Mode, Res and Env amt
  over Type) or under it (Rate and Depth under Shape).
- **Control panel:** the left pair of encoders moved in to the display module's short end.

| Column | Knob row | Fader row | Width (A3) | What sets it |
|---|---|---|---|---|
| 1 | Osc 1 | Filter envelope | 97.5 (102) | Sub pitch's and Wave's boards side by side, 47 mm apart |
| 2 | Osc 2 | Amp envelope | 96.5 (124) | two 22 mm columns, then 32.6 to the Wave stack |
| 3 | Voice | Mixer | 92.5 (130) | four 22 mm columns; the Mixer alone would need 90.6 |
| 4 | Filter | Control panel | 123.5 (134) | the display module (77.2) between two pairs of encoders |
| 5 | LFO | Arp | 98 (150) | Arp: stack, knobs, buttons |

Margins 10 and gaps 4 as on A3. Fader pitch is 24.0, 23.6 and 22.3 mm (A3: 25, 23, 21.75).

Lines in the knob row: lower line y 96.7 for knobs and selectors alike (names on one
baseline); upper knobs 56.6 and buttons 53.9 (names on one baseline, y 71.8); upper
selectors 61.65 and lever switches 57.65 (names 5 mm lower, y 76.9 and 77.5).

## What changed in rules and sizes

| | A3 | here | why it holds |
|---|---|---|---|
| `rules.sectionPaddingEnds` | 5 | 4 | See below |

Nothing else. `knobSpacingMin` 22, `faderSpacingMin` 17, `letteringGapMin` 2.5, the side
paddings 5 and 3, `minGap` 1, the leader (15 / 3.5), `selectorStep`, `ledIn`, the bracket
(19) and every body size are A3's.

**Why 4.** Two stacked selectors need, in the 78 mm knob row: 18.2 from the upper one's
centre up to the top of its top stop name (odd count), 34.35 between centres so the two
lighting boards keep `minGap`, and 15.7 to 15.9 down to the foot of the lower name's box.
That is 68.2 to 68.7 mm. Padding 5 leaves 68; padding 4 leaves 70. The 132 mm rests on
this 1 mm.

What it costs: the foot of a name's box is 4.4 mm from the bottom border and the top stop
name 4.4 mm from the top border, where A3 has 5.1 and more. The box includes room for descenders
that capitals do not use, so the ink of the names ends 5.1 mm from the border. The
lettering gap to the section title (2.5) still holds everywhere.

Ergonomically nothing is tighter than on A3: every knob, selector, encoder and lever
switch is still at least 22 mm from its neighbour (the tightest pairs are 22.0 and 22.1),
and the faders are further apart than the Mixer's on A3.

## Accommodations and decisions for Jonathan

- **Grid check:** passes unchanged. Two rows, five shared columns, one gap, equal margins.
- **Clock hub:** unaffected. Height, both rows, and the generic board are as they were.
  If the hub should share `sectionPaddingEnds` 4 as a family rule, that is a choice; its
  layout does not need it.
- **Generic selector board:** unchanged (leader 15 / 3.5, step 30, ledIn 1.5).
- **Badges:** the Dreamweaver script is unscaled at the left. SONAMBULISM is at its true
  size, moved to x 474.21 (9 mm from the right edge, as on A3).
- **Code and tests:** none changed.
- **Sub pitch is in Osc 1, and Velocity in Voice.** Both moved out of the section whose
  fader they belong with. The firmware does not care (ids unchanged), but the panel now
  says "the sub follows Osc 1" and "velocity is a voice setting". If either reads wrong,
  moving it back costs about 47 mm (Sub pitch in the Mixer) or about 19 mm (Velocity in
  the Amp envelope).
- **The display is 4.85 mm left of the middle of the Control panel.** The module's board
  reaches 33.75 mm left and 43.45 mm right of the display's centre, so the left encoders
  can stand 9.7 mm nearer than the right ones (5.6 mm from the bezel, against 15.3). A
  centred display with matching encoders costs 9.7 mm of panel (about 554).
- **Osc 1 and Osc 2 have their stack on the right**, the other controls on the left. A pot
  just right of a six-stop Wave would put its anti-rotation tab (at 9 o'clock) into the
  lit pocket of the 75 degree stop; on the left the tab points away and the pot can stand
  32.6 mm from Wave instead of 34.5.
- **Enclosure:** 132 mm shorter. The pins of the upper pots and the lugs of the two Engine
  buttons reach up to y 33.8 behind the badge band, 1.1 mm higher than on A3.
- **Wiring is not checked by the page.** A stack puts two selector boards about 1.4 mm apart
  (tip to top), and each switch still needs its resistor-ladder board on its pins.

## Results

- `sh tests/page/variant.sh experiments/compact/cc-restack.json --quick`: all clear.
- Full run, three times: 172 page checks with 1, 0 and 0 failed. The one failure, in the
  first run only, was "a tone at the input opens it: the chord sounds (610 -> 0)", a
  timed audio check of the vocoder that reads the scope 600 ms after starting a tone. It
  has nothing to do with the layout and did not recur.
- Looked at `face.png` and `underside.png`: no clash, nothing drawn red.
- The same layout checks at other window widths: clear at 1280, 1366, 1500, 1700, 1920
  and 2560 px. At 1024 px five fail by a fraction of a mm (three stop names within 3 mm
  of a section's side, VOICE within 2.5 mm of ENSEMBLE, one pocket web). The A3 baseline
  itself fails at 1024 and at 1920.
- With every rule made 0.15 mm stricter the only complaints are the encoder bodies beside
  the display module (fixed geometry, 0.1 to 0.15 mm over `minGap`). At 0.3 mm stricter,
  the ones that depend on lettering are both vertical: the VOICE title over ENSEMBLE, and
  the stop name VOICE over Shape's first pictogram (2.66 mm). The lever boards over X-Mod
  and Chorus clear those pots' pins by about 1.2 mm.

## To check on a mock-up

1. **Reading a stack.** OCTAVE sits 3.4 mm above Wave's top pictograms. Is it clear which
   selector a name belongs to, with the bracket over each name and the stops lit?
2. **Turning the lower selector of a stack** with the upper knob 35 mm above it, and the
   upper one with the lower stops' lettering under the hand.
3. **The lever switches**, now 22 mm from a knob or a button on both sides and directly
   over a knob (39 mm).
4. **The 4 mm padding** by eye, top and bottom of the knob row.
5. **The off-centre display** and the left encoders 5.6 mm from the bezel.
6. **Behind the steel:** two selector boards in a stack 1.4 mm apart with their wiring and
   the ladder boards; the lever boards 1.2 mm over the pot pins below; Sub pitch's and
   Wave's boards 1.2 mm apart.
7. **The Arp's Mode** stands 7 mm higher than Tempo and Hold beside it (so the pot clears
   the PLAY stop). Does it read as meant?
8. **The two name baselines** on the upper line of the knob row (knobs and buttons at
   71.8, selectors and switches at about 77).

## Candidates tried

- **C1, the stack with `sectionPaddingEnds` 4.5** (541 mm, first try). Fits on paper with
  0.25 mm to spare three times over, but the browser's lettering boxes sit 0.2 to 0.3 mm
  lower at this panel's scale than at A3's, and it failed. Rejected for 4.
- **Stack on the left of each oscillator**, pots to the right of Wave. Failed the inlay
  web (the pot's tab against Wave's outer pocket); needs 34.5 instead of 32.6. Mirrored.
- **Voice with the lever switch in the end column**, to keep it from under the title:
  94 to 94.4 mm, because the dress nut needs 14.9 mm to the side where a knob needs 12.7.
  Kept it in the third column (92.5), 2.7 mm under the title.
- **LFO with Target beside the stack on the lower line**: 98.4 to 102.9. The single on the
  upper line with the knobs under it is 97.8.
- **Arp with everything on two lines**: 101.7, because PLAY reaches 27.8 mm out at knob
  height. Mode raised 7 mm: 98.
- **Osc 1 with Sub pitch on the upper line** and Macro and Engine under it: 96 (1.5 less),
  but Engine then sits on the lower line in Osc 1 and the upper in Osc 2. Not taken.
- **Sub pitch stacked with Mode in Voice**: Voice grows by 21 mm to save 7 in column 1.
- **Four encoders in a row under the display, buttons under those.** Short by 3 mm of
  height, and the buttons' lugs meet the encoder bodies. Buttons under the display need
  their centres 42.5 mm below its centre, which leaves 10 mm above it.
- **Four encoders in a square beside the display**: 119.4 (4 mm less), lopsided, caps
  2 mm apart. Not taken.
- **A Control panel the full height of both rows**: 102 wide, but it leaves five knob
  sections over four fader sections and comes to about 590.
- **Staggered (zig-zag) selectors**: need the same height as a stack and more width.
- **A taller knob row from a shorter badge band**, for three lines of knobs. Worked out,
  not drawn: about 12 mm, because the fader sections (90.6) and the Control panel (123)
  set the columns anyway. It would change both rows for the hub and leave no room for the
  hub's stacked badges. Rejected.

## Where the next millimetres are

The two rows are balanced (their sections need 487 and 490 mm; the columns sum to 508),
so rearranging alone has perhaps 2 to 3 mm left (541.5 with every column at its floor).
After that it is numbers: the 47 mm selector board, the 22 mm knob pitch, the 77.2 mm
display module with 13.6 mm encoder bodies either side, and the 10 mm margins and 4 mm
gaps (36 mm of the 544).
