// E-paper schematic sheet.
import { Description } from "./schematic_description";
import { mosfetAo3400a } from "./parts/mosfet_ao3400a";
import { cap1u50v } from "./parts/cap_1u_50v";
import { cap4u7_50v } from "./parts/cap_4u7_50v";
import { fpc24 } from "./parts/fpc_24";
import { ind47u_20pct_1a } from "./parts/ind_47u_20pct_1a";
import { diodeB5819w } from "./parts/diode_b5819w";
import { res10k_1pct } from "./parts/res_10k_1pct";
import { res1m_1pct } from "./parts/res_1m_1pct";
import { res2r2_1pct } from "./parts/res_2r2_1pct";
// Follows the official GDEY0397T81P typical application circuit:
// 3.3V logic direct from the MCU, no level shifter and no panel power gating.
// schX/schY use tscircuit schematic units (1 unit ~= 9.24 mm).

const SHEET = '3.97" E-PAPER (SSD1677)';

const boostBox = { schX: -0.9, schY: 1.4, width: 10.1, height: 7.0 };
const panelBox = { schX: -0.1, schY: 0.45, width: 9.25, height: 7.7 };

export const EPAPER_SHEET_NAME = SHEET;

export const EpaperSheet = () => (
	<>
		<subcircuit
			name="boostPowerStage"
			schTitle="BOOST POWER STAGE"
			schX="-10"
			schY="-3"
			schSheetName={SHEET}
			pcbX={-34}
			pcbY={-18}
			pcbPositionMode="relative_to_board_anchor"
			exposedNets={[
				"GDR",
				"GND",
				"P3V3",
				"RESE",
				"VGH",
				"VGL",
			]}
		>
			<schematicbox
				{...boostBox}
				title="BOOST POWER STAGE"
				titleInside
				titleAlignment="top_left"
				titleFontSize={0.22}
				titleColor="#006464"
				strokeStyle="dashed"
			/>
			<Description text="Panel high-voltage rails from 3.3 V; active only during refreshes." box={boostBox} />
			{/* BOOST POWER STAGE */}
			<inductor {...ind47u_20pct_1a} layer="bottom" name="L2" schX={-4.6} schY={2.8} connections={{ pin1: "net.P3V3", pin2: "net.D9_SW" }} />
			<mosfet {...mosfetAo3400a} layer="bottom" name="Q1" schX={-2.4} schY={2.8} channelType="n" mosfetMode="enhancement" pinLabels={{ pin1: "gate", pin2: "source", pin3: "drain" }} connections={{ gate: "net.GDR", source: "net.RESE", drain: "net.D9_SW" }} />
			<resistor {...res2r2_1pct} layer="bottom" name="R23" schX={-3} schY={0.2} schRotation={-90} connections={{ pin1: "net.RESE", pin2: "net.GND" }} />
			<resistor {...res1m_1pct} layer="bottom" name="R24" schX={-4.8} schY={0.4} schRotation={-90} connections={{ pin1: "net.GDR", pin2: "net.GND" }} />
			<diode {...diodeB5819w} layer="bottom" name="D9" schX={-0.2} schY={2.6} schRotation={90} variant="schottky" pinLabels={{ pin1: "cathode", pin2: "anode" }} connections={{ cathode: "net.VGH", anode: "net.D9_SW" }} />
			<diode {...diodeB5819w} layer="bottom" name="D10" schX={0.9} schY={-0.8} schRotation={-90} variant="schottky" pinLabels={{ pin1: "cathode", pin2: "anode" }} connections={{ cathode: "net.GND", anode: "net.D10_A" }} />
			<diode {...diodeB5819w} layer="bottom" name="D11" schX={-1.6} schY={-0.6} schRotation={-90} variant="schottky" pinLabels={{ pin1: "cathode", pin2: "anode" }} connections={{ cathode: "net.D10_A", anode: "net.VGL" }} />
			<capacitor {...cap4u7_50v} layer="bottom" name="C30" schX={0.9} schY={3.8} schRotation={-90} connections={{ pin1: "net.VGH", pin2: "net.GND" }} />
			<capacitor {...cap4u7_50v} layer="bottom" name="C31" schX={1.8} schY={1.5} schRotation={-90} connections={{ pin1: "net.VGL", pin2: "net.GND" }} />
			<capacitor {...cap4u7_50v} layer="bottom" name="C35" schX={-0.1} schY={0.4} schOrientation="vertical" connections={{ pin1: "net.D9_SW", pin2: "net.D10_A" }} />
			<capacitor {...cap4u7_50v} layer="bottom" name="C54" schX={3} schY={2.8} schRotation={-90} connections={{ pin1: "net.P3V3", pin2: "net.GND" }} />
		</subcircuit>
		<subcircuit
			name="panelInterface"
			schTitle="PANEL INTERFACE (FPC 24P)"
			schX="4"
			schY="-3"
			pcbRotation={0}
			schSheetName={SHEET}
			pcbX={0}
			pcbY={-10}
			pcbPositionMode="relative_to_board_anchor"
			layoutMode="none"
			exposedNets={[
				"EPD_BUSY",
				"EPD_CS",
				"EPD_DC",
				"EPD_DIN",
				"EPD_RST",
				"EPD_SCLK",
				"GDR",
				"GND",
				"P3V3",
				"RESE",
				"VGH",
				"VGL",
			]}
		>
			<schematicbox
				{...panelBox}
				title="PANEL INTERFACE (FPC 24P)"
				titleInside
				titleAlignment="top_left"
				titleFontSize={0.22}
				titleColor="#006464"
				strokeStyle="dashed"
			/>
			<Description text="Direct 3.3 V SPI interface; panel stays powered, no level shifting." box={panelBox} position="above" />
			{/* PANEL INTERFACE (FPC 24P) */}
			<chip {...fpc24} layer="bottom" name="J6" schX={0} schY={0} pcbX={0} pcbY={-10} pcbRotation="90deg" pcbPositionMode="relative_to_board_anchor" allowOffBoard pinLabels={{
					pin1: "NC1",
					pin2: "GDR",
					pin3: "RESE",
					pin4: "NC4",
					pin5: "VDHR",
					pin6: "TSCL",
					pin7: "TSDA",
					pin8: "BS",
					pin9: "BUSY",
					pin10: "RST",
					pin11: "DC",
					pin12: "CS",
					pin13: "SCLK",
					pin14: "SDI",
					pin15: "VDDIO",
					pin16: "VCI",
					pin17: "GND17",
					pin18: "VDD",
					pin19: "VPP",
					pin20: "VSH1",
					pin21: "VGH",
					pin22: "VSL",
					pin23: "VGL",
					pin24: "VCOM",
				}} connections={{
					GDR: "net.GDR",
					RESE: "net.RESE",
					VDHR: "net.VDHR",
					BS: "net.GND",
					BUSY: "net.EPD_BUSY",
					RST: "net.EPD_RST",
					DC: "net.EPD_DC",
					CS: "net.EPD_CS",
					SCLK: "net.EPD_SCLK",
					SDI: "net.EPD_DIN",
					VDDIO: "net.P3V3",
					VCI: "net.P3V3",
					GND17: "net.GND",
					VDD: "net.VDD_CORE",
					VSH1: "net.VSH1",
					VGH: "net.VGH",
					VSL: "net.VSL",
					VGL: "net.VGL",
					VCOM: "net.VCOM",
				}} noConnect={["NC1", "NC4", "TSCL", "TSDA", "VPP"]} />
			<resistor {...res10k_1pct} layer="bottom" name="R25" schX={3.4} schY={3.2} schRotation={-90} pcbX={18} pcbY={-8} connections={{ pin1: "net.P3V3", pin2: "net.EPD_RST" }} />
			<resistor {...res10k_1pct} layer="bottom" name="R26" schX={3.6} schY={-0.8} schRotation={-90} connections={{ pin1: "net.P3V3", pin2: "net.EPD_CS" }} />
			<capacitor {...cap1u50v} layer="bottom" name="C29" schX={-3.55} schY={1.6} schRotation={-90} pcbX={-13} pcbY={-8} connections={{ pin1: "net.VDD_CORE", pin2: "net.GND" }} />
			<capacitor {...cap4u7_50v} layer="bottom" name="C32" schRotation={-90} schX={-1.8} schY={3.2} pcbX={-4.5} pcbY={-8} connections={{ pin1: "net.VSH1", pin2: "net.GND" }} />
			<capacitor {...cap4u7_50v} layer="bottom" name="C33" schRotation={-90} schX={-0.2} schY={3.2} pcbX={4.5} pcbY={-8} connections={{ pin1: "net.VDHR", pin2: "net.GND" }} />
			<capacitor {...cap4u7_50v} layer="bottom" name="C34" schRotation={-90} schX={1.4} schY={3.2} pcbX={13} pcbY={-8} connections={{ pin1: "net.VSL", pin2: "net.GND" }} />
			<capacitor {...cap1u50v} layer="bottom" name="C36" schRotation={-90} schX={2.8} schY={1.6} pcbX={-8} pcbY={-5} connections={{ pin1: "net.VCOM", pin2: "net.GND" }} />
			<capacitor {...cap1u50v} layer="bottom" name="C55" schX={-3.25} schY={-0.4} schRotation={-90} pcbX={1} pcbY={-5} connections={{ pin1: "net.P3V3", pin2: "net.GND" }} />
		</subcircuit>
	</>
);
