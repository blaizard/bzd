// Ported from jardinier2000_epaper.kicad_sch.
// Subcircuits mirror the dashed functional boxes of the KiCad sheet.
// schX/schY use tscircuit schematic units (1 unit ~= 9.24 mm).

import { PARTS } from "./jardinier2000_parts";
const SHEET = '3.97" E-PAPER (SSD1677)';

export const EpaperSheet = () => (
	<>
		<subcircuit
			name="levelShift"
			schTitle="LEVEL SHIFT (TXB0108)"
			schX="-10"
			schY="8"
			schSheetName={SHEET}
			exposedNets={[
				"EPD_BUSY",
				"EPD_BUSY_P",
				"EPD_CS",
				"EPD_CS_P",
				"EPD_DC",
				"EPD_DC_P",
				"EPD_DIN",
				"EPD_DIN_P",
				"EPD_RST",
				"EPD_RST_P",
				"EPD_SCLK",
				"EPD_SCLK_P",
				"GND",
				"P3V3",
				"VCC_INT",
			]}
		>
			<schematicbox
				schX={0.20}
				schY={0.25}
				width={6.62}
				height={6.23}
				title="LEVEL SHIFT (TXB0108)"
				titleInside
				titleAlignment="top_left"
				titleFontSize={0.22}
				titleColor="#006464"
				strokeStyle="dashed"
			/>
			{/* LEVEL SHIFT (TXB0108) */}
			<chip
				name="U8"
				supplierPartNumbers={PARTS.txb0108}
				footprint="kicad:Package_SO/TSSOP-20_4.4x6.5mm_P0.65mm"
				manufacturerPartNumber="TXB0108PW"
				pinLabels={{
					pin1: "A1",
					pin2: "V_CCA",
					pin3: "A2",
					pin4: "A3",
					pin5: "A4",
					pin6: "A5",
					pin7: "A6",
					pin8: "A7",
					pin9: "A8",
					pin10: "OE",
					pin11: "GND",
					pin12: "B8",
					pin13: "B7",
					pin14: "B6",
					pin15: "B5",
					pin16: "B4",
					pin17: "B3",
					pin18: "B2",
					pin19: "V_CCB",
					pin20: "B1",
				}}
				connections={{
					A1: "net.EPD_RST",
					V_CCA: "net.P3V3",
					A2: "net.EPD_DC",
					A3: "net.EPD_CS",
					A4: "net.EPD_DIN",
					A5: "net.EPD_SCLK",
					A6: "net.EPD_BUSY",
					A7: "net.UNUSED",
					A8: "net.UNUSED",
					OE: "net.P3V3",
					GND: "net.GND",
					B8: "net.UNUSED",
					B7: "net.UNUSED",
					B6: "net.EPD_BUSY_P",
					B5: "net.EPD_SCLK_P",
					B4: "net.EPD_DIN_P",
					B3: "net.EPD_CS_P",
					B2: "net.EPD_DC_P",
					V_CCB: "net.VCC_INT",
					B1: "net.EPD_RST_P",
				}}
			/>
			<capacitor
				name="C25"
				supplierPartNumbers={PARTS.c100n}
				capacitance="100nF"
				footprint="kicad:Capacitor_SMD/C_0805_2012Metric"
				connections={{ pin1: "net.P3V3", pin2: "net.GND" }}
			/>
			<capacitor
				name="C26"
				supplierPartNumbers={PARTS.c100n}
				capacitance="100nF"
				footprint="kicad:Capacitor_SMD/C_0805_2012Metric"
				connections={{ pin1: "net.VCC_INT", pin2: "net.GND" }}
			/>
			<resistor
				name="R29"
				supplierPartNumbers={PARTS.r10k}
				resistance="10k"
				footprint="kicad:Resistor_SMD/R_0805_2012Metric"
				connections={{ pin1: "net.UNUSED", pin2: "net.GND" }}
			/>
		</subcircuit>
		<subcircuit
			name="boostPowerStage"
			schTitle="BOOST POWER STAGE"
			schX="-10"
			schY="-3"
			schSheetName={SHEET}
			exposedNets={[
				"GDR",
				"GND",
				"RESE",
				"VCC_INT",
				"VGH",
				"VGL",
			]}
		>
			<schematicbox
				schX={1.12}
				schY={0.13}
				width={8.59}
				height={6.77}
				title="BOOST POWER STAGE"
				titleInside
				titleAlignment="top_left"
				titleFontSize={0.22}
				titleColor="#006464"
				strokeStyle="dashed"
			/>
			{/* BOOST POWER STAGE */}
			<inductor
				name="L2"
				supplierPartNumbers={PARTS.l10u}
				inductance="10uH"
				footprint="kicad:Inductor_SMD/L_Bourns_SRP5030T"
				connections={{ pin1: "net.VCC_INT", pin2: "net.D9_SW" }}
			/>
			<mosfet
				name="Q1"
				supplierPartNumbers={PARTS.ao3400}
				channelType="n"
				mosfetMode="enhancement"
				footprint="kicad:Package_TO_SOT_SMD/SOT-23"
				manufacturerPartNumber="AO3400"
				pinLabels={{ pin1: "gate", pin2: "source", pin3: "drain" }}
				connections={{ gate: "net.GDR", source: "net.RESE", drain: "net.D9_SW" }}
			/>
			<resistor
				name="R23"
				supplierPartNumbers={PARTS.r2r2}
				resistance="2.2R"
				footprint="kicad:Resistor_SMD/R_0805_2012Metric"
				connections={{ pin1: "net.RESE", pin2: "net.GND" }}
			/>
			<resistor
				name="R24"
				supplierPartNumbers={PARTS.r10k}
				resistance="10k"
				footprint="kicad:Resistor_SMD/R_0805_2012Metric"
				connections={{ pin1: "net.GDR", pin2: "net.GND" }}
			/>
			<diode
				name="D9"
				supplierPartNumbers={PARTS.mbr0530}
				variant="schottky"
				footprint="kicad:Diode_SMD/D_SOD-123"
				manufacturerPartNumber="MBR0530"
				pinLabels={{ pin1: "anode", pin2: "cathode" }}
				connections={{ cathode: "net.VGH", anode: "net.D9_SW" }}
			/>
			<diode
				name="D10"
				supplierPartNumbers={PARTS.mbr0530}
				variant="schottky"
				footprint="kicad:Diode_SMD/D_SOD-123"
				manufacturerPartNumber="MBR0530"
				pinLabels={{ pin1: "anode", pin2: "cathode" }}
				connections={{ cathode: "net.GND", anode: "net.D10_A" }}
			/>
			<diode
				name="D11"
				supplierPartNumbers={PARTS.mbr0530}
				variant="schottky"
				footprint="kicad:Diode_SMD/D_SOD-123"
				manufacturerPartNumber="MBR0530"
				pinLabels={{ pin1: "anode", pin2: "cathode" }}
				connections={{ cathode: "net.D10_A", anode: "net.VGL" }}
			/>
			<capacitor
				name="C30"
				supplierPartNumbers={PARTS.c4u7}
				capacitance="4.7uF"
				maxVoltageRating="25V"
				footprint="kicad:Capacitor_SMD/C_0805_2012Metric"
				connections={{ pin1: "net.VGH", pin2: "net.GND" }}
			/>
			<capacitor
				name="C31"
				supplierPartNumbers={PARTS.c4u7}
				capacitance="4.7uF"
				maxVoltageRating="25V"
				footprint="kicad:Capacitor_SMD/C_0805_2012Metric"
				connections={{ pin1: "net.VGL", pin2: "net.GND" }}
			/>
			<capacitor
				name="C35"
				supplierPartNumbers={PARTS.c4u7}
				capacitance="4.7uF"
				maxVoltageRating="25V"
				footprint="kicad:Capacitor_SMD/C_0805_2012Metric"
				connections={{ pin1: "net.D9_SW", pin2: "net.D10_A" }}
			/>
		</subcircuit>
		<subcircuit
			name="panelPowerSwitch"
			schTitle="PANEL POWER SWITCH"
			schX="3"
			schY="8"
			schSheetName={SHEET}
			exposedNets={["EPD_PWR", "GND", "P3V3", "VCC_INT"]}
		>
			<schematicbox
				schX={0.13}
				schY={-1.00}
				width={5.72}
				height={8.65}
				title="PANEL POWER SWITCH"
				titleInside
				titleAlignment="top_left"
				titleFontSize={0.22}
				titleColor="#006464"
				strokeStyle="dashed"
			/>
			{/* PANEL POWER SWITCH */}
			<mosfet
				name="Q2"
				supplierPartNumbers={PARTS.dmg2301l}
				channelType="p"
				mosfetMode="enhancement"
				footprint="kicad:Package_TO_SOT_SMD/SOT-23"
				manufacturerPartNumber="DMG2301L"
				pinLabels={{ pin1: "gate", pin2: "source", pin3: "drain" }}
				connections={{ gate: "net.G2GATE", source: "net.P3V3", drain: "net.VCC_INT" }}
			/>
			<transistor
				name="Q3"
				supplierPartNumbers={PARTS.s8050}
				type="npn"
				footprint="kicad:Package_TO_SOT_SMD/SOT-23"
				manufacturerPartNumber="S8050"
				pinLabels={{ pin1: "base", pin2: "collector", pin3: "emitter" }}
				connections={{ base: "net.Q3BASE", collector: "net.G2GATE", emitter: "net.GND" }}
			/>
			<resistor
				name="R26"
				supplierPartNumbers={PARTS.r47k}
				resistance="47k"
				footprint="kicad:Resistor_SMD/R_0805_2012Metric"
				connections={{ pin1: "net.P3V3", pin2: "net.G2GATE" }}
			/>
			<resistor
				name="R27"
				supplierPartNumbers={PARTS.r10k}
				resistance="10k"
				footprint="kicad:Resistor_SMD/R_0805_2012Metric"
				connections={{ pin1: "net.EPD_PWR", pin2: "net.Q3BASE" }}
			/>
			<resistor
				name="R28"
				supplierPartNumbers={PARTS.r100k}
				resistance="100k"
				footprint="kicad:Resistor_SMD/R_0805_2012Metric"
				connections={{ pin1: "net.Q3BASE", pin2: "net.GND" }}
			/>
			<capacitor
				name="C27"
				supplierPartNumbers={PARTS.c100n}
				capacitance="100nF"
				footprint="kicad:Capacitor_SMD/C_0805_2012Metric"
				connections={{ pin1: "net.VCC_INT", pin2: "net.GND" }}
			/>
			<capacitor
				name="C28"
				supplierPartNumbers={PARTS.c1u}
				capacitance="1uF"
				footprint="kicad:Capacitor_SMD/C_0805_2012Metric"
				connections={{ pin1: "net.VCC_INT", pin2: "net.GND" }}
			/>
		</subcircuit>
		<subcircuit
			name="panelInterface"
			schTitle="PANEL INTERFACE (FPC 24P)"
			schX="3"
			schY="-3"
			pcbRotation={0}
			schSheetName={SHEET}
			exposedNets={[
				"EPD_BUSY_P",
				"EPD_CS_P",
				"EPD_DC_P",
				"EPD_DIN_P",
				"EPD_RST_P",
				"EPD_SCLK_P",
				"GDR",
				"GND",
				"RESE",
				"VCC_INT",
				"VGH",
				"VGL",
			]}
		>
			<schematicbox
				schX={0.00}
				schY={0.27}
				width={7.30}
				height={8.88}
				title="PANEL INTERFACE (FPC 24P)"
				titleInside
				titleAlignment="top_left"
				titleFontSize={0.22}
				titleColor="#006464"
				strokeStyle="dashed"
			/>
			{/* PANEL INTERFACE (FPC 24P) */}
			<chip
				name="J6"
				supplierPartNumbers={PARTS.fpc24}
				footprint="kicad:Connector_FFC-FPC/Hirose_FH12-24S-0.5SH_1x24-1MP_P0.50mm_Horizontal"
				manufacturerPartNumber="FH12-24S-0.5SH(55)"
				pcbX={0}
				pcbY={-27.5}
				pcbRotation={180}
				pcbPositionMode="relative_to_board_anchor"
				pinLabels={{
					pin1: "NC1",
					pin2: "GDR",
					pin3: "RESE",
					pin4: "NC4",
					pin5: "VSH2",
					pin6: "NC6",
					pin7: "NC7",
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
					pin25: "MP1",
					pin26: "MP2",
				}}
				connections={{
					GDR: "net.GDR",
					RESE: "net.RESE",
					VSH2: "net.VSH2",
					BS: "net.GND",
					BUSY: "net.EPD_BUSY_P",
					RST: "net.EPD_RST_P",
					DC: "net.EPD_DC_P",
					CS: "net.EPD_CS_P",
					SCLK: "net.EPD_SCLK_P",
					SDI: "net.EPD_DIN_P",
					VDDIO: "net.VCC_INT",
					VCI: "net.VCC_INT",
					GND17: "net.GND",
					VDD: "net.VDD_CORE",
					VSH1: "net.VSH1",
					VGH: "net.VGH",
					VSL: "net.VSL",
					VGL: "net.VGL",
					VCOM: "net.VCOM",
				}}
				noConnect={["NC1", "NC4", "NC6", "NC7", "VPP", "MP1", "MP2"]}
			/>
			<resistor
				name="R25"
				supplierPartNumbers={PARTS.r1m}
				resistance="1M"
				footprint="kicad:Resistor_SMD/R_0805_2012Metric"
				connections={{ pin1: "net.VCC_INT", pin2: "net.EPD_RST_P" }}
			/>
			<capacitor
				name="C29"
				supplierPartNumbers={PARTS.c1u}
				capacitance="1uF"
				footprint="kicad:Capacitor_SMD/C_0805_2012Metric"
				connections={{ pin1: "net.VDD_CORE", pin2: "net.GND" }}
			/>
			<capacitor
				name="C32"
				supplierPartNumbers={PARTS.c4u7}
				capacitance="4.7uF"
				maxVoltageRating="25V"
				footprint="kicad:Capacitor_SMD/C_0805_2012Metric"
				connections={{ pin1: "net.VSH1", pin2: "net.GND" }}
			/>
			<capacitor
				name="C33"
				supplierPartNumbers={PARTS.c4u7}
				capacitance="4.7uF"
				maxVoltageRating="25V"
				footprint="kicad:Capacitor_SMD/C_0805_2012Metric"
				connections={{ pin1: "net.VSH2", pin2: "net.GND" }}
			/>
			<capacitor
				name="C34"
				supplierPartNumbers={PARTS.c4u7}
				capacitance="4.7uF"
				maxVoltageRating="25V"
				footprint="kicad:Capacitor_SMD/C_0805_2012Metric"
				connections={{ pin1: "net.VSL", pin2: "net.GND" }}
			/>
			<capacitor
				name="C36"
				supplierPartNumbers={PARTS.c1u}
				capacitance="1uF"
				maxVoltageRating="25V"
				footprint="kicad:Capacitor_SMD/C_0805_2012Metric"
				connections={{ pin1: "net.VCOM", pin2: "net.GND" }}
			/>
		</subcircuit>
	</>
);
