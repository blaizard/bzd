// Single reusable port definition; the top-level circuit instantiates it four times.
import { diodeBat54 } from "./parts/diode_bat54";
import { cap100n } from "./parts/cap_100n";
import { cap100u } from "./parts/cap_100u";
import { cap1u } from "./parts/cap_1u";
import { ptc2a } from "./parts/ptc_2a";
import { res10k } from "./parts/res_10k";
import { res120 } from "./parts/res_120";
import { tvsSm712 } from "./parts/tvs_sm712";
import { tvsSmf6 } from "./parts/tvs_smf6";
import { thvd1420 } from "./parts/thvd1420";
import { m8Connector } from "./parts/m8_connector";
import { Description } from "./schematic_description";
// schX/schY use tscircuit schematic units (1 unit ~= 9.24 mm).

const SHEET = "RS-485 HUB (4 PORTS)";

const portBox = { schX: 1.42, schY: -0.95, width: 11.26, height: 10.145 };
const rxBox = { schX: 0.905, schY: -3.787, width: 5.45, height: 10.715 };

type Rs485PortProps = {
	index: number;
	name: string;
	schX: number;
	schY: number;
	pcbX: number;
	pcbY: number;
};

export const Rs485Port = ({ index, name, schX, schY, pcbX, pcbY }: Rs485PortProps) => (
	<subcircuit
		name={name}
		schTitle={`PORT ${index}`}
		schSheetName={SHEET}
		schX={schX}
		schY={schY}
		pcbX={pcbX}
		pcbY={pcbY}
		pcbPositionMode="relative_to_board_anchor"
		exposedNets={[
			"GND",
			"P3V3",
			"PORT_5V",
			`PORT_5V_P${index}`,
			`RS485_A${index}`,
			`RS485_B${index}`,
			`RS485_DE${index}`,
			"RS485_RX_EN",
			`RS485_RO${index}`,
			"RS485_TX",
		]}
	>
		<schematicbox
			{...portBox}
			title={`PORT ${index}`}
			titleInside
			titleAlignment="top_left"
			titleFontSize={0.22}
			titleColor="#006464"
			strokeStyle="dashed"
		/>
		<Description text="RS-485 slave link + 5 V; one shared receive line, master selects talker." box={portBox} />
		{/* Resettable fuse on the bidirectional port 5V line. */}
		<fuse {...ptc2a} layer="bottom" name={`F${1 + index}`} pcbX={0} pcbY={4} schX={0.25} schY={-2.52} currentRating="2A" voltageRating="16V" connections={{ pin1: "net.PORT_5V", pin2: `net.PORT_5V_P${index}` }} />
		<chip {...thvd1420} layer="bottom" name={`U${3 + index}`} pcbX={-5.5} pcbY={0} schX={-0.26} schY={0} pinLabels={{
				pin1: "RO",
				pin2: "RE",
				pin3: "DE",
				pin4: "DI",
				pin5: "GND",
				pin6: "A",
				pin7: "B",
				pin8: "VCC",
			}} connections={{
				RO: `net.RS485_RO${index}`,
				RE: "net.RS485_RX_EN",
				DE: `net.RS485_DE${index}`,
				DI: "net.RS485_TX",
				GND: "net.GND",
				A: `net.RS485_A${index}`,
				B: `net.RS485_B${index}`,
				VCC: "net.P3V3",
			}} />
		<chip {...tvsSm712} layer="bottom" name={`D${11 + index}`} pcbX={5.5} pcbY={4.2} schX={3.67} schY={-0.1} pinLabels={{
				pin1: "IO1",
				pin2: "IO2",
				pin3: "GND",
			}} connections={{
				IO1: `net.RS485_A${index}`,
				IO2: `net.RS485_B${index}`,
				GND: "net.GND",
			}} />
		<diode {...tvsSmf6} layer="bottom" name={`D${index}`} pcbX={5.5} pcbY={-3.5} schX={2.28} schY={-2.44} variant="tvs" pinLabels={{ pin1: "anode", pin2: "cathode" }} connections={{ cathode: `net.PORT_5V_P${index}`, anode: "net.GND" }} />
		<resistor {...res120} layer="bottom" name={`R${13 + index}`} pcbX={0} pcbY={0} schX={2.205} schY={2.14} resistance="120R" connections={{ pin1: `net.RS485_A${index}`, pin2: `net.RS485_B${index}` }} />
		<resistor {...res10k} layer="bottom" name={`R${17 + index}`} pcbX={-5.5} pcbY={5.0} schX={-2.61} schY={-0.735} resistance="10k" connections={{ pin1: `net.RS485_DE${index}`, pin2: "net.GND" }} />
		<capacitor {...cap100u} layer="bottom" name={`C${16 + index}`} pcbX={5.5} pcbY={0.5} schX={5.08} schY={-2.42} capacitance="100uF" connections={{ pin1: `net.PORT_5V_P${index}`, pin2: "net.GND" }} />
		<capacitor {...cap100n} layer="bottom" name={`C${20 + index}`} pcbX={0} pcbY={-4.8} schX={0.395} schY={2.52} capacitance="100nF" connections={{ pin1: "net.P3V3", pin2: "net.GND" }} />
		<capacitor {...cap1u} layer="bottom" name={`C${36 + index}`} pcbX={-5.5} pcbY={-4.8} schX={2.515} schY={-4.4} capacitance="1uF" connections={{ pin1: `net.PORT_5V_P${index}`, pin2: "net.GND" }} />
		{/* Angled M8 socket: the body overhangs the board edge so the barrel reaches the enclosure panel. */}
		<connector
			{...m8Connector} layer="bottom"
			name={`J${1 + index}`}
			schSheetName={SHEET}
			schX={5}
			schY={-4}
			pcbX={0}
			pcbY={19}
			pcbRotation={0}
			pcbPositionMode="relative_to_board_anchor"
			allowOffBoard
			pinLabels={{ pin1: "P5V", pin2: "A", pin3: "PGND", pin4: "B" }}
			connections={{
				P5V: `net.PORT_5V_P${index}`,
				A: `net.RS485_A${index}`,
				PGND: "net.GND",
				B: `net.RS485_B${index}`,
			}}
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
		pcbX={12}
		pcbY={-10}
		pcbPositionMode="relative_to_board_anchor"
		exposedNets={["P3V3", "RS485_RO1", "RS485_RO2", "RS485_RO3", "RS485_RO4", "RS485_RX", "RS485_RX_EN"]}
	>
		<schematicbox
			{...rxBox}
			title="RX COMBINER"
			titleInside
			titleAlignment="top_left"
			titleFontSize={0.22}
			titleColor="#006464"
			strokeStyle="dashed"
		/>
		<Description text="Four receivers onto one MCU RX via a wired-AND; one talker at a time." box={rxBox} />
		<diode {...diodeBat54} layer="bottom" name="D5" variant="schottky" pinLabels={{ pin1: "cathode", pin2: "anode" }} connections={{ anode: "net.RS485_RX", cathode: "net.RS485_RO1" }} />
		<diode {...diodeBat54} layer="bottom" name="D6" variant="schottky" pinLabels={{ pin1: "cathode", pin2: "anode" }} connections={{ anode: "net.RS485_RX", cathode: "net.RS485_RO2" }} />
		<diode {...diodeBat54} layer="bottom" name="D7" variant="schottky" pinLabels={{ pin1: "cathode", pin2: "anode" }} connections={{ anode: "net.RS485_RX", cathode: "net.RS485_RO3" }} />
		<diode {...diodeBat54} layer="bottom" name="D8" variant="schottky" pinLabels={{ pin1: "cathode", pin2: "anode" }} connections={{ anode: "net.RS485_RX", cathode: "net.RS485_RO4" }} />
		<resistor {...res10k} layer="bottom" name="R22" resistance="10k" connections={{ pin1: "net.P3V3", pin2: "net.RS485_RX" }} />
		<resistor {...res10k} layer="bottom" name="R30" resistance="10k" connections={{ pin1: "net.P3V3", pin2: "net.RS485_RX_EN" }} />
	</subcircuit>
);

export const RS485_SHEET_NAME = SHEET;

export const Rs485Sheet = () => (
	<>
		<Rs485Port index={1} name="port1" schX={-10} schY={7.5} pcbX={-30} pcbY={6} />
		<Rs485Port index={2} name="port2" schX={3} schY={7.5} pcbX={-10} pcbY={6} />
		<Rs485Port index={3} name="port3" schX={-10} schY={-4.5} pcbX={10} pcbY={6} />
		<Rs485Port index={4} name="port4" schX={3} schY={-4.5} pcbX={30} pcbY={6} />
		<RxCombiner schX={13.5} schY={2} />
	</>
);
