// E-paper schematic sheet.
import { Description } from "./schematic_description";
import { mosfetAo3400 } from "./parts/mosfet_ao3400";
import { cap1u } from "./parts/cap_1u";
import { cap4u7 } from "./parts/cap_4u7";
import { fpc24 } from "./parts/fpc_24";
import { ind47u } from "./parts/ind_47u";
import { diodeMbr0530 } from "./parts/diode_mbr0530";
import { res1m } from "./parts/res_1m";
import { res2r2 } from "./parts/res_2r2";
// Follows the official GDEY0397T81P typical application circuit:
// 3.3V logic direct from the MCU, no level shifter and no panel power gating.
// schX/schY use tscircuit schematic units (1 unit ~= 9.24 mm).

const SHEET = '3.97" E-PAPER (SSD1677)';

const boostBox = { schX: -0.322, schY: -0.001, width: 11.315, height: 7.439 };
const panelBox = { schX: 0.0, schY: -0.377, width: 8.9, height: 10.365 };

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
			<inductor {...ind47u} layer="bottom" name="L2" inductance="47uH" connections={{ pin1: "net.P3V3", pin2: "net.D9_SW" }} />
			<mosfet {...mosfetAo3400} layer="bottom" name="Q1" channelType="n" mosfetMode="enhancement" pinLabels={{ pin1: "gate", pin2: "source", pin3: "drain" }} connections={{ gate: "net.GDR", source: "net.RESE", drain: "net.D9_SW" }} />
			<resistor {...res2r2} layer="bottom" name="R23" resistance="2.2R" connections={{ pin1: "net.RESE", pin2: "net.GND" }} />
			<resistor {...res1m} layer="bottom" name="R24" resistance="1M" connections={{ pin1: "net.GDR", pin2: "net.GND" }} />
			<diode {...diodeMbr0530} layer="bottom" name="D9" variant="schottky" pinLabels={{ pin1: "anode", pin2: "cathode" }} connections={{ cathode: "net.VGH", anode: "net.D9_SW" }} />
			<diode {...diodeMbr0530} layer="bottom" name="D10" variant="schottky" pinLabels={{ pin1: "anode", pin2: "cathode" }} connections={{ cathode: "net.GND", anode: "net.D10_A" }} />
			<diode {...diodeMbr0530} layer="bottom" name="D11" variant="schottky" pinLabels={{ pin1: "anode", pin2: "cathode" }} connections={{ cathode: "net.D10_A", anode: "net.VGL" }} />
			<capacitor {...cap4u7} layer="bottom" name="C30" capacitance="4.7uF" maxVoltageRating="25V" connections={{ pin1: "net.VGH", pin2: "net.GND" }} />
			<capacitor {...cap4u7} layer="bottom" name="C31" capacitance="4.7uF" maxVoltageRating="25V" connections={{ pin1: "net.VGL", pin2: "net.GND" }} />
			<capacitor {...cap4u7} layer="bottom" name="C35" capacitance="4.7uF" maxVoltageRating="25V" connections={{ pin1: "net.D9_SW", pin2: "net.D10_A" }} />
			<capacitor {...cap4u7} layer="bottom" name="C54" capacitance="4.7uF" maxVoltageRating="25V" connections={{ pin1: "net.P3V3", pin2: "net.GND" }} />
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
			<Description text="Direct 3.3 V SPI interface; panel stays powered, no level shifting." box={panelBox} />
			{/* PANEL INTERFACE (FPC 24P) */}
			<chip {...fpc24} layer="bottom" name="J6" pcbX={0} pcbY={-10} pcbRotation="90deg" pcbPositionMode="relative_to_board_anchor" allowOffBoard pinLabels={{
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
			<resistor {...res1m} layer="bottom" name="R25" pcbX={18} pcbY={-8} resistance="1M" connections={{ pin1: "net.P3V3", pin2: "net.EPD_RST" }} />
			<capacitor {...cap1u} layer="bottom" name="C29" pcbX={-13} pcbY={-8} capacitance="1uF" connections={{ pin1: "net.VDD_CORE", pin2: "net.GND" }} />
			<capacitor {...cap4u7} layer="bottom" name="C32" pcbX={-4.5} pcbY={-8} capacitance="4.7uF" maxVoltageRating="25V" connections={{ pin1: "net.VSH1", pin2: "net.GND" }} />
			<capacitor {...cap4u7} layer="bottom" name="C33" pcbX={4.5} pcbY={-8} capacitance="4.7uF" maxVoltageRating="25V" connections={{ pin1: "net.VDHR", pin2: "net.GND" }} />
			<capacitor {...cap4u7} layer="bottom" name="C34" pcbX={13} pcbY={-8} capacitance="4.7uF" maxVoltageRating="25V" connections={{ pin1: "net.VSL", pin2: "net.GND" }} />
			<capacitor {...cap1u} layer="bottom" name="C36" pcbX={-8} pcbY={-5} capacitance="1uF" maxVoltageRating="25V" connections={{ pin1: "net.VCOM", pin2: "net.GND" }} />
			<capacitor {...cap1u} layer="bottom" name="C55" pcbX={1} pcbY={-5} capacitance="1uF" maxVoltageRating="25V" connections={{ pin1: "net.P3V3", pin2: "net.GND" }} />
		</subcircuit>
	</>
);
