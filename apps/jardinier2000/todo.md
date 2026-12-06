# Jardinier2000 Hardware TODO

Remaining items from the schematic review of `hardware/jardinier2000.circuit.tsx` and its dependencies.

## Status (last check)

- `tsci export` succeeds.
- `tsci check netlist`: **0 errors, 0 warnings**.
- `sanitizer -- --check`: passes.
- Latest pass: RS-485 RX combiner changed to wired-AND, e-paper 4.7 µF capacitors changed to 50 V, and TPS2116 changed to USB-priority mode with threshold/hysteresis; export/netlist/check/sanitizer re-run after the change.
- Port binding: J1 16/16, U1 49/49, U2 8/8, U3 6/6, U8 11/11, U14 6/6, U16 6/6, U31 8/8, J2-J5 4/4 each, J6 24/24.
- No `kicad:` footprint references remain in the TSX; the parts live in `hardware/parts/*.tsx`.
- Four schematic sheets: `Power`, `MCU / Storage`, `RS-485 HUB (4 PORTS)`, `3.97" E-PAPER (SSD1677)`.
- Each sheet has its own source file: `jardinier2000_power.circuit.tsx`, `jardinier2000_mcu.circuit.tsx`, `jardinier2000_rs485.circuit.tsx`, `jardinier2000_epaper.circuit.tsx`; `jardinier2000.circuit.tsx` holds the board, cross-sheet nets, and sheet composition.
- All 14 functional blocks are enclosed by their dashed boxes; the 144 RS-485 port component overlaps are fixed.
- Each block has a one-line functional description under its title; the boxes were enlarged for breathing room.
- Remaining schematic label collisions: 32 warnings plus the usual two-pin rotation suggestions (64).
- PCB stack-up: 100×60 mm board, all 134 source components on the **bottom** layer, bare top under the screen; J6 at the bottom edge for the wrapping FPC. Netlist 0/0, sanitizer passes, 0 orientation/outside-board errors. 62 placement errors remain (36 footprint + 26 courtyard), plus 2 pad-to-pad clearance errors; several involve the newly added USB-priority parts (U31/R30, C60/C61), so the power-mux block needs a placement pass.

## P0 - Power architecture / specification gaps

- [x] **USB-C PD input — decision: 5 V / 3 A PD sink, 2.5 A board budget.** `U8` (HUSB238_002DD) sits on `CC1`/`CC2` and requests 5 V / 3 A via `VSET=GND`, `ISET=22.6 kΩ`; the old 5.1 kΩ `R3`/`R4` are removed because the HUSB238 has an internal Rd. `U14` (CH217, ~1.5 A with `R36 = 40.2 kΩ`) and `U16` (LM66100, 1.5 A) stay, so the board still draws no more than ~2.5 A from the USB-C source; the 3 A contract is headroom. If the charger cannot supply 3 A, the HUSB238 falls back to the Type-C default 5 V and the board still runs.
- [x] **Per-port 2 A limit — decision: PTC fault protection only.** The 2 A-hold PTC (~4 A trip) is accepted as fault protection. The specification now states 2 A nominal per port and that this is not a hard current limit.
- [ ] **Port load shedding / power budget.** There is no way for the firmware to disconnect a port, and there is no current monitoring. Accepted for the simple architecture; the PTC is the only per-port protection.
- [x] **USB-C CC detection / PD status — decision: HUSB238 at I2C 0x08.** `U8` reports `PD_STATUS0`/`PD_STATUS1` (`PD_RESPONSE`, contract voltage/current, source PDOs) on the existing 3.3 V `I2C_SDA`/`I2C_SCL` bus. Firmware readout is a follow-up; the bus is already pulled up by `R34`/`R35`.
- [x] **USB priority power mux.** `U31` is in priority mode: `MODE=VBUS`, `PR1` divider `R47=100k`/`R48=33k` (~4.03 V), `R49=1M` from `PR1` to `ST` for hysteresis, `C60=100nF` on `PR1`, and `C61=22uF` added on `PORT_5V`. USB is preferred while above ~4.0 V; it falls back to the port rail below that. If no port is valid, the TPS2116 stays on USB down to its 1.6 V validity limit.
- [ ] **Use case 2 current sharing.** With an unpowered board and a lamp actuator on a port, the lamp and the board share the same 2 A PTC. A 2 A lamp plus the board will trip the PTC. Define how the port budget is split and how the lamp is detected.
- [ ] **PCB packing / placement / routing.** Board is 100×60 mm (panel 96.62×56.24, bezel hides the ~1.7 mm border). Stack-up: the screen sits on the bare **top**; **all components are on the bottom** layer. USB-C on the right edge below the ESP32 (`44.8, −15`, opening right), ESP32 at `33.2, 5` with the antenna on the right edge, four M8 on the top edge pointing outward at x = −30/−10/+10/+30, and J6 at the bottom edge (`−14.65, −25.5`, inside the board and offset left) so the panel FPC wraps around the bottom edge to the bottom-side connector. The display image is rotated 180° in software. Functional subcircuits are PCB-anchored and the four RS-485 cells are explicitly placed. Netlist is 0/0, sanitizer passes, orientation and outside-board errors are 0. Placement still has 62 errors (36 footprint + 26 courtyard) plus 2 pad-to-pad clearance errors; several involve the added USB-priority parts. Finish the explicit passive placement before routing; verify the FPC wrap bend radius/length.

## P1 - Robustness / datasheet margins

- [ ] **HUSB238 PD bring-up.** Verify `VSET` is hard-tied to GND (floating = 20 V), `ISET = 22.6 kΩ` = 3 A, I2C address 0x08, and the fallback on a 5 V/2 A charger. Check the negotiated 5 V/3 A contract in `PD_STATUS0`/`PD_STATUS1`.
- [x] **HUSB238 I2C when USB is absent.** Datasheet Figure 4 (“USB-C Device Application”) connects the HUSB238 directly to a separately powered SOC/I2C bus, including when the HUSB238 is unpowered. 3.3 V is within the 2.5–5.5 V I2C range and the 6 V SDA/SCL absolute maximum. No isolator is used; optional bench check with USB unplugged.
- [ ] **HUSB238 GATE / VBUS protection.** `GATE` is left open, so the HUSB238 cannot disconnect VBUS on OVP/UVP. Acceptable for a compliant 5 V source; use the GATE PMOS if the protection should actually act.
- [ ] **TPS2116 USB-priority validation.** Validate the ~4.0 V priority threshold, the `R49` hysteresis, and the `C60` filter against USB ripple. Confirm the board switches to the port when USB drops below the threshold with a port present, stays on USB when no port is present, and that the 3.3 V rail rides through the break-before-make switchover with C58 (100 µF) and the TPS631000 input capacitance. `ST` is now used by the hysteresis resistor; add a test point if source status is needed.
- [x] **Custom footprint verification.** All 45 original `parts/*.tsx` footprints were checked against the downloaded JLCPCB/EasyEDA source data; the new 33 kΩ part reuses the verified 0805 resistor footprint: pad count, numbering, positions (max error 0.000 mm), pad sizes/orientation, and polarity all match. Diode pin 1 polarity matches the supplier symbol (`MBR0530` pin1 = anode, `BAT54WS` pin1 = cathode). Remaining physical issues are the ESP32 antenna keepout and the carried-over board rotations.
- [x] **ESP32 (U1) antenna rotation.** `pcbRotation` changed from 90° to 270° so the antenna faces the right board edge; move U1 inboard when placement is finalized (the current `pcbX` makes the antenna tip overhang the edge by ~3.5 mm).
- [ ] **ESP32 antenna keepout.** The custom footprint has no antenna keepout courtyard (the old KiCad one extended ~21 mm behind the module); add one before final placement.
- [x] **Panel pin 5 `VDHR` vs `VSH2`.** Confirmed against the GDEY0397T81P datasheet (pin 5 = `VDHR`); the schematic is correct.
- [ ] **Panel VCI margin.** The SSD1677 `VCI` maximum is 3.3 V and the board rail is 3.3 V nominal (worst case ~3.37 V). Verify the panel tolerance or bias the rail slightly lower.
- [ ] **E-paper boost MOSFET.** `Q1` is an AO3400; the SSD1677 reference uses a low-gate-charge Si1304BDL/Si1308EDL. Verify the GDR drive or switch to a lower-Qg 30 V NMOS.
- [x] **VGH/VGL capacitor voltage.** Replaced the shared 4.7 µF part with a 50 V X7R 0805 (`TCC0805X7R475M500FT`, JLCPCB `C20416437`) and set `maxVoltageRating="50V"` on the e-paper capacitors. `C30`/`C31` (VGH/VGL), `C32`/`C33`/`C34`, and the other `cap4u7` users (`C35`, `C47`, `C54`) now use the 50 V part.
- [ ] **RS-485 RX speed.** With `D5-D8` now wired-AND, the 10 kΩ pull-up still limits the RX rise time to roughly 1 Mbps. Fine for 115200/500 kbps; use 1-2.2 kΩ or a buffer/mux if higher baud is intended.
- [ ] **Long-cable termination.** Only the master end is terminated with 120 Ω. Ensure the slave devices terminate their end, or add switchable termination per port.
- [ ] **Hot-plug inrush.** Each port has 100 µF behind a PTC only. Consider an eFuse/soft-start or a larger PTC; inrush can trip the 2 A part.
- [ ] **Port TVS clamping.** `SMF6.0CA` clamps around 10 V while the LM66100/CH217 are 5.5-6 V parts. Consider a 5 V-standoff TVS/eFuse combination for a hard 12 V miswire.
- [x] **USB data ESD / CC ESD — decision: CC ESD omitted.** Data lines use U3 (USBLC6); the CC pins have only the 5.1 kΩ Rd and no active device, so the second ESD array was removed to limit component count.
- [x] **INA226 input filtering — removed.** The INA226, its shunt and input filter were removed; the monitor was diagnostic only, not a specification requirement.
- [ ] **RTC backup.** The 32.768 kHz crystal keeps time in deep sleep, but time is lost on full power removal. Add a supercap/battery if timekeeping across power cycles is required.
- [x] **Low-power budget.** The INA226 (~330 µA) was removed; the remaining always-on load is the TPS631000/ESP32.
- [ ] **Temperature sensor location.** `U13` TMP1075 measures board temperature, not ambient, and sits near the ESP32/regulator. Confirm this matches the intended thermal use case.
- [ ] **IP65 USB-C.** The M8 connectors are IP67 and the FPC is internal, but the USB-C receptacle is not sealed. The enclosure must provide a sealed USB-C cover/door.

## P2 - Schematic / PCB quality

- [ ] **Schematic label collisions.** The export still reports 32 schematic styling warnings across the ESP32, Power, RS-485 port, and E-paper blocks. `tsci check schematic-placement` also suggests 64 two-pin rotations, 9 decoupling-capacity groupings, 1 resistor-separated-from-chip-pin fix, 1 flip, 1 USB series-resistor alignment, 1 diode-capacitor junction tightening, and 1 crystal centering. Apply the suggested moves/rotations in a follow-up manual pass; the block boxes and spacing are now correct.
- [ ] **U1 49-port symbol.** The custom ESP32 footprint uses 9 separate thermal pads, producing `GND_41` plus 8 `pin41_internal_*` ports. The netlist puts all of them on GND, so this is electrically fine, but it clutters the symbol. Use a single large thermal pad (or a merged copper shape) to get back to 41 ports.
- [x] **Pin attributes / ERC.** Added `pinAttributes` to the IC/connector parts; pin-specification warnings dropped from 50 to 4 (the remaining 4 are the SM712 TVS, which has no power pin by nature).
- [x] **J6 FPC orientation.** Checked against the GDEY0397T81P datasheet: the pinout matches 24/24 (pins 1/4/6/7 are NC and VPP is left open), and the FH12-24S-0.5SH is a bottom-contact connector with the panel contacts on its back. With `pcbRotation={180}`, J6 pin 1 lands on the correct side for a front-mounted panel, so the carried-over rotation is correct. Optional: add `insertionDirection` metadata to silence the board-edge placement heuristic.
- [ ] **Schematic sheet size.** The four sheets use `ANSI_B`; the project style prefers A4. Confirm the larger sheets are intentional.
- [ ] **Refdes conventions.** J1 and J6 are `<chip>` elements with a `J` prefix; consider using `<connector>`.
- [ ] **BOM availability.** Re-check the `source_component_availability_warning` entries against real stock; several are build-time/network artifacts. Verify the new 4.7 µF 50 V part `C20416437` and the 33 kΩ part `C17633` as well.
- [ ] **Stale KiCad comment.** `hardware/jardinier2000_epaper.circuit.tsx:1` still says “Ported from jardinier2000_epaper.kicad_sch.” Remove it when deleting the old KiCad files.
- [ ] **Old KiCad files cleanup.** `*.kicad_sch`, `*.kicad_pro`, `*.kicad_prl`, `*.kicad_sym`, `fp-lib-table`, `sym-lib-table`, lock files, and `.history/` are no longer referenced by the TSX and can be deleted.

## Already addressed

- [x] Replaced the KiCad footprint strings with custom `parts/*.tsx` footprints; there are no `kicad:` references left in the TSX.
- [x] USB-C is bound to the custom footprint; J1 is 16 source ports / 16 PCB ports, and the `EH1-EH4` shield tabs are connected to GND.
- [x] Removed the phantom ESP32 pins 42-53 and FPC pins 25-26; U1 is now driven by the custom 41-pad footprint (with the thermal pad split into 9 pads).
- [x] TPS631000 divider changed to 510 kΩ / 91 kΩ; input capacitance increased to 22 µF.
- [x] Replaced U17/U18 LM66100 ideal diodes with U31 TPS2116 power mux (auto-switching, 2.5 A, reverse current blocking, 100 µF VSYS bulk).
- [x] USB-C (J1) rotated to face the right board edge; ESP32 (U1) moved inboard.
- [x] E-paper `TSCL`/`TSDA` changed from GND to no-connect; pin 5 changed to `VDHR` (verify against the exact panel).
- [x] The BAT54WS supplier footprint mismatch is gone because D5-D8 now use the custom `diode_bat54` footprint.
- [x] Fixed the RS-485 RX combiner: D5-D8 are now wired-AND (anode on `RS485_RX`, cathode on each `RS485_ROx`), so idle/fail-safe receivers no longer mask the active receiver. The shared `RE` line remains; one talker at a time is still a protocol requirement.
- [x] Split `Main` into `Power` and `MCU / Storage`; the schematic is now 4 sheets.
- [x] Moved each sheet into its own source file: `jardinier2000_power.circuit.tsx`, `jardinier2000_mcu.circuit.tsx`, `jardinier2000_rs485.circuit.tsx`, `jardinier2000_epaper.circuit.tsx`.
- [x] Added functional one-line descriptions under each block title and enlarged the boxes for extra padding.
- [x] Re-spaced the subcircuits and re-sized the dashed boxes so all 14 functional blocks are fully enclosed. The boxes are fixed and sized from the current layout; if components move, recompute them.
- [x] Moved the M8 connectors inside the `Rs485Port` subcircuits and gave every port component an explicit position, fixing the 144 RS-485 component overlaps.
- [x] Removed the INA226 board-input monitor, shunt and filter; it was not required by the specification and added ~330 µA always-on.
- [x] Netlist is clean (0 errors, 0 warnings) and the sanitizer passes.
