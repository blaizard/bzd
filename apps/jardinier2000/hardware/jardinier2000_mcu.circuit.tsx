// MCU / storage schematic sheet.
import { cap100n50v } from "./parts/cap_100n_50v";
import { cap10u25v } from "./parts/cap_10u_25v";
import { cap20p50v } from "./parts/cap_20p_50v";
import { cap1u50v } from "./parts/cap_1u_50v";
import { cap4u7_50v } from "./parts/cap_4u7_50v";
import { crystal32k } from "./parts/crystal_32k";
import { esp32S3Wroom1 } from "./parts/esp32_s3_wroom_1";
import { res10k_1pct } from "./parts/res_10k_1pct";
import { res22_1pct } from "./parts/res_22_1pct";
import { sdNand } from "./parts/sd_nand";
import { switchTs1088 } from "./parts/switch_ts1088";
import { Description } from "./schematic_description";

const espBox = { schX: -0.75, schY: -0.2, width: 12.8, height: 9.8 };
const sdBox = { schX: 0.125, schY: 0.6, width: 12.55, height: 7.6 };

export const MCU_SHEET_NAME = "MCU / Storage";

const SHEET = MCU_SHEET_NAME;

export const McuSheet = () => (
	<>
		<group
			name="esp32s3"
			schTitle="ESP32-S3-WROOM-1-N8R2"
			schX="5"
			schY="6"
			schSheetName={SHEET}
			pcbX={-31.42}
			pcbY={-18.25}
			pcbPositionMode="relative_to_board_anchor"
			schMaxTraceDistance="0.1"
		>
			<schematicbox
				{...espBox}
				title="ESP32-S3-WROOM-1-N8R2"
				titleInside
				titleAlignment="top_left"
				titleFontSize={0.22}
				titleColor="#006464"
				strokeStyle="dashed"
			/>
			<Description text="Master controller for the hub, display, storage and sensors; RTC keeps time in deep sleep." box={espBox} position="above" />
			{/* ESP32-S3-WROOM-1-N8R2 */}
			<chip {...esp32S3Wroom1} layer="bottom" name="U1" pcbX={0} pcbY={0} pcbRotation={90} schX={0} schY={0} pcbPositionMode="relative_to_group_anchor" allowOffBoard pinLabels={{
					pin1: "GND_1",
					pin2: "V3V3",
					pin3: "EN",
					pin4: "IO4",
					pin5: "IO5",
					pin6: "IO6",
					pin7: "IO7",
					pin8: "IO15",
					pin9: "IO16",
					pin10: "IO17",
					pin11: "IO18",
					pin12: "IO8",
					pin13: "USB_DM",
					pin14: "USB_DP",
					pin15: "IO3",
					pin16: "IO46",
					pin17: "IO9",
					pin18: "IO10",
					pin19: "IO11",
					pin20: "IO12",
					pin21: "IO13",
					pin22: "IO14",
					pin23: "IO21",
					pin24: "IO47",
					pin25: "IO48",
					pin26: "IO45",
					pin27: "IO0",
					pin28: "IO35",
					pin29: "IO36",
					pin30: "IO37",
					pin31: "IO38",
					pin32: "IO39",
					pin33: "IO40",
					pin34: "IO41",
					pin35: "IO42",
					pin36: "RXD0",
					pin37: "TXD0",
					pin38: "IO2",
					pin39: "IO1",
					pin40: "GND_40",
					pin41: "GND_41",
				}} connections={{
					GND_1: "net.GND",
					V3V3: "net.P3V3",
					EN: "net.EN",
					IO4: "net.RS485_TX",
					IO5: "net.RS485_RX",
					IO6: "net.RS485_DE",
					IO15: "net.XTAL_32K_P",
					IO16: "net.XTAL_32K_N",
					IO18: "net.RS485_RE",
					IO8: "net.EPD_RST",
					USB_DM: "net.USB_DN",
					USB_DP: "net.USB_DP",
					IO9: "net.EPD_DC",
					IO10: "net.EPD_CS",
					IO11: "net.EPD_DIN",
					IO12: "net.EPD_SCLK",
					IO14: "net.EPD_BUSY",
					IO45: "net.IO45",
					IO46: "net.IO46",
					IO0: "net.BOOT",
					IO21: "net.SD_CLK",
					IO47: "net.SD_CMD",
					IO48: "net.SD_D0",
					GND_40: "net.GND",
					GND_41: "net.GND",
				}} noConnect={["IO1", "IO2", "IO3", "IO7", "IO13", "IO17", "IO35", "IO36", "IO37", "IO38", "IO39", "IO40", "IO41", "IO42", "RXD0", "TXD0"]} />
			<capacitor {...cap10u25v} layer="bottom" name="C6" pcbX={-9.4} pcbY={12.2} pcbRotation={-90} schX={-4.62} schY={2.9} schRotation={-90} connections={{ pin1: "net.P3V3", pin2: "net.GND" }} />
			<capacitor {...cap100n50v} layer="bottom" name="C7" pcbX={-7.37} pcbY={12.2} pcbRotation={-90} schX={-3.97} schY={1.7} schRotation={-90} connections={{ pin1: "net.P3V3", pin2: "net.GND" }} />
			<capacitor {...cap1u50v} layer="bottom" name="C8" pcbX={-5.33} pcbY={12.22} pcbRotation={-90} schX={-4.62} schY={0.2} schRotation={-90} connections={{ pin1: "net.EN", pin2: "net.GND" }} />
			<crystal {...crystal32k} layer="bottom" name="Y1" pcbX={0.76} pcbY={13.35} pcbRotation={180} schX={-3.81} schY={-2.8} frequency="32.768kHz" loadCapacitance="12.5pF" pinVariant="two_pin" connections={{ pin1: "net.XTAL_32K_P", pin2: "net.XTAL_32K_N" }} />
			<capacitor {...cap20p50v} layer="bottom" name="C42" pcbX={-1.4} pcbY={11.06} schX={-5.98} schY={-1.6} schRotation={-90} connections={{ pin1: "net.XTAL_32K_P", pin2: "net.GND" }} />
			<capacitor {...cap20p50v} layer="bottom" name="C43" pcbX={2.79} pcbY={11.06} pcbRotation={180} schX={-5.8} schY={-4} schRotation={-90} connections={{ pin1: "net.XTAL_32K_N", pin2: "net.GND" }} />
			<resistor {...res10k_1pct} layer="bottom" name="R7" pcbX={15.49} pcbY={10.79} pcbRotation={-90} schX={4.4} schY={3.6} connections={{ pin1: "net.P3V3", pin2: "net.EN" }} />
			<resistor {...res10k_1pct} layer="bottom" name="R8" pcbX={22.73} pcbY={10.68} pcbRotation={-90} schX={4.4} schY={2.2} connections={{ pin1: "net.P3V3", pin2: "net.BOOT" }} />
			{/* IO45/IO46 keep their strap defaults (VDD_SPI 3.3 V, no ROM-log gating) via external pulldowns. */}
			<resistor {...res10k_1pct} layer="bottom" name="R12" pcbX={22.73} pcbY={15.13} pcbRotation={-90} schX={2.8} schY={-2.6} schRotation={-90} connections={{ pin1: "net.IO45", pin2: "net.GND" }} />
			<resistor {...res10k_1pct} layer="bottom" name="R13" pcbX={15.49} pcbY={15.11} pcbRotation={-90} schX={-2.8} schY={-1.2} schRotation={-90} connections={{ pin1: "net.IO46", pin2: "net.GND" }} />
			<pushbutton {...switchTs1088} layer="bottom" name="SW1" pcbX={19.18} pcbY={13.86} pcbRotation={-90} schX={4.4} schY={0.6} connections={{ pin1: "net.EN", pin2: "net.GND" }} />
			<pushbutton {...switchTs1088} layer="bottom" name="SW2" pcbX={26.29} pcbY={13.86} pcbRotation={-90} schX={4.4} schY={-1} connections={{ pin1: "net.BOOT", pin2: "net.GND" }} />
		</group>
		<group
			name="sdNand"
			schTitle="SD NAND 128MB (MKDV1GCL-ABF)"
			schX="-10"
			schY="6"
			schSheetName={SHEET}
			pcbX={-7.67}
			pcbY={-22.05}
			pcbPositionMode="relative_to_board_anchor"
			schMaxTraceDistance="0.1"
		>
			<schematicbox
				{...sdBox}
				title="SD NAND 128MB (MKDV1GCL-ABF)"
				titleInside
				titleAlignment="top_left"
				titleFontSize={0.22}
				titleColor="#006464"
				strokeStyle="dashed"
			/>
			<Description text="Non-volatile storage for logs, images and configuration; 1-bit SD mode." box={sdBox} />
			{/* SD NAND on SDMMC 1-bit: CLK=IO21, CMD=IO47, D0=IO48, DAT1..3 pulled up only. */}
			<chip {...sdNand} layer="bottom" name="U15" pcbX={0} pcbY={0} pcbRotation={180} schX={0.0} schY={2.6} pinLabels={{
					pin1: "DAT2",
					pin2: "DAT3",
					pin3: "CLK",
					pin4: "GND",
					pin5: "CMD",
					pin6: "DAT0",
					pin7: "DAT1",
					pin8: "VDD",
				}} connections={{
					DAT2: "net.SD_D2",
					DAT3: "net.SD_D3",
					CLK: "net.SD_CLK_N",
					GND: "net.GND",
					CMD: "net.SD_CMD",
					DAT0: "net.SD_D0",
					DAT1: "net.SD_D1",
					VDD: "net.P3V3",
				}} />
			<resistor {...res10k_1pct} layer="bottom" name="R38" pcbX={6.86} pcbY={2.41} schX={1.5} schY={1.0} schRotation={-90} connections={{ pin1: "net.P3V3", pin2: "net.SD_CMD" }} />
			<resistor {...res10k_1pct} layer="bottom" name="R39" pcbX={-8.64} pcbY={-3.67} pcbRotation={-90} schX={-2.9} schY={-1.6} schRotation={-90} connections={{ pin1: "net.P3V3", pin2: "net.SD_D0" }} />
			<resistor {...res10k_1pct} layer="bottom" name="R40" pcbX={6.86} pcbY={0.25} schX={-1.4} schY={-1.6} schRotation={-90} connections={{ pin1: "net.P3V3", pin2: "net.SD_D1" }} />
			<resistor {...res10k_1pct} layer="bottom" name="R41" pcbX={12.95} pcbY={1.27} pcbRotation={90} schX={0.1} schY={-1.6} schRotation={-90} connections={{ pin1: "net.P3V3", pin2: "net.SD_D2" }} />
			<resistor {...res10k_1pct} layer="bottom" name="R42" pcbX={10.41} pcbY={1.27} pcbRotation={90} schX={1.6} schY={-1.6} schRotation={-90} connections={{ pin1: "net.P3V3", pin2: "net.SD_D3" }} />
			<resistor {...res22_1pct} layer="bottom" name="R43" pcbX={-9.27} pcbY={0} pcbRotation={180} schX={4.4} schY={2.6} schRotation={-90} connections={{ pin1: "net.SD_CLK", pin2: "net.SD_CLK_N" }} />
			<capacitor {...cap4u7_50v} layer="bottom" name="C47" pcbX={7.62} pcbY={-2.16} pcbRotation={180} schX={4.0} schY={0.4} schRotation={-90} connections={{ pin1: "net.P3V3", pin2: "net.GND" }} />
			<capacitor {...cap100n50v} layer="bottom" name="C48" pcbX={7.49} pcbY={-4.7} pcbRotation={180} schX={4.65} schY={-0.7} schRotation={-90} connections={{ pin1: "net.P3V3", pin2: "net.GND" }} />
		</group>
	</>
);
