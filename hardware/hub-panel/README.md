# Clock hub panel: layer files and the Fusion model

The clock hub's panel stack, cut from layout H3 (`layouts/hub.json`, 115 × 230 mm) exactly as the mockup page (`web/hub.html`) draws and checks it, plus a script that builds the stack and its controls into the hub's Fusion design.

## Make the files

Run these from the repo, in order:

```powershell
node hardware/hub-panel/export_layers.mjs
```

```powershell
E:\Jon\tools\cad-venv\Scripts\python.exe hardware/hub-panel/build_layers.py
```

```powershell
E:\Jon\tools\cad-venv\Scripts\python.exe hardware/hub-panel/build_parts.py
```

- `export_layers.mjs` opens the mockup page headless (with the page tests' Playwright) and reads the geometry out of it: every engraved line, every letter where the browser set it, and the underside shapes the page checks. It writes `out/hub-panel.json`, and warns if the page reports layout problems.
- `build_layers.py` turns the lettering into outlines with the Orbitron font and writes one drawing per layer to `out/layers/`, as SVG and DXF in true millimetres. It also writes `out/hub-fusion.json` for the Fusion script.
- `build_parts.py` models the parts that have no maker's 3D file, unpacks the two that do from `hardware/hub-main/LIB_*.zip`, and writes them all to `out/parts/`.

Everything in `out/` is generated, so git ignores it, like the other hardware outputs. The makers' models are licensed by SamacSys and are not to be redistributed as PCB library parts, which is one more reason they stay out of git.

## The layers

| File | Layer | Thickness | Cut-outs |
|---|---|---|---|
| `face` | TroLase Reverse, engraved and painted from the back | 1.6 | Button holes 12.5; bushing holes for the encoder (7.5) and selectors (9.5). Engraving: lettering, borders, brackets, leaders, and the display window and Beat lens engraved clear |
| `gel` | Smoke gel | 0.1 | As the face |
| `shield` | Black acrylic | 3.0 | Nut holes and lug notches as the page checks them, a pocket per lit legend, and the display opening |
| `inlays` | White diffuser inlays (dense opal cast acrylic) | 3.0 | One plain piece per pocket |
| `pet` | Clear polyester film | 0.2 | The shield's holes and the display opening only. Left whole over the light windows, so it is the inlays' floor |
| `steel` | Sub-panel | 1.2 | Bushing holes, lug cut-outs, the display opening, and a round light window over every LED: Ø6 under a label or a selector's name, Ø4 under a stop name |
| `boards` | Behind the steel (reference) | | The LED tiles' outlines, and each selector board's outline with its bushing and pin holes (`CUT`), and every board LED (`REF`), in panel position, for drawing the selector boards in KiCad |

Since 2026-12-13 the LED tiles and the selector boards sit behind the steel:
- **Tiles:** each tile's flat front is taped to the back of the steel with a clear double-sided polyester patch, which also insulates it. Its LED shines through the window. A laser-cut template that locates on the control holes puts each tile in place.
- **Selector boards:** a 0.8 mm lighting board is clamped between the back of the steel and the selector's mounting face. The selector's bushing hole and anti-rotation pin register it.
- **Two generic boards:** the selectors' stops are centred on 12 o'clock, so an odd number of stops lands 15° away from an even number. An odd board has 5 LEDs (1, 3 or 5 stops) and an even board 6 (2, 4 or 6 stops), plus one under the selector's name. Each one covers any selector in either project, and only the LEDs under the stops in use get a window and are lit.
- **The resistor ladder:** goes on a separate small board on the switch's pins.
- **The panel's width:** the two boards side by side are why the hub is 115 mm wide.

Colours in the SVGs: red is cut, black is engrave, and dashed grey is reference only (badge outlines, board LEDs). The DXFs carry the same split as layers `CUT`, `ENGRAVE` and `REF`. A layout on the old stack (as layout A3, the synth, was until 2026-12-13) builds the old way, with the tiles on the PET in a recess engraved from the back (blue, layer `RECESS`).

**Assumed, to check on the mock-up:**
- The bushing holes: 7.5 for the M7 encoder and 9.5 for the M9 selector.
- The display opening: the bezel's outline, 52.2 × 39.9.
- The shield and PET hole for each button is the page's 18 mm, not the 12.5 mm that the 2026-12-13 decision gives for every layer.

**Not drawn yet:** the six M3 face screws and their inserts, and how the display is held behind the steel.

## The parts

Every part model shares one frame:
- +Y is the shaft axis, out toward the player.
- +X is right and +Z is down the panel, seen from the front.
- Y = 0 is the face that seats on the panel.

`out/parts/parts.json` records each part's seat.

| Part | Source | Seats |
|---|---|---|
| Foot switch (Love My Switches standard soft touch) | Built from the maker's drawing. Bushing 15.2 as measured; the plunger diameter is read off the drawing. Its two solder lugs stand side by side past the body's end | Body top `ButtonPack` (2.75) behind the steel |
| Dress nut | Built from the maker's drawing: Ø19.6, 4.5 tall, a 2.25 rim and a cone, Ø12.4 bore, Ø17 counterbore underneath | On the face |
| Selector knob, Love My Switches Mid-Fi | Built: Ø15, 13 tall, knurled, 12.5 deep bore | Its bore bottoms on the selector's shaft |
| Tempo knob, Love My Switches Full Moon (no indicator) | Built: Ø41, 19 tall, knurled band between plain rims | 1 mm clear of the face |
| Encoder PEC11R-4220F-S0024 | Bourns, via SamacSys | Bushing base on the back of the steel (model Y 1.05) |
| Selector SR2612F-0112-21R0B-D8-N | Alpha, via SamacSys | Mounting face on the back of its lighting board, `SelBoardThk` (0.8) behind the steel (model Y 14.1); pin at 9 o'clock |
| Display, LCDwiki MSP2401 (2.4" SPI, ILI9341, no touch; MSP2402 is the touch version) | Built from LCDwiki's LCM outline V1.0 (2024-04-15). The micro SD socket's position is approximate | Glass front on the back of the steel, active area centred on the layout's display |

## Into Fusion

`fusion/HubPanel` is a Fusion script. It is linked into Fusion's scripts folder (`%APPDATA%\Autodesk\Autodesk Fusion 360\API\Scripts\HubPanel` is a junction to it), so it appears under **Utilities > Add-Ins > Scripts and Add-Ins**.

It needs the hub's design open, with these two things the design already has:
- The construction plane **FrontPlaneTop**, the face's plane, with the panel's bottom edge on its sketch x axis.
- The user parameter **FaceHeight**.

It builds:
- **User parameters:** `FaceThk`, `GelThk`, `ShieldThk`, `PetThk`, `SteelThk`, `TileThk`, `SelBoardThk`, `TileRecess` (old stack only), `ButtonPack`, `ButtonHole`, `EncoderHole` and `SelectorHole`. Ones that already exist are left alone. `FrontWidth`, if the design has it, is set to the layout's width.
- **Planes and layers:** a plane for each layer's top, offset behind FrontPlaneTop by those parameters, and on them the bodies Face, Gel, Shield, the inlays, PET and Steel. On a plane at the back of the steel, the LED tiles and the selector boards.
- **Sketches:** the engraving and the badge outlines.
- **Parts:** each one at the layout's position.

Everything lands in one timeline group, "Hub panel H3".

The layers follow the parameters. The parts' positions are worked out once, when the script runs. After changing the face angle, the face height or a thickness, run the script again: it replaces its own group, as long as nothing comes after the group in the timeline. If the script fails partway, it removes what it had added.

Things to know about how it runs:
- **Parts come in as bodies.** The hub's design is a Part Design document, which holds one component, so each part is added as bodies in its own base feature (for example "Tap foot switch" or "Display MSP2401") rather than as a component.
- **The first run is slow.** Fusion can only read solids into a script from SMT or SAT files, so the first run imports each STEP into a throwaway document, saves its bodies beside it as `.smt` in `out/parts/`, and closes the document unsaved. That took about 10 minutes on 2026-12-13. Later runs reuse the `.smt` files while they are newer than the STEP.
- **The engraving sketch is heavy.** It is about 10,000 lines (the lettering is outlined), so hide it while working on other parts of the model to keep Fusion quick.
