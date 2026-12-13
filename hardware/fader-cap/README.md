# Fader cap: knurled saddle, machined aluminium

A custom cap for the synth's faders, so they match the silver Love My Switches knobs. It fits the **Alps RS45111A6A08** (45 mm, 10 k linear). That lever ends in a flat blade 4.0 mm wide and 1.2 mm thick, and its top is 15 mm above the fader's mounting face. No metal cap for this blade is sold anywhere (searched 2026-12-12), so this one is made to order.

`fader_cap.py` builds the model, and `render_preview.py` draws a quick preview. Both run in the CAD venv on E: (Python 3.11 from KiCad, with build123d):

```powershell
E:\Jon\tools\cad-venv\Scripts\python.exe fader_cap.py
```

```powershell
E:\Jon\tools\cad-venv\Scripts\python.exe render_preview.py
```

The outputs go to `out/`, which git ignores like the other hardware outputs:
- `fader-cap.step` is the file to upload for a quote.
- `fader-cap.stl` and `fader-cap-preview.png` are for looking at.
- `fader-cap-views.svg` has the four line views.

## The part

| | |
|---|---|
| Size | 12 wide (across the row) × 20 long (along the travel) × 11 tall at the ends, mm |
| Top | Saddle: concave across the travel, 1.5 mm deep in the middle (34 mm radius), with a 0.6 × 0.3 mm position line across the low point |
| Grip | Straight knurl: 90° V-grooves on 1.0 mm pitch, 0.4 mm deep, in a band 3.5–8.0 mm up on all four sides (16 grooves per long side, 8 per end) |
| Edges | 1.5 mm radius on the vertical corners, 0.6 mm round-over on top, 0.3 mm chamfer at the bottom |
| Blade socket | Slot 1.4 × 4.8 mm with full round ends, 5.0 mm deep from the underside, long axis along the travel |
| Set screw | M2 × 0.4 tapped hole (1.6 mm tap drill) in one long side, 2.0 mm up, into the slot |
| Mass | About 6.2 g in 6061 |

**Why these numbers:**
- **Slot:** the slot is 0.2 mm wider than the blade and its round ends clear the blade's square corners. A 1.4 mm cutter can make it at 5 mm deep, inside JLCCNC's rule that the cutter diameter be at least the depth ÷ 5.
- **Socket depth:** the blade stands 6.5 mm above the panel face, so a 5.0 mm socket leaves the cap 1.5 mm clear of the face. If the faders end up mounted higher or lower, change `SLOT_DEPTH`.
- **Height:** the cap's top ends up about 21 mm above the fader's mounting face. Alps' limit is 30 mm.
- **Set screw:** the screw presses on the blade's broad face, so the cap stays centred to within 0.1 mm.

## Notes for the quote (paste into the order remarks)

- **Material:** aluminium 6061-T6.
- **Finish:** bead-blast, then clear anodise (to match the silver knurled knobs). A plain bead-blast or brushed finish is also acceptable if anodise is costly.
- **Quantity:** 16, which is 12 plus spares.
- **Tolerances:** general ±0.1 mm. Slot width 1.4 +0.05/−0 mm, slot depth 5.0 ±0.1 mm.
- **Thread:** M2 × 0.4 tapped through the side wall into the slot (the STEP shows the 1.6 mm tap drill).
- **Knurl grooves:** a 90° V-cutter or engraving tool, 0.4 mm deep, on all four sides. If the four extra setups cost too much, quote the grooves on the two 12 mm ends only, as an option.
- **Position line:** 0.6 wide × 0.3 deep across the saddle. It can be left off or engraved, and is to be paint-filled later.

## Hardware to buy separately

- **Set screws:** 16 × M2 × 2 or M2 × 3 set screws, stainless, cup or nylon point. A nylon point keeps steel off the aluminium and won't mark the blade.

## Open points

- **Test the fit on a real fader first.** The 15 mm lever height is measured from the mounting face on Alps' drawing.
- **Cheaper alternative:** a round Ø4.3 mm hole instead of the slot is simpler to machine. The blade would then sit up to 1.55 mm off-centre unless the hole is offset toward the screw side.
- **Diamond knurl** would need crossed diagonal grooves. It is possible but adds machining time; the straight knurl is the quote baseline.
