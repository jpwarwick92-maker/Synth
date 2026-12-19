# Compact experiment B: the re-flowed grid (now `layouts/synth.json`)

> **Since 2026-12-19 this is the design.** The file moved from `experiments/compact/cb-reflow.json`
> to `layouts/synth.json`, the page draws it, and the firmware has its controls (see the end
> of this note). Where these notes say `cb-reflow.json`, read `layouts/synth.json`.

An experiment of 2026-12-14. Strategy B changes the panel's structure to win
width: three rows of sections instead of two. The rules and the parts are layout A3's.

**Revised the same day (the variant Jonathan picked):** the lever switches stand level with
the knobs, so each knob row is 2.8 mm taller; five knobs moved onto the panel from encoder
pages; two new knobs joined, Vibrato in the LFO and Fold in Osc 1; and the centre column
was widened 11.31 mm so Voice and Osc 2 share four columns 30 mm apart. The panel is now
444.31 x 302.6. See "Revision" below. The candidates further down were measured on the
433 x 297 version.

## Result

| | Layout A3 | `cb-reflow.json` | Change |
|---|---|---|---|
| Width | 676 mm | **444.31 mm** | -231.69 mm (-34%) |
| Height | 230 mm | **302.6 mm** | +72.6 mm (+32%) |
| Area | 155 480 mm² | **134 448 mm²** | -14% |

```
y  24.0 | LFO (150)                  | Voice (132.31)          | Arp (134)           |   knob row, 80.8 tall
y 108.8 | Osc 1 (150)                | Osc 2 (132.31)          | Filter (134)        |   knob row, 80.8 tall
y 193.6 | Mixer 92.77 | Filter env 92.77 | Amp env 92.77      | Control panel (134) |   fader row, 99 tall
```

- Margins 10 mm and one 4 mm gap, across and down, as A3.
- The two knob rows share three columns. The fader row has three equal fader sections under
  the first two columns and the Control panel under the third. So the outer edges and both
  edges of the right-hand column (x 300.31 and 434.31) run through all three rows; the edges
  at x 160/164 belong to the knob rows only, and those at 102.77/106.77 and 199.54/203.54 to
  the fader row. (On the 433 mm version: 289 and 423; 99/103 and 192/196.)
- The oscillators, the filter, the faders and the display are in the two rows nearest the
  player. Cutoff is 158 mm from the front edge (157 on A3).

## Revision: levers level, seven more knobs, a wider centre column

**Levers.** On the 297 mm version the two lever switches stood 4.3 mm lower than the knobs
of their line (Voice Type at y 44.7 against 40.4; Osc Sync at 126.7 against 122.4). Now
they are level:

- Each knob row is 80.8 mm tall instead of 78, so the panel is 302.6 mm tall. Rows: 24,
  108.8 and 193.6.
- Top knob row: every control moves down 2.8, except Voice Type, which moves up 1.5 to
  y 43.2, level with the knobs.
- Second knob row: every control moves down 5.6, except Osc Sync, which goes to y 128.0,
  level with the knobs, and Cutoff (large), which moves 4.2 to stay centred (y 144.4).
- The fader row, the display and the REAR note move down 5.6.
- Tried on a copy first. Moving the knobs down to the levers fails, even by 1 mm, because the
  selector boards meet the upper tiles. Moving the levers up fails past 1.5 to 2 mm, because
  ENSEMBLE and ON come within 5 mm of the border. So the levers move up 1.5 and the rows
  grow 2.8.

**Five knobs moved from encoder pages**, each a knob of Rate's type and size:

| id | Name | Section | Where (x, y) |
|---|---|---|---|
| `lfo_fade` | Fade | LFO | 134.5, 43.2, above Sync |
| `sub_detune` | Sub tune | Osc 1 | 137.8, 128.0, above Sub pitch |
| `osc2_macro` | Macro | Osc 2 | 221, 128.0, between Engine and Detune (214.4 at first; see below) |
| `unison_detune` | Unison | Voice | 251, 43.2, between Drift and Type, over Velocity |
| `vel_cutoff` | Vel amt | Filter | 413.81, 128.0, above Type (402.5 before the centre column widened) |

Unison was on Engine page 1: in UNI mode it sets how far apart the stacked voices are
tuned. It came with the wider centre column (below).

**Vibrato, a new knob in the LFO.** `lfo_vibrato` "Vibrato", a knob of the same type, is a
second LFO depth that always goes to pitch, whatever Target is set to. The LFO's upper line
is respaced evenly between its two ends: Rate stays at x 35 (over Shape) and Fade at 134.5
(over Sync); Depth moves from 84.5 to 68.17 and Vibrato goes in at 101.33. All four are at
y 43.2, 33.17 mm apart.

**Fold, a new knob in Osc 1.** `osc1_fold` "Fold", a knob of the same type, is a wavefolder
on oscillator 1: the part of the wave that passes the ceiling is mirrored back inside,
adding overtones, strongest on Sine and Triangle. Osc 1's upper line is respaced the same
way: Engine stays at x 37.8 and Sub tune at 137.8; Macro moves from 87.8 to 71.13 and Fold
goes in at 104.47, all at y 128.0 (Engine's button at 127.3, as before), 33.33 mm apart.

That fills the last gap on the upper lines of the knob rows.

**The centre column on four shared columns, 30 mm apart.** Voice and Osc 2 share four
upright lines, so each control sits over the one below it:

| Column | x | Voice | Osc 2 |
|---|---|---|---|
| 1 | 191 | Glide, Mode | Engine, Wave |
| 2 | 221 | Drift, Spread | Macro |
| 3 | 251 | Unison, Velocity | Detune, Octave |
| 4 | 281 | Type (lever), Chorus | Sync (lever), X-Mod |

- **First, within the 121 mm width:** columns at 191, 221, 245.35 and 269.7, with Octave
  left at 238.1. The gaps were 30, 24.35 and 24.35. Fully even (26.23) fails: Mode's
  selector board lands on Spread's pot body. It still fails with Spread's `underRot` at 90,
  180 or 270, and with a first gap of 29. 30 is the smallest first gap that passes.
- **Then widened (Jonathan's choice):** Voice and Osc 2 grow from 121 to 132.31 (x 164 to
  296.31), so all four gaps are 30. Octave moves from 238.1 to 251, under Detune again;
  Wave to Octave is 60. Unison fills the upper line's gap at 251.
- **Knock-on:** the panel is 444.31 wide. Arp, Filter and the Control panel move from x 289
  to 300.31, and their controls, the display and SONAMBULISM move +11.31. The three fader
  sections become 92.77 wide, at x 10, 106.77 and 203.54 with 4 mm gaps, so the third ends
  under Osc 2 at 296.31; their faders keep the 21 mm pitch, centred in each section.
- **Before either step:** Glide and Mode were at 191, Engine and Wave at 190.7, Drift and
  Spread at 223.5, Macro at 214.4, Velocity at 246.5, Detune and Octave at 238.1, Type and
  Chorus at 269.5, Sync and X-Mod at 269.9.

**Firmware.** The firmware still treats the five moved knobs (Fade, Sub tune, Osc 2 Macro,
Unison, Vel amt) as soft parameters on encoder pages, and has no Vibrato or Fold parameter
at all yet. The full run's check "every layout control exists in the firmware and the
reverse" therefore fails for all seven until the firmware moves the five to the panel and
gains Vibrato and Fold. The firmware was not changed for this
experiment.

## Revision of 2026-12-19: Osc in Sync's place

The LFO's third selector, at 134.5, 83.7, is now **Osc** (`lfo_osc`, stops 1, BOTH, 2):
which oscillators the LFO moves when Target is PITCH or MACRO. Sync (`lfo_sync`) leaves
the panel for the Mod button's second page. Jonathan chose the swap: the oscillator choice
changes the sound more and can be played, while Sync is mostly set once per patch. Vibrato
stays on both oscillators whatever Osc says, so Depth on 2 and Vibrato together give two
different pitch movements from one LFO.

Same part, hole and selector board as before; the stop names are shorter (1 and 2 for FREE
and VOICE), so Target's MACRO has a little more room on its right. With Target on CUTOFF
or AMP the selector has nothing to do, and its stop lights should go out.

The firmware has LFO Osc (controller 3) as a soft value on Mod page 2, since A3 is still
the build. So the full run's firmware check now also lists `lfo_osc` as unknown to the
firmware's panel and `lfo_sync` as missing from the layout, until the firmware takes up
layout B. Quick check and underside: clear.

## What moved

- **Three rows.** A3's knob row (640 mm of sections) is split in two. The fader row keeps
  its three fader sections and the Control panel. The Arp left the fader row.
- **Sub pitch** moved from the Mixer to Osc 1 (it is the pitch of a sub-oscillator that
  follows oscillator 1). **Velocity** moved from the Amp envelope to Voice. Each fader
  section is then four faders and nothing else, 89 mm wide (92.77 since the centre column
  widened). This is worth 59 mm: with both
  left where they were, the fader row would set the width at about 492 mm.
- **Arp** is drawn for a knob row: Mode and Octaves on the lower line, and Tempo, Gate, Hold
  and Chord on the upper line above them, 31.5 mm apart.
- **Voice** has four things on its lower line: Mode, Spread, Velocity, Chorus.
- **Control panel** is A3's, unchanged (134 mm, the display between the encoder pairs).
- **Badge band** is 24 mm deep instead of 39. The Dreamweaver script is scaled to 53%
  (95.3 x 16 mm; the hub's Dreamcaster script is 92 x 17.3). SONAMBULISM keeps its true size,
  60.79 x 6.81, on the script's baseline at the right.
- A3's 56 controls keep their ids, types, names and stops (seven knobs were added later, see
  above). Nothing in `underside` changed, and
  `sizes.selectorLeader`, `selectorStep` and `ledIn` are A3's, so **the generic selector
  board is untouched**.

## Rules and sizes changed

| What | A3 | Here | Why it is defensible |
|---|---|---|---|
| `sizes.bracket.width` | 19 | 18.2 | The widest fader name, Release, measures 16.56 mm; with the 0.8 overhang each side that is 18.16. So 18.2 is the narrowest bracket that is still one width over every fader name. Names wider than 16.6 (Keytrack, Sub pitch, Velocity, Octaves) already had brackets of their own width. Worth 7.5 mm of panel width. |
| Fader pitch (not a rule) | 25, 23 and 21.75 | 21 everywhere | 21 = bracket 18.2 + `letteringGapMin` 2.5 + 0.3 spare. `faderSpacingMin` (17) is untouched. The 12 mm caps stand 9 mm apart (9.75 at A3's Mixer). Behind the steel the 12 mm tiles are 9 mm apart and the 9.4 mm fader bodies 11.6. |
| Lines inside a knob row (not a rule) | knobs 16.7 and 57.2 below the section's top | 16.4 and 56.9 | Everything in a knob row sits 0.3 mm higher, so the lower names clear the 5 mm bottom padding by 0.3 instead of 0.0. (A3 itself passes that check at the tests' 1500 px viewport only; at 1000, 1920 and 2560 px wide it reports its lower names "within 5 mm". This file is clear at 1000, 1280, 1500, 1920 and 2560 px.) |
| `rules.grid` (text) | two rows on five columns | three rows, as above | The description of the new grid. |

Nothing else: `knobSpacingMin` 22, `faderSpacingMin` 17, `letteringGapMin` 2.5, the section
paddings 5 / 3 / 5, `engraveMinLine` 0.25 and `underside.minGap` 1 are A3's and are all met.
The tightest spacings:

- Knobs: 27.5 mm in the Filter (Res to Env amt, Keytrack to Drive); 30 in the centre column
  (the rule is 22; A3's closest pair of knobs is 28). The centre column's knobs were 23 apart
  at first, then 24.35, before it widened.
- Selectors: 49.5 and 50 in the LFO as on A3, 50 in Osc 1. Osc 2's Wave to Octave is now 60
  (47.4 at first, 47.1 for a while; A3 47.2).
- A selector and the pot beside it: 30 mm (Voice's Mode to Spread, the limit found above;
  Osc 2's Octave to X-Mod). 31.8 on A3.
- Encoders: 24 mm, and 1.25 mm between the display board and an encoder's body, as on A3.

With no size changed at all (bracket 19, faders at 21.75) the same grid is 440.5 x 297 mm.
That version passed the quick check too.

## Accommodations, and what Jonathan must decide

1. **The grid check** (`tests/page/run.mjs` line 223, and `quick.mjs`) asks for exactly two
   rows with identical upright edges. It fails here by design. It should become: every row
   starts and ends on the same two edges; rows of the same height have identical edges; and
   every pair of rows shares at least one inside gap (here x 296.31 to 300.31). The check on the
   gap between rows reads only the first two rows in `run.mjs`; it should read all of them,
   as `quick.mjs` already does.
2. **The page tests' window is too short for a taller panel.** The page draws the panel as
   wide as the window, so at the tests' 1500 x 900 px a 433 x 297 panel is about 1000 px
   tall and the fader row and Control panel are below the fold. The tests point at screen
   positions, so every check that drags a fader, turns an encoder or presses a Control panel
   button misses. That is 36 of the
   37 failures of the full run. Run with the two viewports 1400 px tall and nothing else
   changed (a copy of `run.mjs` outside the repo), this file gives 172 page checks, 1
   failed (the grid check), and the A3 baseline still gives 172 page checks, 0 failed.
   The same thing would meet a person using the page on a laptop: the page should fit the
   panel to the window's height as well as its width (`web/style.css`, `#panel`), and the
   tests' two viewports (lines 171 and 936) should be tall enough for the panel.
   Neither was changed here.
3. **The hub's height and rows.** The hub must match: 115 x 302.6 instead of 115 x 230, with
   rows at y 24-104.8, 108.8-189.6 and 193.6-292.6. Its Clock section fits the fader row as it is
   (the display at y 203.6 beside the synth's, the selectors on the synth's button line,
   y 265.6). Its Tempo section fits one knob row. The other knob row is spare: the hub's two
   stacked badges could take it, or Tempo could become one section 165.6 mm tall. Either way
   the hub's face, shield, steel and enclosure grow 72.6 mm, and `FaceHeight` in its Fusion
   model changes. This is the largest cost of strategy B.
4. **The generic selector board**: no change.
5. **The badges**: the script at 53%, a new cut of the mirror acrylic piece at about the
   hub's size. The band could go back to 39 mm with the script at full size for 15 mm more
   height (444.31 x 317.6).
6. **Code and tests**: none changed. `web/`, `tests/` and `layouts/` are as they were.
7. **Enclosure**: 231.7 mm narrower and 72.6 mm deeper. The rear panel is 444.31 mm wide for
   the same sockets. The face is a little larger than an A3 sheet (420 x 297) and well inside
   the Trotec's 726 x 432 bed. The enclosure and the synth mock STEP files are drawn for the
   676 mm face: they need the new width (and height) when this layout is adopted.
8. **Where Sub pitch and Velocity live.** Putting Velocity back with the Amp envelope costs
   21 mm of width; putting Sub pitch back in the Mixer costs 38 mm.
9. **Row order.** LFO, Voice and Arp are the far row. Hold and Chord are then 260 mm from
   the front edge (37 and 81 mm on A3). Swapping the two knob rows brings the Arp nearer but
   puts Cutoff about 243 mm away instead of 158.
10. **Firmware**: the five knobs moved from encoder pages are still soft parameters in the
   firmware (Unison among them), and Vibrato and Fold are new features it doesn't have yet,
   so the firmware check fails for all seven until the firmware catches up (see "Revision").

## Checks

For the revised file (444.31 x 302.6, levers level, seven more knobs, centre column widened):

- Quick check (`variant.sh ... --quick`): all clear except the grid check, and 0 underside
  clashes. The same at windows 1000, 1280, 1920 and 2560 px wide (the A3 baseline itself
  reports "-2" too close to DRAW at 1000 px).
- Full run as the harness stands (1500 x 900 px): **172 page checks, 40 failed**: 35 are the
  checks the short window cannot reach (accommodation 2), and the other 5 are those below.
- Full run with the test viewports 1400 px tall: **172 page checks, 5 failed**, all expected:
  - the grid check (accommodation 1);
  - "every layout control exists in the firmware and the reverse": the seven new knobs are
    unknown to the firmware (accommodation 10);
  - "after Manual every label light is plain": the firmware doesn't drive those seven knobs'
    lights, and the test counts 43 labelled controls (now 50);
  - "17 knobs" (now 24) and "state is stored for the next visit" (the test expects 44 stored
    controls, now 51). Both counts are hard-coded in `run.mjs` and move with the firmware.

For the 297 mm version, before the revision:

- Quick check (`variant.sh ... --quick`): all clear except the grid check. Spacing, lettering
  overlaps, breathing room, engraved lines and the underside are clean, and stay clean at
  viewports 1000, 1280, 1500, 1920 and 2560 px wide. With every room rule made 0.2 mm
  stricter it is still clear. At 0.3 mm stricter the only reports are the fader brackets
  (2.8 mm apart by construction) and LFO Shape's left pictogram (3.21 mm from its section's
  side, as on A3); neither depends on how wide the browser sets the lettering.
- Full run as the harness stands (`variant.sh`, 1500 x 900 px): **172 page checks, 37 failed.**
  - 1 is the grid check: "every upright edge of a section in one row lines up with one in the
    other". Deliberate; see accommodation 1.
  - 36 are checks that work a control in the fader row or the Control panel, which the
    tests' window does not reach (accommodation 2): turning an encoder, dragging a fader,
    the FX 1, Engine and Patch buttons, and everything that follows from them (the pages,
    patch storing, pick-up lights, Dance, MIDI thru and clock, the input level, Test note,
    reload, two-finger touch). None is a fault of the layout.
- Full run with the test viewports 1400 px tall: **172 page checks, 1 failed** (the grid
  check). Baseline under the same change: 172 page checks, 0 failed.
- No page errors, and "every layout control exists in the firmware and the reverse" passed.

## Risks to check on a physical mock-up

- **Fader pitch 21 mm**: caps 9 mm apart. Try moving one fader without nudging its
  neighbour, and two neighbours at once with two fingers.
- **Reach and sight over 302.6 mm**: the far row's knobs are 219 to 260 mm from the front
  edge. Check that a hand on the oscillator row does not hide the lit names above it, at
  the enclosure's real tilt.
- **Hold and Chord in the far corner**: foot switches take a firm press, at arm's length.
- **Sub pitch away from the Sub fader, Velocity away from the Amp envelope**: check that
  they are found without thinking.
- **Voice's lower line**: three knobs 30 mm apart, the last under the Type lever.
- **Names close to the next row's title**: a lower name ends 5.3 mm above its section's
  border and the next section's title sits 4 mm below that. With every name lit this could
  look crowded.
- **The script at 53%**: whether its thin strokes still cut cleanly from mirror acrylic.
- **Wiring behind three rows**: the Engine buttons' lugs reach 4.4 mm above the Osc
  sections, level with the bottom border of the row above. The page finds them clear of
  every tile and board by `minGap`, but the looms of two rows meet in that strip.
- **X-Mod's and Chorus's pins** (turned to point right, as on A3) end 1.4 and 1.0 mm outside
  their sections, in the 4 mm gap. The page finds nothing within `minGap` of them.

## Candidates tried

| Candidate | Size | Area (mm²) | Verdict |
|---|---|---|---|
| A3 baseline | 676 x 230 | 155 480 | The reference. |
| Three rows, Sub pitch and Velocity left in place | about 492 x 297 | 146 100 | Not built; worked out from the section widths (fader row 127 + 89 + 110 + 134). Rejected: 59 mm wider for two controls staying put. |
| Three rows, no size changed | 440.5 x 297 | 130 829 | Quick check clear. Superseded: the 18.2 bracket is a small change for 7.5 mm. |
| **Three rows (`cb-reflow.json`)** | **433 x 297** | **128 601** | **Kept.** |
| Three rows, encoders in a square (`cb-reflow-enc.json`) | 425 x 297 | 126 225 | Quick check clear. The display sits on the left of the Control panel with the four encoders in a 24 mm square on its right; the section is 126 mm instead of 134, and Filter and Arp narrow with it. Not kept as the main variant: it saves 8 mm, each encoder gets two neighbours 4 mm from its cap instead of one, the Control panel stops matching A3's, and Filter, Osc 2 and LFO are all left with no spare width. A fair option if 8 mm matters. |
| Three rows, Filter and Amp envelope merged, knob rows on separate columns | about 415 x 297 | 123 300 | Not built. Rejected: it gives up the shared columns and the two envelope frames, and the page has no way to title two groups inside one section. |
| Three rows with a shorter selector leader (run 2 instead of 3.5) | about 427 x 297 | 126 800 | Not built. Rejected for this grid: the fader names, not the selectors, set the width, so it buys 6 mm and changes the generic board for both projects. |
| Control panel moved up into the badge band as a fourth, short row | about 410 x 343 | 140 600 | Not built; worked out from the section widths, with the Arp taking the Control panel's place in the fader row. Rejected: 23 mm narrower for 46 mm more depth and 9% more area, with the display at the far edge. |
| Four rows (`cb-reflow-4rows.json`) | 351 x 400 | 140 400 | Quick check clear. LFO and Control panel; Osc 1, Osc 2, Voice; Filter, Arp; Mixer with Sub pitch, Filter envelope, Amp envelope. Rejected: 82 mm narrower than the kept variant but 103 mm deeper, 9% larger in area, deeper than it is wide, no shared columns, and the hub would have to be 400 mm tall. About 333 mm is possible only with Osc 1 and Osc 2 in different rows. |

Why about 433 mm was the floor for three rows (before the centre column widened) with these parts and rules: the fader row is
three sections of four faders (21 mm pitch, set by the lettering) and the Control panel
(134 mm, set by the 77.2 mm display board with an encoder each side), 413 mm in all. The knob
rows need 150 (LFO: three selectors) + 121 (Osc 2) + the shared right-hand column, 413 mm
too. Both limits meet at the same width, so nothing is left to trade between the rows.

## The firmware brought up to layout B (2026-12-19)

- Panel controls 44 → 51 (64 controls with the encoders and buttons). LFO Osc took LFO
  Sync's control number (40); LFO Sync went to the Mod page, encoder 1.
- Fade, Vel>Cutoff, osc 2's Macro, Unison and Sub tune became knob values (0..4095) instead
  of encoder steps. Unison and Sub tune still read in cents (`Params::amount`); the middle
  half-cent of Sub tune is in tune.
- New parameters: Vibrato (controller 9; the LFO to both oscillators' pitch, up to two
  semitones either way, after Fade) and Fold (controller 80; a wavefolder on oscillator 1,
  gain 1 to 5).
- Patches are version 4 and state version 7; older ones load with the five values put where
  they were on the knobs, and an old LFO Sync selector position is not taken for LFO Osc.
- The Mod mode has one page now; Engine page 1 has bend range and filter slope on encoders
  1 and 2, page 2 leaves encoder 3 empty.
- Not done: dimming LFO Osc's stop LEDs while Target is CUTOFF or AMP. The firmware has no
  stop LEDs yet (the selector boards' LEDs are still hardware only).
