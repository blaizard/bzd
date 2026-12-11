// Single reusable port definition; the top-level circuit instantiates it four times.
import { cap100n50v } from "./parts/cap_100n_50v";
import { diodeBat54 } from "./parts/diode_bat54";
import { ptc2a } from "./parts/ptc_2a";
import { res10k_1pct } from "./parts/res_10k_1pct";
import { res120_1pct } from "./parts/res_120_1pct";
import { res1k5_1pct } from "./parts/res_1k5_1pct";
import { tvsPsm712 } from "./parts/tvs_psm712";
import { sn65hvd75 } from "./parts/sn65hvd75";
import { m8Connector } from "./parts/m8_connector";
import { Description } from "./schematic_description";
// schX/schY use tscircuit schematic units (1 unit ~= 9.24 mm).

const SHEET = "RS-485 HUB (4 PORTS)";

const portBox = { schX: 1.42, schY: -0.95, width: 11.26, height: 10.145 };
const rxBox = { schX: -0.05, schY: -0.2, width: 7.0, height: 5.0 };

type Rs485PortProps = {
	index: number;
	name: string;
	schX: number;
	schY: number;
	pcbX: number;
	pcbY: number;
};

export const Rs485Port = ({ index, name, schX, schY, pcbX, pcbY }: Rs485PortProps) => (
	<group
		name={name}
		schTitle={`PORT ${index}`}
		schSheetName={SHEET}
		schX={schX}
		schY={schY}
		pcbX={pcbX}
		pcbY={pcbY}
		pcbPositionMode="relative_to_board_anchor"
		schMaxTraceDistance="0.1"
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
		<Description text="RS-485 + 5 V" box={portBox} position={schY > 0 ? "above" : "below"} />
		{/* Resettable fuse on the bidirectional port 5V line. */}
		<fuse {...ptc2a} layer="bottom" name={`F${1 + index}`} pcbX={0} pcbY={4.5} schX={0.10} schY={-2.52} currentRating="2A" voltageRating="16V" connections={{ pin1: "net.VSYS", pin2: `net.PORT_5V_P${index}` }} />
		<chip {...sn65hvd75} layer="bottom" name={`U${3 + index}`} pcbX={-6.0} pcbY={0} schX={-0.50} schY={0} pinLabels={{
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
				RE: "net.RS485_RE",
				DE: "net.RS485_DE",
				DI: "net.RS485_TX",
				GND: "net.GND",
				A: `net.RS485_A${index}`,
				B: `net.RS485_B${index}`,
				VCC: "net.P3V3",
			}} />
		<chip {...tvsPsm712} layer="bottom" name={`D${11 + index}`} pcbX={5.5} pcbY={4.2} schX={4.3} schY={0.9} pinLabels={{
				pin1: "IO1",
				pin2: "IO2",
				pin3: "GND",
			}} connections={{
				IO1: `net.RS485_A${index}`,
				IO2: `net.RS485_B${index}`,
				GND: "net.GND",
			}} />
		<resistor {...res120_1pct} layer="bottom" name={`R${13 + index}`} pcbX={0} pcbY={0.6} schX={2.32} schY={2.14} connections={{ pin1: `net.RS485_A${index}`, pin2: `net.RS485_B${index}` }} />
		{/* Wired-AND: any receiver driving low pulls the shared RX down; idle receivers are masked. */}
		<diode {...diodeBat54} layer="bottom" name={`D${4 + index}`} pcbX={0} pcbY={-2.1} schX={-3.6} schY={1.2} schRotation={180} variant="schottky" pinLabels={{ pin1: "anode", pin2: "cathode" }} connections={{ anode: "net.RS485_RX", cathode: `net.RS485_RO${index}` }} />
		<capacitor {...cap100n50v} layer="bottom" name={`C${20 + index}`} schRotation={-90} pcbX={0} pcbY={-4.8} schX={0.285} schY={1.70} connections={{ pin1: "net.P3V3", pin2: "net.GND" }} />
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
	</group>
);

type RxCombinerProps = {
	schX: number;
	schY: number;
};

export const RxCombiner = ({ schX, schY }: RxCombinerProps) => (
	<group
		name="rxCombiner"
		schTitle="BUS CONTROL"
		schSheetName={SHEET}
		schX={schX}
		schY={schY}
		pcbX={-12.04}
		pcbY={-27.13}
		pcbPositionMode="relative_to_board_anchor"
		schMaxTraceDistance="0.1"
	>
		<schematicbox
			{...rxBox}
			title="BUS CONTROL"
			titleInside
			titleAlignment="top_left"
			titleFontSize={0.22}
			titleColor="#006464"
			strokeStyle="dashed"
		/>
		<Description text="Shared DE/RE + diode-AND" box={rxBox} position="below" />
		<resistor {...res10k_1pct} layer="bottom" name="R30" pcbX={-4} pcbY={0} schX={-1.2} schY={0.4} schRotation={-90} connections={{ pin1: "net.P3V3", pin2: "net.RS485_RE" }} />
		<resistor {...res10k_1pct} layer="bottom" name="R54" pcbX={0} pcbY={0} schX={1.2} schY={0.4} schRotation={-90} connections={{ pin1: "net.RS485_DE", pin2: "net.GND" }} />
		<resistor {...res1k5_1pct} layer="bottom" name="R22" pcbX={4} pcbY={0} schX={0} schY={-2.0} schRotation={-90} connections={{ pin1: "net.P3V3", pin2: "net.RS485_RX" }} />
	</group>
);

export const RS485_SHEET_NAME = SHEET;

export const Rs485Sheet = () => (
	<>
		<Rs485Port index={1} name="port1" schX={-10} schY={7.5} pcbX={-30} pcbY={6} />
		<Rs485Port index={2} name="port2" schX={3} schY={7.5} pcbX={-10} pcbY={6} />
		<Rs485Port index={3} name="port3" schX={-10} schY={-4.5} pcbX={10} pcbY={6} />
		<Rs485Port index={4} name="port4" schX={3} schY={-4.5} pcbX={30} pcbY={6} />
		<RxCombiner schX={18} schY={1} />
	</>
);
