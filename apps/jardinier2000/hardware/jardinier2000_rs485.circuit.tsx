// Ported from jardinier2000_rs485.kicad_sch.
// Single reusable port definition; the top-level circuit instantiates it four times.
// schX/schY use tscircuit schematic units (1 unit ~= 9.24 mm).

import { PARTS } from "./jardinier2000_parts";
const SHEET = "RS-485 HUB (4 PORTS)";

type Rs485PortProps = {
	index: number;
	name: string;
	schX: number;
	schY: number;
};

export const Rs485Port = ({ index, name, schX, schY }: Rs485PortProps) => (
	<subcircuit
		name={name}
		schTitle={`PORT ${index}`}
		schSheetName={SHEET}
		schX={schX}
		schY={schY}
		exposedNets={[
			`FLT${index}`,
			"GND",
			"P3V3",
			`PORT${index}_5V`,
			`RS485_A${index}`,
			`RS485_B${index}`,
			`RS485_DE${index}`,
			`RS485_RO${index}`,
			"RS485_TX",
			"VBUS",
		]}
	>
		<schematicbox
			schX={1.33}
			schY={-1.46}
			width={10.6}
			height={8.42}
			title={`PORT ${index}`}
			titleInside
			titleAlignment="top_left"
			titleFontSize={0.22}
			titleColor="#006464"
			strokeStyle="dashed"
		/>
		<chip
			name={`U${3 + index}`}
			supplierPartNumbers={PARTS.thvd1420}
			footprint="kicad:Package_SO/SOIC-8_3.9x4.9mm_P1.27mm"
			manufacturerPartNumber="THVD1420DR"
			pinLabels={{
				pin1: "RO",
				pin2: "RE",
				pin3: "DE",
				pin4: "DI",
				pin5: "GND",
				pin6: "A",
				pin7: "B",
				pin8: "VCC",
			}}
			connections={{
				RO: `net.RS485_RO${index}`,
				RE: `net.RS485_DE${index}`,
				DE: `net.RS485_DE${index}`,
				DI: "net.RS485_TX",
				GND: "net.GND",
				A: `net.RS485_A${index}`,
				B: `net.RS485_B${index}`,
				VCC: "net.P3V3",
			}}
		/>
		<chip
			name={`D${11 + index}`}
			supplierPartNumbers={PARTS.sm712}
			footprint="kicad:Package_TO_SOT_SMD/SOT-23"
			manufacturerPartNumber="SM712"
			pinLabels={{
				pin1: "IO1",
				pin2: "IO2",
				pin3: "GND",
			}}
			connections={{
				IO1: `net.RS485_A${index}`,
				IO2: `net.RS485_B${index}`,
				GND: "net.GND",
			}}
		/>
		<chip
			name={`U${8 + index}`}
			supplierPartNumbers={PARTS.tps2065}
			footprint="kicad:Package_TO_SOT_SMD/SOT-23-5"
			manufacturerPartNumber="TPS2065CDBV"
			pinLabels={{
				pin1: "OUT",
				pin2: "GND",
				pin3: "FLT",
				pin4: "EN",
				pin5: "IN",
			}}
			connections={{
				OUT: `net.PORT${index}_5V`,
				GND: "net.GND",
				FLT: `net.FLT${index}`,
				EN: "net.VBUS",
				IN: "net.VBUS",
			}}
		/>
		<diode
			name={`D${index}`}
			supplierPartNumbers={PARTS.smf5}
			variant="tvs"
			footprint="kicad:Diode_SMD/D_SMF"
			manufacturerPartNumber="SMF5.0CA"
			pinLabels={{ pin1: "cathode", pin2: "anode" }}
			connections={{ cathode: `net.PORT${index}_5V`, anode: "net.GND" }}
		/>
		<resistor
			name={`R${13 + index}`}
			supplierPartNumbers={PARTS.r120}
			resistance="120R"
			footprint="kicad:Resistor_SMD/R_0805_2012Metric"
			connections={{ pin1: `net.RS485_A${index}`, pin2: `net.RS485_B${index}` }}
		/>
		<resistor
			name={`R${17 + index}`}
			supplierPartNumbers={PARTS.r10k}
			resistance="10k"
			footprint="kicad:Resistor_SMD/R_0805_2012Metric"
			connections={{ pin1: `net.RS485_DE${index}`, pin2: "net.GND" }}
		/>
		<resistor
			name={`R${29 + index}`}
			supplierPartNumbers={PARTS.r100k}
			resistance="100k"
			footprint="kicad:Resistor_SMD/R_0805_2012Metric"
			connections={{ pin1: `net.FLT${index}`, pin2: "net.P3V3" }}
		/>
		<capacitor
			name={`C${16 + index}`}
			supplierPartNumbers={PARTS.c100u}
			capacitance="100uF"
			footprint="kicad:Capacitor_SMD/C_1210_3225Metric"
			connections={{ pin1: "net.VBUS", pin2: "net.GND" }}
		/>
		<capacitor
			name={`C${20 + index}`}
			supplierPartNumbers={PARTS.c100n}
			capacitance="100nF"
			footprint="kicad:Capacitor_SMD/C_0805_2012Metric"
			connections={{ pin1: "net.P3V3", pin2: "net.GND" }}
		/>
		<capacitor
			name={`C${36 + index}`}
			supplierPartNumbers={PARTS.c1u}
			capacitance="1uF"
			footprint="kicad:Capacitor_SMD/C_0805_2012Metric"
			connections={{ pin1: `net.PORT${index}_5V`, pin2: "net.GND" }}
		/>
	</subcircuit>
);

type RxCombinerProps = {
	schX: number;
	schY: number;
};

export const RxCombiner = ({ schX, schY }: RxCombinerProps) => (
	<subcircuit
		name="rxCombiner"
		schTitle="RX COMBINER"
		schSheetName={SHEET}
		schX={schX}
		schY={schY}
		exposedNets={["P3V3", "RS485_RO1", "RS485_RO2", "RS485_RO3", "RS485_RO4", "RS485_RX"]}
	>
		<schematicbox
			schX={-0.91}
			schY={-0.74}
			width={3.85}
			height={7.38}
			title="RX COMBINER"
			titleInside
			titleAlignment="top_left"
			titleFontSize={0.22}
			titleColor="#006464"
			strokeStyle="dashed"
		/>
		<diode
			name="D5"
			supplierPartNumbers={PARTS.bat54}
			variant="schottky"
			footprint="kicad:Diode_SMD/D_SOD-323"
			manufacturerPartNumber="BAT54WS"
			pinLabels={{ pin1: "cathode", pin2: "anode" }}
			connections={{ cathode: "net.RS485_RX", anode: "net.RS485_RO1" }}
		/>
		<diode
			name="D6"
			supplierPartNumbers={PARTS.bat54}
			variant="schottky"
			footprint="kicad:Diode_SMD/D_SOD-323"
			manufacturerPartNumber="BAT54WS"
			pinLabels={{ pin1: "cathode", pin2: "anode" }}
			connections={{ cathode: "net.RS485_RX", anode: "net.RS485_RO2" }}
		/>
		<diode
			name="D7"
			supplierPartNumbers={PARTS.bat54}
			variant="schottky"
			footprint="kicad:Diode_SMD/D_SOD-323"
			manufacturerPartNumber="BAT54WS"
			pinLabels={{ pin1: "cathode", pin2: "anode" }}
			connections={{ cathode: "net.RS485_RX", anode: "net.RS485_RO3" }}
		/>
		<diode
			name="D8"
			supplierPartNumbers={PARTS.bat54}
			variant="schottky"
			footprint="kicad:Diode_SMD/D_SOD-323"
			manufacturerPartNumber="BAT54WS"
			pinLabels={{ pin1: "cathode", pin2: "anode" }}
			connections={{ cathode: "net.RS485_RX", anode: "net.RS485_RO4" }}
		/>
		<resistor
			name="R22"
			supplierPartNumbers={PARTS.r10k}
			resistance="10k"
			footprint="kicad:Resistor_SMD/R_0805_2012Metric"
			connections={{ pin1: "net.P3V3", pin2: "net.RS485_RX" }}
		/>
	</subcircuit>
);
