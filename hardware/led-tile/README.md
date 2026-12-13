# LED tile, rev A

One reverse-mount SK6812 MINI-E on a 12 × 10 mm board, used to backlight one panel
label. The clock hub uses 12 of them and the synth about 43. Tiles are chained by three
hand-soldered wires each (+5 V, data, GND), from each tile's OUT pads to the next
tile's IN pads.

| Front (faces the panel) | Back (parts and wire pads) |
|---|---|
| ![front](images/front.png) | ![back](images/back.png) |

![side view](images/side.png)

Schematic: [images/schematic.svg](images/schematic.svg)

## What's on it

| Ref | Part | Why |
|---|---|---|
| D1 | SK6812MINI-E (OPSCO), KiCad footprint `LED_SK6812MINI-E_3.2x2.8mm_P1.5mm_ReverseMount` | The light. Reverse-mount: it sits on the back and shines through a hole in the board. |
| C1 | 100 nF, 0603, X7R, 16 V or more | Local supply for D1's driver chip. The datasheet calls the capacitor "essential". |
| R1 | 330 Ω, 0603 | In series with DIN. The datasheet asks for series resistors on the data pins, against static and surges. That matters here because every tile is hand-wired. |
| J1 | `Synth:WirePads_1x03_P2.80mm` | IN wire pads: GND, data, +5 V. Not a part; left out of the BOM. |
| J2 | same | OUT wire pads: GND, data, +5 V. |

## Board

- **Size:** 12 × 10 mm, 2 layers, **0.8 mm thick** (see the stack-height question below).
- **Orientation key:** one corner is cut at 45°, on the IN/GND corner. A matching pocket in the locating layer means a tile can only go in one way round, so IN and OUT can't be swapped.
- **Back:** every part and every pad. Tracks are 0.25 mm for data and 0.4 mm for power.
- **Front:** a solid ground plane under solder mask, no parts and no silkscreen. It lies flat against the spacer, and nothing printed on it can show through the lit label.
- **Ground:** reaches the plane through three vias, which are covered with mask on both sides.
- **Rules:** copper stays 0.3 mm from every board edge. The one exception is D1's pads to D1's own light hole, which sit at 0.25 mm in KiCad's footprint. `led-tile.kicad_dru` holds that exception. Check it against the chosen maker's limit before ordering.

## Things worth knowing

- **Pin numbers don't match the datasheet.** KiCad's symbol numbers D1 as 1 GND, 2 DIN, 3 VDD, 4 DOUT. The OPSCO datasheet (rev 02) calls the same pins 1 VDD, 2 DOUT, 3 GND, 4 DIN. KiCad's symbol and footprint agree with each other and with the real part: the footprint was checked pad by pad against the datasheet drawing, seen from the back. Go by the pin names. If the board maker's placement preview shows D1 turned, check it by the package's cut corner, which is the GND corner, not by "pin 1".
- **Seen from the back, IN is on the right.** The back silkscreen is printed to read correctly from the back.
- **Data level.** DIN needs at least 0.7 × VDD, which is 3.5 V at 5 V. The first tile must be fed from the main board's 5 V buffer, never straight from the Teensy's 3.3 V pin. Each tile's DOUT then drives the next tile at 5 V.
- **Current.** Each LED draws up to 12 mA per colour, 36 mA at full white, so 12 tiles can draw 0.43 A. Brightness is capped in firmware. Long chains need power fed in at more than one point: see [Power wiring for long chains](#power-wiring-for-long-chains).
- **Moisture.** The LED is moisture-sensitive (MSL 5a: 24 hours out of its bag), and its peak reflow temperature is 240 °C. That matters only if the LEDs are ever hand-soldered from a bag kept at home.

## Power wiring for long chains

Data and power behave differently along a chain. Each LED rebuilds the data signal
before passing it on, so the R1s don't add up and data needs nothing special. But every
link's +5 V and GND wires carry the current for all the tiles after them, so the supply
sags towards the far end. When it sags too far, blue fades first and whites turn yellow.
Keep every tile at **4.5 V or more**.

With power fed from one end only, the drop at the last tile is about

    I per tile × R per link × N(N+1)/2

where R per link counts both the +5 V and the GND path. The estimates below take R as
about 50 mΩ: about 17 mΩ through the tile's 0.4 mm tracks and ground plane, plus 5 cm
each of 30 AWG for +5 V and GND. The wire length and gauge are guesses. Measure the real
spacing and redo the sums before wiring.

| Brightness | Current per tile | Most tiles from one end | 12 tiles (hub) | 43 tiles (synth) |
|---|---|---|---|---|
| Full white | 36 mA | about 23 | 0.14 V, fine | 1.7 V, too much |
| 50 % | 18 mA | about 33 | 0.07 V, fine | 0.85 V, too much |
| 25 % | 9 mA | about 47 | 0.04 V, fine | 0.43 V, borderline |

The 0.5 V allowance also has to cover any drop in the 5 V rail itself. The clock hub
can be fed from one end. The synth chain can't, so it gets a power bus:

```
Main board                                   (thick wire: 5 V + GND bus)
 5V/GND ══════╦══════════════════╦══════════════════╦═════
              ║                  ║                  ║
 DATA ──▶ [T1]─[T2]─…─[T6]─…─[T12]─[T13]─…─[T24]─[T25]─…─[T43]
              ▲ feed             ▲ feed             ▲ feed
          (thin 3-wire links between tiles: 5V, DATA, GND, as now)
```

- **Only power is split into groups. Data stays one continuous chain** through every tile, from the main board's 5 V buffer.
- **Groups of about 12 tiles.** Each group then drops about as much as the clock hub, 0.14 V at full white. Plan for full white even though brightness is capped: a firmware bug or an all-white test pattern can still drive every tile at once.
- **Every tap is a +5 V and GND pair.** GND is also the reference for the data signal. A 5 V-only tap would send all the return current back through the thin GND links and shrink the data signal the tiles see.
- **Tap into the middle of a group if you can.** Current then flows both ways from the tap, so the group's worst drop is about a quarter of feeding it from one end.
- **Solder each tap to a tile's IN pads,** on top of the link wires already there. The tile needs no change. Leave room and enough solder on those pads for two wires.
- **Leave the links between groups connected.** They only share a little current between neighbouring taps.
- **The bus is thick wire, 22 AWG or heavier,** because it carries everything: 43 × 36 mA ≈ 1.5 A at full white. At that size it drops only tens of mV over a 40 cm panel.
- **The main board's 5 V rail and connector need about 1.5 A plus margin,** or a hard brightness limit that guarantees less.
- **Put a bulk capacitor of 100–470 µF where the bus leaves the main board.** It covers the current spikes when many LEDs switch at once. Each tile's C1 already covers its own LED.

A separate 5 V and GND pair from the main board to each group (a star feed) works the
same way. Use whichever routes more tidily behind the panel.

## Stack height (settled 2026-12-12)

> **Superseded on 2026-12-13 for the clock hub.** The tile now sits **behind the steel**:
> - **Mounting:** its flat front is taped to the back of the steel with a clear double-sided polyester patch, which also insulates it. A laser-cut template that locates on the control holes positions it.
> - **Light:** D1 shines through a round Ø6 window in the steel.
> - **Wires and inlays:** the wires stay behind the panel. The inlays have no recess, and the clear PET is left whole over the windows.
> - **Why the template:** D1's lens sits about 0.16 mm below the tile's front face, so D1 can't locate the tile.
> - **Rev B:** worth adding two small unplated holes for locating pins, and pulling the front copper back about 0.5 mm from the edges and the light hole.
>
> See `hardware/hub-panel/README.md`. The synth's layout A3 still uses the arrangement below until it is redrawn.

The tile is about 1.95 mm deep, from its front face to the back of the LED. The
SK6812MINI-E package is 1.78 mm tall, and its leads sit 0.64 mm below its top (OPSCO
datasheet rev 02). So on a 0.8 mm board, 1.14 mm of D1 plus solder sticks out behind the
board, and C1 about 0.8 mm.

**Decision:** there is no locating layer. The tile lies flat on the 0.2 mm PET insulator
over the steel. D1 with its leads (about 6.5 × 3.6 mm), C1 and the wires pass through
holes in the PET and the steel. The 1.4 mm of steel plus PET clears D1's 1.14 mm, so
nothing pokes out behind the steel. D1 in its hole locates the tile, and the PET covers
every pad. The white diffuser inlay above has a tile-shaped recess engraved into its
underside. The whole panel stack is 6.1 mm.

**Assembly:** solder the three wires to the tile's IN and OUT pads first, thread them
through the steel, then lay the tile down.

**Layout rules:**
- The steel holes have to be drawn from this board's back layout, so the panel DXF
  needs D1's and C1's positions relative to the tile outline.
- The wire exits must land clear of any control body behind the steel.

**Still to check at the mock-up:**
- The fit and depth of the engraved recess.
- That the tile can't shift off its D1 hole.

## Still to do before ordering

- [ ] Check the recess and the steel holes at the mock-up (see Stack height above).
- [ ] Panelise: a sheet of 12 tiles with snap-apart tabs and the maker's rails and fiducials (a KiCad plugin such as KiKit does this). Keep the LED's pads at right angles to the snap lines, so snapping doesn't bend the joints.
- [ ] Pick the maker. Confirm that it assembles the LED on the back, in its reversed position, and accepts the 0.25 mm pad-to-hole gap. Behind the steel the mask colour no longer reflects light into a pocket, so black is fine (it was white for the old in-front stack).
- [ ] Choose exact R1 and C1 part numbers from the maker's stock.
- [ ] Print the board 1:1 on paper and lay a real LED on the footprint (hub test H4).
- [ ] Independent review of the schematic and board (hub test R4).
