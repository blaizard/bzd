// Board source of truth (the KiCad sheets are no longer kept in sync).
// Each schematic sheet lives in its own file, subcircuits mirror the dashed functional boxes.
// Schematic + PCB placement port: the board is 96.62 x 56.24 mm (GDEY0397T81P outline), 2 layers.
// Routing is disabled until the placement is finalized.
// schX/schY use tscircuit schematic units (1 unit ~= 9.24 mm).
// PCB coordinates are in mm, relative to the board center (0, 0).

import { EpaperSheet, EPAPER_SHEET_NAME } from "./jardinier2000_epaper.circuit";
import { McuSheet, MCU_SHEET_NAME } from "./jardinier2000_mcu.circuit";
import { PowerSheet, POWER_SHEET_NAME } from "./jardinier2000_power.circuit";
import { Rs485Sheet, RS485_SHEET_NAME } from "./jardinier2000_rs485.circuit";

export default () => (
	<board width="96.62mm" height="56.24mm" routingDisabled partsEngineDisabled>
		<schematicsheet name={POWER_SHEET_NAME} displayName="Power" sheetSize="ANSI_B" />
		<schematicsheet name={MCU_SHEET_NAME} displayName="MCU / Storage" sheetSize="ANSI_B" />
		<schematicsheet name={RS485_SHEET_NAME} displayName="RS-485 HUB (4 PORTS)" sheetSize="ANSI_B" />
		<schematicsheet name={EPAPER_SHEET_NAME} displayName='3.97" E-PAPER (SSD1677)' sheetSize="ANSI_B" />
		{/* Cross-subcircuit nets */}
		<net name="EPD_BUSY" />
		<net name="EPD_CS" />
		<net name="EPD_DC" />
		<net name="EPD_DIN" />
		<net name="EPD_RST" />
		<net name="EPD_SCLK" />
		<net name="GDR" />
		<net name="GND" isGroundNet />
		<net name="I2C_SCL" />
		<net name="I2C_SDA" />
		<net name="P3V3" isPowerNet />
		<net name="PORT_5V" isPowerNet />
		<net name="PORT_5V_P1" isPowerNet />
		<net name="PORT_5V_P2" isPowerNet />
		<net name="PORT_5V_P3" isPowerNet />
		<net name="PORT_5V_P4" isPowerNet />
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
		<net name="RS485_RE1" />
		<net name="RS485_RE2" />
		<net name="RS485_RE3" />
		<net name="RS485_RE4" />
		<net name="RS485_RX" />
		<net name="RS485_TX" />
		<net name="SD_CLK" />
		<net name="SD_CMD" />
		<net name="SD_D0" />
		<net name="USB_DN" />
		<net name="USB_DP" />
		<net name="VBUS" isPowerNet />
		<net name="VBUS_PRESENT" />
		<net name="VSYS" isPowerNet />
		<net name="VGH" isPowerNet />
		<net name="VGL" isPowerNet />
		<PowerSheet />
		<McuSheet />
		<Rs485Sheet />
		<EpaperSheet />
	</board>
);
