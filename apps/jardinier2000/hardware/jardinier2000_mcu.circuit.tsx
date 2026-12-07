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
import { res4k7_1pct } from "./parts/res_4k7_1pct";
import { sdNand } from "./parts/sd_nand";
import { switchTs1088 } from "./parts/switch_ts1088";
import { tmp1075 } from "./parts/tmp1075";
import { Description } from "./schematic_description";

const espBox = { schX: -0.75, schY: -0.2, width: 12.8, height: 9.8 };
const tempBox = { schX: -1.105, schY: 1.132, width: 6.41, height: 5.865 };
const sdBox = { schX: 0.125, schY: 0.6, width: 12.55, height: 7.6 };

export const MCU_SHEET_NAME = "MCU / Storage";

const SHEET = MCU_SHEET_NAME;

export const McuSheet = () => (
	<>
		<subcircuit
			name="esp32s3"
			schTitle="ESP32-S3-WROOM-1-N8R2"
			schX="5"
			schY="6"
			schSheetName={SHEET}
			pcbX={16}
			pcbY={5}
			pcbPositionMode="relative_to_board_anchor"
			exposedNets={[
				"EPD_BUSY",
				"EPD_CS",
				"EPD_DC",
				"EPD_DIN",
				"EPD_RST",
				"EPD_SCLK",
				"GND",
				"I2C_SCL",
				"I2C_SDA",
				"P3V3",
				"PORT_PWR_FLT",
				"RS485_DE1",
				"RS485_DE2",
				"RS485_DE3",
				"RS485_DE4",
				"RS485_RE1",
				"RS485_RE2",
				"RS485_RE3",
				"RS485_RE4",
				"RS485_RX",
				"RS485_TX",
				"SD_CLK",
				"SD_CMD",
				"SD_D0",
				"USB_DN",
				"USB_DP",
				"VBUS_PRESENT",
			]}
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
			<chip {...esp32S3Wroom1} layer="bottom" name="U1" schX={0} schY={0} pcbX={17.2} pcbY={0} pcbRotation={270} pcbPositionMode="relative_to_group_anchor" pinLabels={{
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
					IO6: "net.RS485_DE1",
					IO7: "net.RS485_DE2",
					IO15: "net.XTAL_32K_P",
					IO16: "net.XTAL_32K_N",
					IO17: "net.PORT_PWR_FLT",
					IO18: "net.RS485_RE1",
					IO13: "net.RS485_RE2",
					IO39: "net.RS485_RE3",
					IO40: "net.RS485_RE4",
					IO41: "net.RS485_DE3",
					IO42: "net.RS485_DE4",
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
					IO2: "net.I2C_SCL",
					IO1: "net.I2C_SDA",
					IO21: "net.SD_CLK",
					IO47: "net.SD_CMD",
					IO48: "net.SD_D0",
					IO38: "net.VBUS_PRESENT",
					GND_40: "net.GND",
					GND_41: "net.GND",
				}} noConnect={["IO3", "IO35", "IO36", "IO37", "RXD0", "TXD0"]} />
			<capacitor {...cap10u25v} layer="bottom" name="C6" schX={-4.62} schY={3.6} schRotation={-90} connections={{ pin1: "net.P3V3", pin2: "net.GND" }} />
			<capacitor {...cap100n50v} layer="bottom" name="C7" schX={-3.97} schY={2.2} schRotation={-90} connections={{ pin1: "net.P3V3", pin2: "net.GND" }} />
			<capacitor {...cap1u50v} layer="bottom" name="C8" schX={-4.62} schY={0.8} schRotation={-90} connections={{ pin1: "net.EN", pin2: "net.GND" }} />
			<crystal {...crystal32k} layer="bottom" name="Y1" schX={-3.81} schY={-2.8} pcbX={3} pcbY={-5} frequency="32.768kHz" loadCapacitance="12.5pF" pinVariant="two_pin" connections={{ pin1: "net.XTAL_32K_P", pin2: "net.XTAL_32K_N" }} />
			<capacitor {...cap20p50v} layer="bottom" name="C42" schX={-5.98} schY={-1.6} schRotation={-90} connections={{ pin1: "net.XTAL_32K_P", pin2: "net.GND" }} />
			<capacitor {...cap20p50v} layer="bottom" name="C43" schX={-5.8} schY={-4} schRotation={-90} connections={{ pin1: "net.XTAL_32K_N", pin2: "net.GND" }} />
			<resistor {...res10k_1pct} layer="bottom" name="R7" schX={4.4} schY={3.6} connections={{ pin1: "net.P3V3", pin2: "net.EN" }} />
			<resistor {...res10k_1pct} layer="bottom" name="R8" schX={4.4} schY={2.2} connections={{ pin1: "net.P3V3", pin2: "net.BOOT" }} />
			{/* IO45/IO46 keep their strap defaults (VDD_SPI 3.3 V, no ROM-log gating) via external pulldowns. */}
			<resistor {...res10k_1pct} layer="bottom" name="R12" schX={2.8} schY={-2.6} schRotation={-90} connections={{ pin1: "net.IO45", pin2: "net.GND" }} />
			<resistor {...res10k_1pct} layer="bottom" name="R13" schX={-2.8} schY={-1.2} schRotation={-90} connections={{ pin1: "net.IO46", pin2: "net.GND" }} />
			<pushbutton {...switchTs1088} layer="bottom" name="SW1" schX={4.4} schY={0.6} connections={{ pin1: "net.EN", pin2: "net.GND" }} />
			<pushbutton {...switchTs1088} layer="bottom" name="SW2" schX={4.4} schY={-1} connections={{ pin1: "net.BOOT", pin2: "net.GND" }} />
		</subcircuit>
		<subcircuit
			name="temperatureSensor"
			schTitle="TEMPERATURE SENSOR (TMP1075)"
			schX="-10"
			schY="-4"
			schSheetName={SHEET}
			pcbX={18}
			pcbY={-8}
			pcbPositionMode="relative_to_board_anchor"
			exposedNets={["GND", "I2C_SCL", "I2C_SDA", "P3V3"]}
		>
			<schematicbox
				{...tempBox}
				title="TEMPERATURE SENSOR (TMP1075)"
				titleInside
				titleAlignment="top_left"
				titleFontSize={0.22}
				titleColor="#006464"
				strokeStyle="dashed"
			/>
			<Description text="Local board temperature, not ambient." box={tempBox} />
			{/* TEMPERATURE SENSOR (TMP1075) */}
			<chip {...tmp1075} layer="bottom" name="U13" schX={0.51} schY={0} pinLabels={{
					pin1: "SDA",
					pin2: "SCL",
					pin3: "ALERT",
					pin4: "GND",
					pin5: "A2",
					pin6: "A1",
					pin7: "A0",
					pin8: "VPLUS",
				}} connections={{
					SDA: "net.I2C_SDA",
					SCL: "net.I2C_SCL",
					GND: "net.GND",
					A2: "net.GND",
					A1: "net.GND",
					A0: "net.GND",
					VPLUS: "net.P3V3",
				}} noConnect={["ALERT"]} />
			<resistor {...res4k7_1pct} layer="bottom" name="R34" schRotation={-90} schX={0.62} schY={2.44} connections={{ pin1: "net.P3V3", pin2: "net.I2C_SDA" }} />
			<resistor {...res4k7_1pct} layer="bottom" name="R35" schRotation={-90} schX={-2.44} schY={2.44} connections={{ pin1: "net.P3V3", pin2: "net.I2C_SCL" }} />
			<capacitor {...cap100n50v} layer="bottom" name="C41" schRotation={-90} schX={-3.21} schY={0.48} connections={{ pin1: "net.P3V3", pin2: "net.GND" }} />
		</subcircuit>
		<subcircuit
			name="sdNand"
			schTitle="SD NAND 128MB (MKDV1GCL-ABF)"
			schX="-10"
			schY="6"
			schSheetName={SHEET}
			pcbX={15}
			pcbY={-23}
			pcbPositionMode="relative_to_board_anchor"
			exposedNets={["GND", "P3V3", "SD_CLK", "SD_CMD", "SD_D0"]}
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
			<chip {...sdNand} layer="bottom" name="U15" schX={0.0} schY={2.6} pinLabels={{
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
			<resistor {...res10k_1pct} layer="bottom" name="R38" pcbX={0} pcbY={-6} schX={-4.4} schY={-1.6} schRotation={-90} connections={{ pin1: "net.P3V3", pin2: "net.SD_CMD" }} />
			<resistor {...res10k_1pct} layer="bottom" name="R39" pcbX={3} pcbY={-6} schX={-2.9} schY={-1.6} schRotation={-90} connections={{ pin1: "net.P3V3", pin2: "net.SD_D0" }} />
			<resistor {...res10k_1pct} layer="bottom" name="R40" schX={-1.4} schY={-1.6} schRotation={-90} connections={{ pin1: "net.P3V3", pin2: "net.SD_D1" }} />
			<resistor {...res10k_1pct} layer="bottom" name="R41" schX={0.1} schY={-1.6} schRotation={-90} connections={{ pin1: "net.P3V3", pin2: "net.SD_D2" }} />
			<resistor {...res10k_1pct} layer="bottom" name="R42" schX={1.6} schY={-1.6} schRotation={-90} connections={{ pin1: "net.P3V3", pin2: "net.SD_D3" }} />
			<resistor {...res22_1pct} layer="bottom" name="R43" schX={4.4} schY={2.6} schRotation={-90} connections={{ pin1: "net.SD_CLK", pin2: "net.SD_CLK_N" }} />
			<capacitor {...cap4u7_50v} layer="bottom" name="C47" schX={4.0} schY={0.4} schRotation={-90} connections={{ pin1: "net.P3V3", pin2: "net.GND" }} />
			<capacitor {...cap100n50v} layer="bottom" name="C48" schX={4.65} schY={-0.7} schRotation={-90} connections={{ pin1: "net.P3V3", pin2: "net.GND" }} />
		</subcircuit>
	</>
);
