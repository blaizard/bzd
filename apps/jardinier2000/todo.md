# Jardinier2000 Hardware TODO

Remaining items from the schematic review of `hardware/jardinier2000.circuit.tsx` and its dependencies.

## Status (last check)

- `tsci export` succeeds.
- `tsci check netlist`: **0 errors, 0 warnings**.
- `sanitizer -- --check`: passes.
- Latest pass: 3.3 V rail trimmed to 3.18 V (R1=487k), RS-485 RX pull-up reduced to 2.2k, e-paper Q1 switched to the reference Si1308EDL, USB-C switched to the IPX8 C3020046, CH217+LM66100 replaced by the TPS25947 2 A eFuse, HUSB238 replaced by 5.1k CC resistors, C60/C62 reduced to 1nF, U14 UVLO raised (R52=10k), VBUS capacitance reduced below 10µF, VSYS power net + IO39/IO40 no-connect added, redundant R9/R10 removed, RS-485 switched to per-port RE with direct RO tie (D5-D8/R22 removed); export/netlist/check/sanitizer re-run after the change.
- Port binding: J1 13/13, U1 49/49, U2 8/8, U3 6/6, U14 10/10, U31 8/8, J2-J5 4/4 each, J6 24/24.
- No `kicad:` footprint references remain in the TSX; the parts live in `hardware/parts/*.tsx`.
- Four schematic sheets: `Power`, `MCU / Storage`, `RS-485 HUB (4 PORTS)`, `3.97" E-PAPER (SSD1677)`.
- Each sheet has its own source file: `jardinier2000_power.circuit.tsx`, `jardinier2000_mcu.circuit.tsx`, `jardinier2000_rs485.circuit.tsx`, `jardinier2000_epaper.circuit.tsx`; `jardinier2000.circuit.tsx` holds the board, cross-sheet nets, and sheet composition.
- All 14 functional blocks are enclosed by their dashed boxes; the 144 RS-485 port component overlaps are fixed.
- Each block has a one-line functional description under its title; the boxes were enlarged for breathing room.
- Remaining schematic label collisions: 32 warnings plus the usual two-pin rotation suggestions (64).
- PCB stack-up: 100×60 mm board, all 134 source components on the **bottom** layer, bare top under the screen; J6 at the bottom edge for the wrapping FPC. Netlist 0/0, sanitizer passes, 0 orientation/outside-board errors. 49 placement errors remain (31 pad overlaps, 13 courtyard collisions, 18 connector-body intrusions, 4 footprint intrusions, 7 suboptimal orientations); the main remaining conflict is the ESP32 vs port3/port4, plus small overlaps in the MCU/temperature-sensor cluster. The USB-C/CC resistors and TPS25947 block are placed; finish the explicit passive placement before routing.

## P0 - Power architecture / specification gaps

- [x] **USB-C input — decision: 5 V sink with 5.1 kΩ Rd on CC1/CC2; no PD.** `R3`/`R4` present 5.1 kΩ on CC1/CC2; the source provides 5 V and advertises its current (default/1.5 A/3 A) on CC. `U14` is the TPS25947 (2 A total, 28 mΩ); the board draws no more than ~2.7 A at full 2 A port load, within a 3 A source. If the charger supplies less than 3 A, the board still runs; the port rail may be source-limited.
- [x] **Per-port 2 A limit — decision: PTC fault protection only.** The 2 A-hold PTC (~4 A trip) is accepted as fault protection. The specification now states 2 A nominal per port and that this is not a hard current limit.
- [ ] **Port load shedding / power budget.** There is no way for the firmware to disconnect a port, and there is no current monitoring. Accepted for the simple architecture; the PTC is the only per-port protection. A bidirectional OVP was evaluated but deferred on cost (LTC4365 ~$3.3/port at 1k).
- [x] **USB-C CC detection / PD status — decision: no PD, 5.1 kΩ Rd only.** The CC advertisement is not measured; firmware assumes a 3 A source (the spec maximum). Current-aware port budgeting is a future option (CC ADC/comparator).
- [x] **USB priority power mux.** `U31` is in priority mode: `MODE=VBUS`, `PR1` divider `R47=100k`/`R48=33k` (~4.03 V), `R49=1M` from `PR1` to `ST` for hysteresis, `C60=100nF` on `PR1`, and `C61=22uF` added on `PORT_5V`. USB is preferred while above ~4.0 V; it falls back to the port rail below that. If no port is valid, the TPS2116 stays on USB down to its 1.6 V validity limit.
- [x] **Use case 2 current sharing.** With an unpowered board and a lamp actuator on a port, the lamp and the board share the same 2 A PTC; a near-2 A lamp plus the board can reset the board. Accepted in the specification (port hard-short/near-2 A limitation).
- [ ] **PCB packing / placement / routing.** Board is 100×60 mm (panel 96.62×56.24, bezel hides the ~1.7 mm border). Stack-up: the screen sits on the bare **top**; **all components are on the bottom** layer. USB-C on the right edge below the ESP32 (`44.8, −15`, opening right), ESP32 at `33.2, 5` with the antenna on the right edge, four M8 on the top edge pointing outward at x = −30/−10/+10/+30, and J6 at the bottom edge (`−14.65, −25.5`, inside the board and offset left) so the panel FPC wraps around the bottom edge to the bottom-side connector. The display image is rotated 180° in software. Functional subcircuits are PCB-anchored and the four RS-485 cells are explicitly placed. Netlist is 0/0, sanitizer passes, orientation and outside-board errors are 0. Placement still has 49 errors (31 pad overlaps, 13 courtyard collisions, 18 connector-body intrusions, 4 footprint intrusions, 7 suboptimal orientations); the main remaining conflict is the ESP32 vs port3/port4, plus small overlaps in the MCU/temperature-sensor cluster. Finish the explicit passive placement before routing; verify the FPC wrap bend radius/length.

## P1 - Robustness / datasheet margins

- [x] **USB-C current advertisement.** Not measured; 5.1 kΩ Rd only. Accepted for this revision; the board relies on the source's own current limit.
- [x] **HUSB238 I2C when USB is absent.** Obsolete: the HUSB238 was removed; the TMP1075 is the only I²C device.
- [x] **HUSB238 GATE / VBUS protection.** Obsolete: the HUSB238 was removed. Generic VBUS OVP is not implemented; add a TVS/eFuse if desired.
- [ ] **TPS2116 USB-priority validation.** Validate the ~4.0 V priority threshold, the `R49` hysteresis, and the `C60` filter against USB ripple. Confirm the board switches to the port when USB drops below the threshold with a port present, stays on USB when no port is present, and that the 3.3 V rail rides through the break-before-make switchover with C58 (100 µF) and the TPS631000 input capacitance. `ST` is now used by the hysteresis resistor; add a test point if source status is needed.
- [x] **Custom footprint verification.** All 45 original `parts/*.tsx` footprints were checked against the downloaded JLCPCB/EasyEDA source data; the new 33 kΩ part reuses the verified 0805 resistor footprint: pad count, numbering, positions (max error 0.000 mm), pad sizes/orientation, and polarity all match. Diode pin 1 polarity matches the supplier symbol (`MBR0530` pin1 = anode, `BAT54WS` pin1 = cathode). The new C3020046 (USB-C), C7603347 (Si1308EDL) and C3662799 (TPS25947) footprints were imported with `--use-exact-footprint`; re-verify their pad numbering during the placement pass. Remaining physical issues are the ESP32 antenna keepout and the carried-over board rotations.
- [x] **ESP32 (U1) antenna rotation.** `pcbRotation` changed from 90° to 270° so the antenna faces the right board edge; move U1 inboard when placement is finalized (the current `pcbX` makes the antenna tip overhang the edge by ~3.5 mm).
- [ ] **ESP32 antenna keepout.** The custom footprint has no antenna keepout courtyard (the old KiCad one extended ~21 mm behind the module); add one before final placement.
- [x] **Panel pin 5 `VDHR` vs `VSH2`.** Confirmed against the GDEY0397T81P datasheet (pin 5 = `VDHR`); the schematic is correct.
- [x] **Panel VCI margin.** R1 changed from 510 k to 487 k, so the rail is ~3.18 V (worst case ~3.26 V), below the GDEY0397T81P 3.3 V VCI maximum. Accepted in the specification.
- [x] **E-paper boost MOSFET.** `Q1` changed to the reference Si1308EDL (SOT-323, JLCPCB C7603347).
- [x] **VGH/VGL capacitor voltage.** Replaced the shared 4.7 µF part with a 50 V X7R 0805 (`TCC0805X7R475M500FT`, JLCPCB `C20416437`) and set `maxVoltageRating="50V"` on the e-paper capacitors. `C30`/`C31` (VGH/VGL), `C32`/`C33`/`C34`, and the other `cap4u7` users (`C35`, `C47`, `C54`) now use the 50 V part.
- [x] **RS-485 RX.** RO1–RO4 tied directly to `RS485_RX`; one receiver enabled at a time via per-port `RE1–RE4`, so no BAT54 drop. `R22=10k` pull-up on the tri-state bus.
- [x] **Long-cable termination.** The board correctly terminates the master end; slave devices are external and are responsible for their own termination. Dismissed as a board issue.
- [x] **Hot-plug inrush.** Ports are rarely hot-plugged (setup only, added to the specification); a PTC trip/reset is accepted, and the PTC is self-resetting. No soft-start needed.
- [x] **Port TVS clamping.** `SMF6.0CA` clamps around 10 V while the LM66100/CH217 are 5.5-6 V parts. Accepted in the specification: port 5V inputs are protected against ESD and short-circuit, but not against a miswired source above ~6V; a bidirectional OVP was deferred on cost.
- [x] **5V sourcing / shared port rail.** External sources must provide reverse-current blocking and tolerate the ~437µF cold-plug inrush; the board's shared rail does not isolate sourcing ports or USB backfeed. Added to the specification.
- [x] **U14 UVLO / ITIMER / VBUS capacitance.** `R52=10k` (UV rising 4.65 V / falling 4.26 V), `C62=1nF` (faster overcurrent limiting), `C1` removed and `C44=4.7µF` (VBUS ~5.8µF < 10µF), `C59=100nF` on `VBUS_C`.
- [x] **RS-485 shared RE.** Per-port `RE1–RE4` (IO18/IO13/IO39/IO40, each 10k pull-up); RO1–RO4 tied together with one 10k pull-up; D5–D8 and the 2.2k R22 removed. Firmware must enable one RE at a time.
- [ ] **RS-485 firmware.** Drive exactly one of `RE1–RE4` low at a time (IO18/IO13/IO39/IO40); RO1–RO4 share `RS485_RX`.
- [x] **Redundant RS-485 DE pulldowns.** R9/R10 removed; R20/R21 in ports 3/4 remain the 10 kΩ pulldowns.
- [x] **USB data ESD / CC ESD — decision: CC ESD omitted.** Data lines use U3 (USBLC6); the CC pins have only the 5.1 kΩ Rd and no active device, so the second ESD array was removed to limit component count.
- [x] **INA226 input filtering — removed.** The INA226, its shunt and input filter were removed; the monitor was diagnostic only, not a specification requirement.
- [ ] **RTC backup.** The 32.768 kHz crystal keeps time in deep sleep, but time is lost on full power removal. Add a supercap/battery if timekeeping across power cycles is required.
- [x] **Low-power budget.** The INA226 (~330 µA) was removed; the remaining always-on load is the TPS631000/ESP32.
- [ ] **Temperature sensor location.** `U13` TMP1075 measures board temperature, not ambient, and sits near the ESP32/regulator. Confirm this matches the intended thermal use case.
- [x] **IP65 USB-C.** USB-C changed to the IPX8 SHOU HAN C3020046 (recessed/mid-mount); the enclosure still needs the matching cutout and gasket for the final IP65 rating.

## P2 - Schematic / PCB quality

- [ ] **Schematic label collisions.** The export still reports 32 schematic styling warnings across the ESP32, Power, RS-485 port, and E-paper blocks. `tsci check schematic-placement` also suggests 64 two-pin rotations, 9 decoupling-capacity groupings, 1 resistor-separated-from-chip-pin fix, 1 flip, 1 USB series-resistor alignment, 1 diode-capacitor junction tightening, and 1 crystal centering. Apply the suggested moves/rotations in a follow-up manual pass; the block boxes and spacing are now correct.
- [ ] **U1 49-port symbol.** The custom ESP32 footprint uses 9 separate thermal pads, producing `GND_41` plus 8 `pin41_internal_*` ports. The netlist puts all of them on GND, so this is electrically fine, but it clutters the symbol. Use a single large thermal pad (or a merged copper shape) to get back to 41 ports.
- [x] **Pin attributes / ERC.** Added `pinAttributes` to the IC/connector parts; pin-specification warnings dropped from 50 to 4 (the remaining 4 are the SM712 TVS, which has no power pin by nature).
- [x] **J6 FPC orientation.** Checked against the GDEY0397T81P datasheet: the pinout matches 24/24 (pins 1/4/6/7 are NC and VPP is left open), and the FH12-24S-0.5SH is a bottom-contact connector with the panel contacts on its back. With `pcbRotation={180}`, J6 pin 1 lands on the correct side for a front-mounted panel, so the carried-over rotation is correct. Optional: add `insertionDirection` metadata to silence the board-edge placement heuristic.
- [ ] **Schematic sheet size.** The four sheets use `ANSI_B`; the project style prefers A4. Confirm the larger sheets are intentional.
- [ ] **Refdes conventions.** J1 and J6 are `<chip>` elements with a `J` prefix; consider using `<connector>`.
- [ ] **BOM availability.** Re-check the `source_component_availability_warning` entries against real stock; several are build-time/network artifacts. Verify the new 4.7 µF 50 V part `C20416437`, the 33 kΩ part `C17633`, and the new `C3020046`, `C7603347`, `C270345`, `C17520`, `C3662799`, `C2933334`, `C17575`, `C17713`, `C376920`, `C282721` as well.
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
