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

type Rs485Point = { x: number; y: number };

type Rs485Placement = {
	fuse: Rs485Point;
	tvs: Rs485Point;
	termination: Rs485Point;
	decoupling: Rs485Point;
	connector: Rs485Point;
};

type Rs485PortProps = {
	index: number;
	name: string;
	schX: number;
	schY: number;
	pcbX: number;
	pcbY: number;
	placement: Rs485Placement;
};

// Offset in mm from the transceiver, shared by the four ports.
const combiner = { x: -2.03, y: -4.69 };

export const Rs485Port = ({ index, name, schX, schY, pcbX, pcbY, placement }: Rs485PortProps) => (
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
		<fuse {...ptc2a} layer="bottom" name={`F${1 + index}`} pcbX={placement.fuse.x} pcbY={placement.fuse.y} pcbRotation={90} schX={0.10} schY={-2.52} currentRating="2A" voltageRating="16V" connections={{ pin1: "net.VSYS", pin2: `net.PORT_5V_P${index}` }} />
		<chip {...sn65hvd75} layer="bottom" name={`U${3 + index}`} pcbX={0} pcbY={0} pcbRotation={-90} schX={-0.50} schY={0} pinLabels={{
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
		<chip {...tvsPsm712} layer="bottom" name={`D${11 + index}`} pcbX={placement.tvs.x} pcbY={placement.tvs.y} pcbRotation={180} schX={4.3} schY={0.9} pinLabels={{
				pin1: "IO1",
				pin2: "IO2",
				pin3: "GND",
			}} connections={{
				IO1: `net.RS485_A${index}`,
				IO2: `net.RS485_B${index}`,
				GND: "net.GND",
			}} />
		<resistor {...res120_1pct} layer="bottom" name={`R${13 + index}`} pcbX={placement.termination.x} pcbY={placement.termination.y} pcbRotation={90} schX={2.32} schY={2.14} connections={{ pin1: `net.RS485_A${index}`, pin2: `net.RS485_B${index}` }} />
		{/* Wired-AND: any receiver driving low pulls the shared RX down; idle receivers are masked. */}
		<diode {...diodeBat54} layer="bottom" name={`D${4 + index}`} pcbX={combiner.x} pcbY={combiner.y} schX={-3.6} schY={1.2} schRotation={180} variant="schottky" pinLabels={{ pin1: "anode", pin2: "cathode" }} connections={{ anode: "net.RS485_RX", cathode: `net.RS485_RO${index}` }} />
		<capacitor {...cap100n50v} layer="bottom" name={`C${20 + index}`} schRotation={-90} pcbX={placement.decoupling.x} pcbY={placement.decoupling.y} pcbRotation={180} schX={0.285} schY={1.70} connections={{ pin1: "net.P3V3", pin2: "net.GND" }} />
		{/* Angled M8 socket: the body overhangs the board edge so the barrel reaches the enclosure panel. */}
		<connector
			{...m8Connector} layer="bottom"
			name={`J${1 + index}`}
			schSheetName={SHEET}
			schX={5}
			schY={-4}
			pcbX={placement.connector.x}
			pcbY={placement.connector.y}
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
		pcbX={1.47}
		pcbY={7.16}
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
		<resistor {...res10k_1pct} layer="bottom" name="R30" pcbX={-11.56} pcbY={0} schX={-1.2} schY={0.4} schRotation={-90} connections={{ pin1: "net.P3V3", pin2: "net.RS485_RE" }} />
		<resistor {...res10k_1pct} layer="bottom" name="R54" pcbX={0} pcbY={0} schX={1.2} schY={0.4} schRotation={-90} connections={{ pin1: "net.RS485_DE", pin2: "net.GND" }} />
		<resistor {...res1k5_1pct} layer="bottom" name="R22" pcbX={-4.57} pcbY={0} schX={0} schY={-2.0} schRotation={-90} connections={{ pin1: "net.P3V3", pin2: "net.RS485_RX" }} />
	</group>
);

export const RS485_SHEET_NAME = SHEET;

export const Rs485Sheet = () => (
	<>
		<Rs485Port index={1} name="port1" schX={-10} schY={7.5} pcbX={-29.9} pcbY={16.17} placement={{
			fuse: { x: 9.82, y: 8.64 },
			tvs: { x: 9.14, y: 0.51 },
			termination: { x: 5.59, y: 0.52 },
			decoupling: { x: 6.59, y: -2.78 },
			connector: { x: -0.1, y: 5.12 },
		}} />
		<Rs485Port index={2} name="port2" schX={3} schY={7.5} pcbX={-10.08} pcbY={16.17} placement={{
			fuse: { x: 10.16, y: 8.64 },
			tvs: { x: 9.14, y: 0.51 },
			termination: { x: 5.59, y: 0.51 },
			decoupling: { x: 6.6, y: -2.53 },
			connector: { x: 0.08, y: 5.12 },
		}} />
		<Rs485Port index={3} name="port3" schX={-10} schY={-4.5} pcbX={10.24} pcbY={16.17} placement={{
			fuse: { x: 9.79, y: 8.64 },
			tvs: { x: 9.14, y: 0.51 },
			termination: { x: 5.59, y: 0.51 },
			decoupling: { x: 6.1, y: -2.54 },
			connector: { x: -0.24, y: 5.12 },
		}} />
		<Rs485Port index={4} name="port4" schX={3} schY={-4.5} pcbX={30.05} pcbY={16.17} placement={{
			fuse: { x: 9.86, y: 8.64 },
			tvs: { x: 9.65, y: 0.51 },
			termination: { x: 5.59, y: 0.51 },
			decoupling: { x: 6.1, y: -2.54 },
			connector: { x: -0.05, y: 5.12 },
		}} />
		<RxCombiner schX={18} schY={1} />
	</>
);
