// Board source of truth (the KiCad sheets are no longer kept in sync).
// Subcircuits mirror the dashed functional boxes of the schematic.
// Schematic + PCB placement port: the board is 100 x 60 mm, 2 layers.
// Routing is disabled until the placement is finalized.
// schX/schY use tscircuit schematic units (1 unit ~= 9.24 mm).
// PCB coordinates are in mm, relative to the board center (0, 0).

import { EpaperSheet } from "./jardinier2000_epaper.circuit";
import { Rs485Port, RxCombiner } from "./jardinier2000_rs485.circuit";
import { PARTS } from "./jardinier2000_parts";

const SHEET = "Main";
const SHEET_RS485 = "RS-485 HUB (4 PORTS)";
const SHEET_EPAPER = '3.97" E-PAPER (SSD1677)';

export default () => (
	<board width="100mm" height="60mm" routingDisabled>
		<schematicsheet name={SHEET} displayName="Main" sheetSize="ANSI_B" />
		<schematicsheet name={SHEET_RS485} displayName="RS-485 HUB (4 PORTS)" sheetSize="ANSI_B" />
		<schematicsheet name={SHEET_EPAPER} displayName='3.97" E-PAPER (SSD1677)' sheetSize="ANSI_B" />
		{/* Cross-subcircuit nets */}
		<net name="EPD_BUSY" />
		<net name="EPD_BUSY_P" />
		<net name="EPD_CS" />
		<net name="EPD_CS_P" />
		<net name="EPD_DC" />
		<net name="EPD_DC_P" />
		<net name="EPD_DIN" />
		<net name="EPD_DIN_P" />
		<net name="EPD_PWR" />
		<net name="EPD_RST" />
		<net name="EPD_RST_P" />
		<net name="EPD_SCLK" />
		<net name="EPD_SCLK_P" />
		<net name="GDR" />
		<net name="GND" isGroundNet />
		<net name="I2C_SCL" />
		<net name="I2C_SDA" />
		<net name="P3V3" isPowerNet />
		<net name="PORT_5V" isPowerNet />
		<net name="PORT_PWR_FLT" />
		<net name="RESE" />
		<net name="RS485_A1" />
		<net name="RS485_A2" />
		<net name="RS485_A3" />
		<net name="RS485_A4" />
		<net name="RS485_B1" />
		<net name="RS485_B2" />
		<net name="RS485_B3" />
		<net name="RS485_B4" />
		<net name="RS485_DE1" />
		<net name="RS485_DE2" />
		<net name="RS485_DE3" />
		<net name="RS485_DE4" />
		<net name="RS485_RO1" />
		<net name="RS485_RO2" />
		<net name="RS485_RO3" />
		<net name="RS485_RO4" />
		<net name="RS485_RX" />
		<net name="RS485_RX_EN" />
		<net name="RS485_TX" />
		<net name="SD_CLK" />
		<net name="SD_CMD" />
		<net name="SD_D0" />
		<net name="USB_DN" />
		<net name="USB_DP" />
		<net name="VBUS" isPowerNet />
		<net name="VCC_INT" />
		<net name="VGH" />
		<net name="VGL" />
		<subcircuit
			name="usbCInput"
			schTitle="USB-C INPUT / ESD / FUSE"
			schX="-14"
			schY="7"
			schSheetName={SHEET}
			exposedNets={["GND", "USB_DN", "USB_DP", "VBUS"]}
		>
			<schematicbox
				schX={0.91}
				schY={2.83}
				width={9.23}
				height={8.86}
				title="USB-C INPUT / ESD / FUSE"
				titleInside
				titleAlignment="top_left"
				titleFontSize={0.22}
				titleColor="#006464"
				strokeStyle="dashed"
			/>
			{/* USB-C INPUT / ESD / FUSE */}
			<chip
				name="J1"
				supplierPartNumbers={PARTS.usbC}
				footprint="kicad:Connector_USB/USB_C_Receptacle_HRO_TYPE-C-31-M-12"
				manufacturerPartNumber="TYPE-C-31-M-12"
				pcbX={46}
				pcbY={17.5}
				pcbRotation={270}
				pcbPositionMode="relative_to_board_anchor"
				pinLabels={{
					pin1: "GND_A1",
					pin2: "VBUS_A4",
					pin3: "CC1",
					pin4: "USB_DP_A6",
					pin5: "USB_DN_A7",
					pin6: "SBU1",
					pin7: "VBUS_A9",
					pin8: "GND_A12",
					pin9: "GND_B1",
					pin10: "VBUS_B4",
					pin11: "CC2",
					pin12: "USB_DP_B6",
					pin13: "USB_DN_B7",
					pin14: "SBU2",
					pin15: "VBUS_B9",
					pin16: "GND_B12",
					pin17: "SHIELD1",
					pin18: "SHIELD2",
					pin19: "SHIELD3",
					pin20: "SHIELD4",
				}}
				connections={{
					GND_A1: "net.GND",
					GND_A12: "net.GND",
					VBUS_A4: "net.VBUS_C",
					CC1: "net.CC1",
					USB_DP_A6: "net.USB_DP_C",
					USB_DN_A7: "net.USB_DN_C",
					VBUS_A9: "net.VBUS_C",
					GND_B1: "net.GND",
					GND_B12: "net.GND",
					VBUS_B4: "net.VBUS_C",
					CC2: "net.CC2",
					USB_DP_B6: "net.USB_DP_C",
					USB_DN_B7: "net.USB_DN_C",
					VBUS_B9: "net.VBUS_C",
					SHIELD1: "net.GND",
					SHIELD2: "net.GND",
					SHIELD3: "net.GND",
					SHIELD4: "net.GND",
				}}
				noConnect={["SBU1", "SBU2"]}
			/>
			<fuse
				name="F1"
				manufacturerPartNumber="2920L400/24GR"
				supplierPartNumbers={PARTS.fuse}
				currentRating="4A"
				voltageRating="15V"
				footprint="kicad:Fuse/Fuse_2920_7451Metric"
				connections={{ pin1: "net.VBUS_C", pin2: "net.VBUS" }}
			/>
			<chip
				name="U3"
				supplierPartNumbers={PARTS.usblc6}
				footprint="kicad:Package_TO_SOT_SMD/SOT-23-6"
				manufacturerPartNumber="USBLC6-2SC6"
				pinLabels={{
					pin1: "IO1_1",
					pin2: "GND",
					pin3: "IO2_3",
					pin4: "IO2_4",
					pin5: "VBUS",
					pin6: "IO1_6",
				}}
				connections={{
					IO1_1: "net.USB_DP_C",
					GND: "net.GND",
					IO2_3: "net.USB_DN_C",
					IO2_4: "net.USB_DN_ESD",
					VBUS: "net.VBUS_C",
					IO1_6: "net.USB_DP_ESD",
				}}
			/>
			<resistor
				name="R3"
				supplierPartNumbers={PARTS.r5k1}
				resistance="5.1k"
				footprint="kicad:Resistor_SMD/R_0805_2012Metric"
				connections={{ pin1: "net.CC1", pin2: "net.GND" }}
			/>
			<resistor
				name="R4"
				supplierPartNumbers={PARTS.r5k1}
				resistance="5.1k"
				footprint="kicad:Resistor_SMD/R_0805_2012Metric"
				connections={{ pin1: "net.CC2", pin2: "net.GND" }}
			/>
			<resistor
				name="R5"
				supplierPartNumbers={PARTS.r22}
				resistance="22R"
				footprint="kicad:Resistor_SMD/R_0805_2012Metric"
				connections={{ pin1: "net.USB_DP_ESD", pin2: "net.USB_DP" }}
			/>
			<resistor
				name="R6"
				supplierPartNumbers={PARTS.r22}
				resistance="22R"
				footprint="kicad:Resistor_SMD/R_0805_2012Metric"
				connections={{ pin1: "net.USB_DN_ESD", pin2: "net.USB_DN" }}
			/>
			<capacitor
				name="C1"
				supplierPartNumbers={PARTS.c22u}
				capacitance="22uF"
				footprint="kicad:Capacitor_SMD/C_0805_2012Metric"
				connections={{ pin1: "net.VBUS", pin2: "net.GND" }}
			/>
			<capacitor
				name="C2"
				supplierPartNumbers={PARTS.c100n}
				capacitance="100nF"
				footprint="kicad:Capacitor_SMD/C_0805_2012Metric"
				connections={{ pin1: "net.VBUS", pin2: "net.GND" }}
			/>
		</subcircuit>
		<subcircuit
			name="buckBoost"
			schTitle="3.3V BUCK-BOOST (TPS631000)"
			schX="-4"
			schY="7"
			schSheetName={SHEET}
			exposedNets={["GND", "P3V3", "VBUS"]}
		>
			<schematicbox
				schX={1.16}
				schY={1.67}
				width={10.15}
				height={5.33}
				title="3.3V BUCK-BOOST (TPS631000)"
				titleInside
				titleAlignment="top_left"
				titleFontSize={0.22}
				titleColor="#006464"
				strokeStyle="dashed"
			/>
			{/* 3.3V BUCK-BOOST (TPS631000) */}
			<chip
				name="U2"
				supplierPartNumbers={PARTS.tps631000}
				footprint="kicad:Package_TO_SOT_SMD/SOT-583-8"
				manufacturerPartNumber="TPS631000DRLR"
				pinLabels={{
					pin1: "VOUT",
					pin2: "LX2",
					pin3: "LX1",
					pin4: "VIN",
					pin5: "EN",
					pin6: "MODE",
					pin7: "GND",
					pin8: "FB",
				}}
				connections={{
					VOUT: "net.P3V3",
					LX2: "net.LX2",
					LX1: "net.LX1",
					VIN: "net.VBUS",
					EN: "net.VBUS",
					MODE: "net.GND",
					GND: "net.GND",
					FB: "net.FB",
				}}
			/>
			<inductor
				name="L1"
				supplierPartNumbers={PARTS.l1u}
				inductance="1uH"
				footprint="kicad:Inductor_SMD/L_1210_3225Metric"
				connections={{ pin1: "net.LX2", pin2: "net.LX1" }}
			/>
			<resistor
				name="R1"
				supplierPartNumbers={PARTS.r560k}
				resistance="560k"
				footprint="kicad:Resistor_SMD/R_0805_2012Metric"
				connections={{ pin1: "net.P3V3", pin2: "net.FB" }}
			/>
			<resistor
				name="R2"
				supplierPartNumbers={PARTS.r100k}
				resistance="100k"
				footprint="kicad:Resistor_SMD/R_0805_2012Metric"
				connections={{ pin1: "net.FB", pin2: "net.GND" }}
			/>
			<capacitor
				name="C3"
				supplierPartNumbers={PARTS.c22u}
				capacitance="22uF"
				footprint="kicad:Capacitor_SMD/C_0805_2012Metric"
				connections={{ pin1: "net.P3V3", pin2: "net.GND" }}
			/>
			<capacitor
				name="C4"
				supplierPartNumbers={PARTS.c22u}
				capacitance="22uF"
				footprint="kicad:Capacitor_SMD/C_0805_2012Metric"
				connections={{ pin1: "net.P3V3", pin2: "net.GND" }}
			/>
			<capacitor
				name="C5"
				supplierPartNumbers={PARTS.c100n}
				capacitance="100nF"
				footprint="kicad:Capacitor_SMD/C_0805_2012Metric"
				connections={{ pin1: "net.P3V3", pin2: "net.GND" }}
			/>
			<capacitor
				name="C9"
				supplierPartNumbers={PARTS.c10p}
				capacitance="10pF"
				footprint="kicad:Capacitor_SMD/C_0805_2012Metric"
				connections={{ pin1: "net.P3V3", pin2: "net.FB" }}
			/>
			<capacitor
				name="C10"
				supplierPartNumbers={PARTS.c22u}
				capacitance="22uF"
				footprint="kicad:Capacitor_SMD/C_0805_2012Metric"
				connections={{ pin1: "net.P3V3", pin2: "net.GND" }}
			/>
		</subcircuit>
		<subcircuit
			name="portPowerBudget"
			schTitle="PORT 5V SWITCH (CH217)"
			schX="-14"
			schY="-4"
			schSheetName={SHEET}
			exposedNets={["GND", "P3V3", "PORT_5V", "PORT_PWR_FLT", "VBUS"]}
		>
			<schematicbox
				schX={0.91}
				schY={1.67}
				width={9.23}
				height={5.33}
				title="PORT 5V SWITCH (CH217)"
				titleInside
				titleAlignment="top_left"
				titleFontSize={0.22}
				titleColor="#006464"
				strokeStyle="dashed"
			/>
			{/* PORT 5V SWITCH (CH217) */}
			<chip
				name="U14"
				supplierPartNumbers={PARTS.ch217}
				footprint="kicad:Package_TO_SOT_SMD/SOT-23-6"
				manufacturerPartNumber="CH217K"
				pinLabels={{
					pin1: "VOUT",
					pin2: "GND",
					pin3: "FLAG_N",
					pin4: "EN_N",
					pin5: "ISET",
					pin6: "VIN",
				}}
				connections={{
					VOUT: "net.PORT_5V",
					GND: "net.GND",
					EN_N: "net.GND",
					FLAG_N: "net.PORT_PWR_FLT",
					ISET: "net.CH217_ISET",
					VIN: "net.VBUS",
				}}
			/>
			<resistor
				name="R36"
				supplierPartNumbers={PARTS.r40k2}
				resistance="40.2k"
				footprint="kicad:Resistor_SMD/R_0805_2012Metric"
				schRotation={-90}
				connections={{ pin1: "net.CH217_ISET", pin2: "net.GND" }}
			/>
			<resistor
				name="R37"
				supplierPartNumbers={PARTS.r100k}
				resistance="100k"
				footprint="kicad:Resistor_SMD/R_0805_2012Metric"
				schRotation={90}
				connections={{ pin1: "net.PORT_PWR_FLT", pin2: "net.P3V3" }}
			/>
			<capacitor
				name="C44"
				supplierPartNumbers={PARTS.c10u}
				capacitance="10uF"
				footprint="kicad:Capacitor_SMD/C_0805_2012Metric"
				schRotation={-90}
				connections={{ pin1: "net.VBUS", pin2: "net.GND" }}
			/>
			<capacitor
				name="C45"
				supplierPartNumbers={PARTS.c10u}
				capacitance="10uF"
				footprint="kicad:Capacitor_SMD/C_0805_2012Metric"
				schRotation={-90}
				connections={{ pin1: "net.PORT_5V", pin2: "net.GND" }}
			/>
			<capacitor
				name="C46"
				supplierPartNumbers={PARTS.c100n}
				capacitance="100nF"
				footprint="kicad:Capacitor_SMD/C_0805_2012Metric"
				schRotation={-90}
				connections={{ pin1: "net.PORT_PWR_FLT", pin2: "net.GND" }}
			/>
		</subcircuit>
		<subcircuit
			name="esp32s3"
			schTitle="ESP32-S3-WROOM-1-N8R2"
			schX="9"
			schY="7"
			schSheetName={SHEET}
			exposedNets={[
				"EPD_BUSY",
				"EPD_CS",
				"EPD_DC",
				"EPD_DIN",
				"EPD_PWR",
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
				"RS485_RX",
				"RS485_RX_EN",
				"RS485_TX",
				"SD_CLK",
				"SD_CMD",
				"SD_D0",
				"USB_DN",
				"USB_DP",
			]}
		>
			<schematicbox
				schX={-0.5}
				schY={0.13}
				width={11.92}
				height={9.28}
				title="ESP32-S3-WROOM-1-N8R2"
				titleInside
				titleAlignment="top_left"
				titleFontSize={0.22}
				titleColor="#006464"
				strokeStyle="dashed"
			/>
			{/* ESP32-S3-WROOM-1-N8R2 */}
			<chip
				name="U1"
				supplierPartNumbers={PARTS.esp32}
				footprint="kicad:RF_Module/ESP32-S3-WROOM-1"
				manufacturerPartNumber="ESP32-S3-WROOM-1-N8R2"
				pcbX={37.075}
				pcbY={-9.5}
				pcbRotation={90}
				pcbPositionMode="relative_to_board_anchor"
				pinLabels={{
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
					pin42: "GND_42",
					pin43: "GND_43",
					pin44: "GND_44",
					pin45: "GND_45",
					pin46: "GND_46",
					pin47: "GND_47",
					pin48: "GND_48",
					pin49: "GND_49",
					pin50: "GND_50",
					pin51: "GND_51",
					pin52: "GND_52",
					pin53: "GND_53",
				}}
				connections={{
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
					IO18: "net.RS485_RX_EN",
					IO8: "net.EPD_RST",
					USB_DM: "net.USB_DN",
					USB_DP: "net.USB_DP",
					IO3: "net.IO3",
					IO46: "net.RS485_DE4",
					IO9: "net.EPD_DC",
					IO10: "net.EPD_CS",
					IO11: "net.EPD_DIN",
					IO12: "net.EPD_SCLK",
					IO13: "net.EPD_PWR",
					IO14: "net.EPD_BUSY",
					IO45: "net.RS485_DE3",
					IO0: "net.BOOT",
					IO2: "net.I2C_SCL",
					IO1: "net.I2C_SDA",
					IO21: "net.SD_CLK",
					IO47: "net.SD_CMD",
					IO48: "net.SD_D0",
					GND_40: "net.GND",
					GND_41: "net.GND",
					GND_42: "net.GND",
					GND_43: "net.GND",
					GND_44: "net.GND",
					GND_45: "net.GND",
					GND_46: "net.GND",
					GND_47: "net.GND",
					GND_48: "net.GND",
					GND_49: "net.GND",
					GND_50: "net.GND",
					GND_51: "net.GND",
					GND_52: "net.GND",
					GND_53: "net.GND",
				}}
				noConnect={["IO35", "IO36", "IO37", "IO41", "IO42", "RXD0", "TXD0"]}
			/>
			<capacitor
				name="C6"
				supplierPartNumbers={PARTS.c10u}
				capacitance="10uF"
				footprint="kicad:Capacitor_SMD/C_0805_2012Metric"
				connections={{ pin1: "net.P3V3", pin2: "net.GND" }}
			/>
			<capacitor
				name="C7"
				supplierPartNumbers={PARTS.c100n}
				capacitance="100nF"
				footprint="kicad:Capacitor_SMD/C_0805_2012Metric"
				connections={{ pin1: "net.P3V3", pin2: "net.GND" }}
			/>
			<capacitor
				name="C8"
				supplierPartNumbers={PARTS.c1u}
				capacitance="1uF"
				footprint="kicad:Capacitor_SMD/C_0805_2012Metric"
				connections={{ pin1: "net.EN", pin2: "net.GND" }}
			/>
			<crystal
				name="Y1"
				supplierPartNumbers={PARTS.xtal32k}
				manufacturerPartNumber="Q13FC13500004"
				footprint="kicad:Crystal/Crystal_SMD_3215-2Pin_3.2x1.5mm"
				frequency="32.768kHz"
				loadCapacitance="12.5pF"
				pinVariant="two_pin"
				connections={{ pin1: "net.XTAL_32K_P", pin2: "net.XTAL_32K_N" }}
			/>
			<capacitor
				name="C42"
				supplierPartNumbers={PARTS.c18p}
				capacitance="18pF"
				footprint="kicad:Capacitor_SMD/C_0805_2012Metric"
				connections={{ pin1: "net.XTAL_32K_P", pin2: "net.GND" }}
			/>
			<capacitor
				name="C43"
				supplierPartNumbers={PARTS.c18p}
				capacitance="18pF"
				footprint="kicad:Capacitor_SMD/C_0805_2012Metric"
				connections={{ pin1: "net.XTAL_32K_N", pin2: "net.GND" }}
			/>
			<resistor
				name="R7"
				supplierPartNumbers={PARTS.r10k}
				resistance="10k"
				footprint="kicad:Resistor_SMD/R_0805_2012Metric"
				connections={{ pin1: "net.P3V3", pin2: "net.EN" }}
			/>
			<resistor
				name="R8"
				supplierPartNumbers={PARTS.r10k}
				resistance="10k"
				footprint="kicad:Resistor_SMD/R_0805_2012Metric"
				connections={{ pin1: "net.P3V3", pin2: "net.BOOT" }}
			/>
			<resistor
				name="R9"
				supplierPartNumbers={PARTS.r10k}
				resistance="10k"
				footprint="kicad:Resistor_SMD/R_0805_2012Metric"
				connections={{ pin1: "net.RS485_DE3", pin2: "net.GND" }}
			/>
			<resistor
				name="R10"
				supplierPartNumbers={PARTS.r10k}
				resistance="10k"
				footprint="kicad:Resistor_SMD/R_0805_2012Metric"
				connections={{ pin1: "net.RS485_DE4", pin2: "net.GND" }}
			/>
			<resistor
				name="R11"
				supplierPartNumbers={PARTS.r10k}
				resistance="10k"
				footprint="kicad:Resistor_SMD/R_0805_2012Metric"
				connections={{ pin1: "net.IO3", pin2: "net.GND" }}
			/>
			<pushbutton
				name="SW1"
				manufacturerPartNumber="TS-1088-AR02016"
				supplierPartNumbers={PARTS.switch}
				footprint="smdpads2_p4.3698mm_pw1.23mm_ph1.86mm_cyw6.0998mm_cyh3.4mm"
				connections={{ pin1: "net.EN", pin2: "net.GND" }}
			/>
			<pushbutton
				name="SW2"
				manufacturerPartNumber="TS-1088-AR02016"
				supplierPartNumbers={PARTS.switch}
				footprint="smdpads2_p4.3698mm_pw1.23mm_ph1.86mm_cyw6.0998mm_cyh3.4mm"
				connections={{ pin1: "net.BOOT", pin2: "net.GND" }}
			/>
		</subcircuit>
		<subcircuit
			name="temperatureSensor"
			schTitle="TEMPERATURE SENSOR (TMP1075)"
			schX="9"
			schY="-5"
			schSheetName={SHEET}
			exposedNets={["GND", "I2C_SCL", "I2C_SDA", "P3V3"]}
		>
			<schematicbox
				schX={-1.10}
				schY={1.43}
				width={4.81}
				height={4.86}
				title="TEMPERATURE SENSOR (TMP1075)"
				titleInside
				titleAlignment="top_left"
				titleFontSize={0.22}
				titleColor="#006464"
				strokeStyle="dashed"
			/>
			{/* TEMPERATURE SENSOR (TMP1075) */}
			<chip
				name="U13"
				supplierPartNumbers={PARTS.tmp1075}
				footprint="kicad:Package_SO/VSSOP-8_3x3mm_P0.65mm"
				manufacturerPartNumber="TMP1075DGK"
				pinLabels={{
					pin1: "SDA",
					pin2: "SCL",
					pin3: "ALERT",
					pin4: "GND",
					pin5: "A2",
					pin6: "A1",
					pin7: "A0",
					pin8: "VPLUS",
				}}
				connections={{
					SDA: "net.I2C_SDA",
					SCL: "net.I2C_SCL",
					GND: "net.GND",
					A2: "net.GND",
					A1: "net.GND",
					A0: "net.GND",
					VPLUS: "net.P3V3",
				}}
				noConnect={["ALERT"]}
			/>
			<resistor
				name="R34"
				supplierPartNumbers={PARTS.r4k7}
				resistance="4.7k"
				footprint="kicad:Resistor_SMD/R_0805_2012Metric"
				connections={{ pin1: "net.P3V3", pin2: "net.I2C_SDA" }}
			/>
			<resistor
				name="R35"
				supplierPartNumbers={PARTS.r4k7}
				resistance="4.7k"
				footprint="kicad:Resistor_SMD/R_0805_2012Metric"
				connections={{ pin1: "net.P3V3", pin2: "net.I2C_SCL" }}
			/>
			<capacitor
				name="C41"
				supplierPartNumbers={PARTS.c100n}
				capacitance="100nF"
				footprint="kicad:Capacitor_SMD/C_0805_2012Metric"
				connections={{ pin1: "net.P3V3", pin2: "net.GND" }}
			/>
		</subcircuit>
		<subcircuit
			name="sdNand"
			schTitle="SD NAND 128MB (MKDV1GCL-ABF)"
			schX="-2.5"
			schY="-4.5"
			schSheetName={SHEET}
			exposedNets={["GND", "P3V3", "SD_CLK", "SD_CMD", "SD_D0"]}
		>
			<schematicbox
				schX={0.0}
				schY={0.0}
				width={12.0}
				height={8.5}
				title="SD NAND 128MB (MKDV1GCL-ABF)"
				titleInside
				titleAlignment="top_left"
				titleFontSize={0.22}
				titleColor="#006464"
				strokeStyle="dashed"
			/>
			{/* SD NAND on SDMMC 1-bit: CLK=IO21, CMD=IO47, D0=IO48, DAT1..3 pulled up only. */}
			<chip
				name="U15"
				schX={0.0}
				schY={2.6}
				supplierPartNumbers={PARTS.sdnand}
				footprint="lga8_grid4x0_p1.27mm_w7.85mm_pw0.7mm_pl1mm"
				manufacturerPartNumber="MKDV1GCL-ABF"
				pinLabels={{
					pin1: "DAT2",
					pin2: "DAT3",
					pin3: "CLK",
					pin4: "GND",
					pin5: "CMD",
					pin6: "DAT0",
					pin7: "DAT1",
					pin8: "VDD",
				}}
				connections={{
					DAT2: "net.SD_D2",
					DAT3: "net.SD_D3",
					CLK: "net.SD_CLK_N",
					GND: "net.GND",
					CMD: "net.SD_CMD",
					DAT0: "net.SD_D0",
					DAT1: "net.SD_D1",
					VDD: "net.P3V3",
				}}
			/>
			<resistor
				name="R38"
				supplierPartNumbers={PARTS.r10k}
				resistance="10k"
				footprint="kicad:Resistor_SMD/R_0805_2012Metric"
				schX={-4.4}
				schY={-1.6}
				schRotation={-90}
				connections={{ pin1: "net.P3V3", pin2: "net.SD_CMD" }}
			/>
			<resistor
				name="R39"
				supplierPartNumbers={PARTS.r10k}
				resistance="10k"
				footprint="kicad:Resistor_SMD/R_0805_2012Metric"
				schX={-2.9}
				schY={-1.6}
				schRotation={-90}
				connections={{ pin1: "net.P3V3", pin2: "net.SD_D0" }}
			/>
			<resistor
				name="R40"
				supplierPartNumbers={PARTS.r10k}
				resistance="10k"
				footprint="kicad:Resistor_SMD/R_0805_2012Metric"
				schX={-1.4}
				schY={-1.6}
				schRotation={-90}
				connections={{ pin1: "net.P3V3", pin2: "net.SD_D1" }}
			/>
			<resistor
				name="R41"
				supplierPartNumbers={PARTS.r10k}
				resistance="10k"
				footprint="kicad:Resistor_SMD/R_0805_2012Metric"
				schX={0.1}
				schY={-1.6}
				schRotation={-90}
				connections={{ pin1: "net.P3V3", pin2: "net.SD_D2" }}
			/>
			<resistor
				name="R42"
				supplierPartNumbers={PARTS.r10k}
				resistance="10k"
				footprint="kicad:Resistor_SMD/R_0805_2012Metric"
				schX={1.6}
				schY={-1.6}
				schRotation={-90}
				connections={{ pin1: "net.P3V3", pin2: "net.SD_D3" }}
			/>
			<resistor
				name="R43"
				supplierPartNumbers={PARTS.r22}
				resistance="22R"
				footprint="kicad:Resistor_SMD/R_0805_2012Metric"
				schX={4.4}
				schY={2.6}
				schRotation={-90}
				connections={{ pin1: "net.SD_CLK", pin2: "net.SD_CLK_N" }}
			/>
			<capacitor
				name="C47"
				supplierPartNumbers={PARTS.c4u7}
				capacitance="4.7uF"
				footprint="kicad:Capacitor_SMD/C_0805_2012Metric"
				schX={4.0}
				schY={0.4}
				schRotation={-90}
				connections={{ pin1: "net.P3V3", pin2: "net.GND" }}
			/>
			<capacitor
				name="C48"
				supplierPartNumbers={PARTS.c100n}
				capacitance="100nF"
				footprint="kicad:Capacitor_SMD/C_0805_2012Metric"
				schX={4.65}
				schY={-0.7}
				schRotation={-90}
				connections={{ pin1: "net.P3V3", pin2: "net.GND" }}
			/>
		</subcircuit>
		<Rs485Port index={1} name="port1" schX={-10} schY={7} />
		<Rs485Port index={2} name="port2" schX={2} schY={7} />
		<Rs485Port index={3} name="port3" schX={-10} schY={-3} />
		<Rs485Port index={4} name="port4" schX={2} schY={-3} />
		{/* Angled M8 sockets: the bodies overhang the board edge so the barrels reach the enclosure panel. */}
		{[
			{ index: 1, schX: -10, schY: 7 },
			{ index: 2, schX: 2, schY: 7 },
			{ index: 3, schX: -10, schY: -3 },
			{ index: 4, schX: 2, schY: -3 },
		].map(({ index, schX, schY }) => (
			<connector
				key={`J${1 + index}`}
				name={`J${1 + index}`}
				supplierPartNumbers={PARTS.portConn}
				manufacturerPartNumber="M8-S4A-GPL M10-JD"
				schSheetName={SHEET_RS485}
				schX={schX + 5}
				schY={schY - 4}
				pcbX={20 * index - 50}
				pcbY={27.0}
				pcbRotation={180}
				pcbPositionMode="relative_to_board_anchor"
				allowOffBoard
				pinLabels={{
					pin1: "P5V",
					pin2: "A",
					pin3: "PGND",
					pin4: "B",
				}}
				connections={{
					P5V: "net.PORT_5V",
					A: `net.RS485_A${index}`,
					PGND: "net.GND",
					B: `net.RS485_B${index}`,
				}}
				footprint={
					<footprint insertionDirection="from_bottom">
						{/* Pin diamond and slot positions from the EasyEDA package SMA-TH_M8-S4A-GPL-M10-JD. */}
						<platedhole
							shape="circle"
							pcbX={-1.75}
							pcbY={-0.975}
							holeDiameter={1.2}
							outerDiameter={1.6}
							portHints={["pin1"]}
						/>
						<platedhole
							shape="circle"
							pcbX={-1.075}
							pcbY={0.975}
							holeDiameter={1.2}
							outerDiameter={1.6}
							portHints={["pin2"]}
						/>
						<platedhole
							shape="circle"
							pcbX={1.75}
							pcbY={-0.975}
							holeDiameter={1.2}
							outerDiameter={1.6}
							portHints={["pin3"]}
						/>
						<platedhole
							shape="circle"
							pcbX={1.075}
							pcbY={0.975}
							holeDiameter={1.2}
							outerDiameter={1.6}
							portHints={["pin4"]}
						/>
						{/* Shell solder tabs, mechanically isolated. */}
						<platedhole
							shape="oval"
							pcbX={-6.25}
							pcbY={-0.475}
							holeWidth={0.7}
							holeHeight={3.1}
							outerWidth={1}
							outerHeight={4}
						/>
						<platedhole
							shape="oval"
							pcbX={6.25}
							pcbY={-0.475}
							holeWidth={0.7}
							holeHeight={3.1}
							outerWidth={1}
							outerHeight={4}
						/>
						<silkscreenrect pcbX={0} pcbY={-8.85} width={12.8} height={20.6} strokeWidth={0.15} />
						<courtyardrect pcbX={0} pcbY={-8.85} width={12.8} height={20.6} strokeWidth={0.1} />
					</footprint>
				}
			/>
		))}
		<RxCombiner schX={-10} schY={-11.5} />
		<EpaperSheet />
	</board>
);
