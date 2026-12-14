// Power schematic sheet.
import { cap100n50v } from "./parts/cap_100n_50v";
import { cap100u16v } from "./parts/cap_100u_16v";
import { cap10n50v } from "./parts/cap_10n_50v";
import { cap10p50v } from "./parts/cap_10p_50v";
import { cap1n50v } from "./parts/cap_1n_50v";
import { cap22u25v } from "./parts/cap_22u_25v";
import { cap4u7_50v } from "./parts/cap_4u7_50v";
import { ind1u_20pct_5a } from "./parts/ind_1u_20pct_5a";
import { res100k_1pct } from "./parts/res_100k_1pct";
import { res10k_1pct } from "./parts/res_10k_1pct";
import { res15k_1pct } from "./parts/res_15k_1pct";
import { res1k_1pct } from "./parts/res_1k_1pct";
import { res22_1pct } from "./parts/res_22_1pct";
import { res220k_1pct } from "./parts/res_220k_1pct";
import { res33k_1pct } from "./parts/res_33k_1pct";
import { res5k1_1pct } from "./parts/res_5k1_1pct";
import { res75k_1pct } from "./parts/res_75k_1pct";
import { tps25947 } from "./parts/tps25947";
import { tps62933 } from "./parts/tps62933";
import { tvsSmbj65ca } from "./parts/tvs_smbj65ca";
import { usbC } from "./parts/usb_c";
import { usblc6 } from "./parts/usblc6";
import { Description } from "./schematic_description";

const usbCBox = { schX: 1.5, schY: 3.3, width: 11.8, height: 9.8 };
const buckBox = { schX: -0.1, schY: 1.3, width: 11.9, height: 6.4 };
const portPowerBox = { schX: 0.1, schY: -0.4, width: 9.7, height: 8.2 };
const busBox = { schX: 0.5, schY: -2.8, width: 5.4, height: 2.8 };

export const POWER_SHEET_NAME = "Power";

const SHEET = POWER_SHEET_NAME;

export const PowerSheet = () => (
	<>
		<group
			name="usbCInput"
			schTitle="USB-C INPUT / ESD"
			schX="-14"
			schY="8"
			schSheetName={SHEET}
			pcbX={-39.04}
			pcbY={0.86}
			pcbPositionMode="relative_to_board_anchor"
			schMaxTraceDistance="0.1"
		>
			<schematicbox
				{...usbCBox}
				title="USB-C INPUT / ESD"
				titleInside
				titleAlignment="top_left"
				titleFontSize={0.22}
				titleColor="#006464"
				strokeStyle="dashed"
			/>
			<Description text="USB-C 5V sink (5.1k Rd on CC1/CC2); no PD negotiation." box={usbCBox} />
			<Description text="Source current is the CC advertisement (default/1.5A/3A); VBUS is 5V." box={usbCBox} position="below" />
			{/* USB-C INPUT / PD / ESD */}
			<chip {...usbC} layer="bottom"
				name="J1" pcbX={-5.81} pcbY={0} pcbRotation={-90} schX={-1.4} schY={5.6}
				allowOffBoard
				pcbPositionMode="relative_to_board_anchor"
				connections={{
					EH: "net.GND",
					EH2: "net.GND",
					GND1: "net.GND",
					GND2: "net.GND",
					VBUS1: "net.VBUS_C",
					VBUS2: "net.VBUS_C",
					CC1: "net.CC1",
					CC2: "net.CC2",
					DP1: "net.USB_DP_C",
					DP2: "net.USB_DP_C",
					DN1: "net.USB_DN_C",
					DN2: "net.USB_DN_C",
				}}
				noConnect={["SBU1", "SBU2"]}
			/>
			<chip {...usblc6} layer="bottom" name="U3" pcbX={0} pcbY={0} pcbRotation={-90} schX={2.4} schY={2.6} pcbPositionMode="relative_to_board_anchor" pinLabels={{
					pin1: "IO1_1",
					pin2: "GND",
					pin3: "IO2_3",
					pin4: "IO2_4",
					pin5: "VBUS",
					pin6: "IO1_6",
				}} connections={{
					IO1_1: "net.USB_DP_C",
					GND: "net.GND",
					IO2_3: "net.USB_DN_C",
					IO2_4: "net.USB_DN_ESD",
					VBUS: "net.VBUS_C",
					IO1_6: "net.USB_DP_ESD",
				}} />
			<resistor {...res5k1_1pct} layer="bottom" name="R3" pcbX={0.63} pcbY={-3.05} pcbRotation={180} schX={2.1} schY={5.0} schRotation={-90} pcbPositionMode="relative_to_board_anchor" connections={{ pin1: "net.CC1", pin2: "net.GND" }} />
			<resistor {...res5k1_1pct} layer="bottom" name="R4" pcbX={0.51} pcbY={3.05} pcbRotation={180} schX={-3.6} schY={4.4} schRotation={-90} pcbPositionMode="relative_to_board_anchor" connections={{ pin1: "net.CC2", pin2: "net.GND" }} />
			<capacitor {...cap100n50v} layer="bottom" name="C59" pcbX={0.51} pcbY={8.13} pcbRotation={180} schRotation={-90} schX={0.2} schY={0.6} pcbPositionMode="relative_to_board_anchor" connections={{ pin1: "net.VBUS_C", pin2: "net.GND" }} />
			<capacitor {...cap4u7_50v} layer="bottom" name="C44" pcbX={0.51} pcbY={5.59} pcbRotation={180} schX={1.4} schY={0.6} schRotation={-90} connections={{ pin1: "net.VBUS_C", pin2: "net.GND" }} />
			<resistor {...res22_1pct} layer="bottom" name="R5" pcbX={4.57} pcbY={-1.19} pcbRotation={180} schX={4.6} schY={0.9} schRotation={-90} pcbPositionMode="relative_to_board_anchor" connections={{ pin1: "net.USB_DP_ESD", pin2: "net.USB_DP" }} />
			<resistor {...res22_1pct} layer="bottom" name="R6" pcbX={4.57} pcbY={1.52} pcbRotation={180} schX={6.1} schY={0.9} schRotation={-90} pcbPositionMode="relative_to_board_anchor" connections={{ pin1: "net.USB_DN_ESD", pin2: "net.USB_DN" }} />
		</group>
		<group
			name="buck"
			schTitle="3.3V BUCK (TPS62933)"
			schX="0"
			schY="8"
			schSheetName={SHEET}
			pcbX={38.3}
			pcbY={3.99}
			pcbPositionMode="relative_to_board_anchor"
			schMaxTraceDistance="0.1"
		>
			<schematicbox
				{...buckBox}
				title="3.3V BUCK (TPS62933)"
				titleInside
				titleAlignment="top_left"
				titleFontSize={0.22}
				titleColor="#006464"
				strokeStyle="dashed"
			/>
			<Description text="3.3 V logic rail from the 5 V bus; 30 V-rated input." box={buckBox} />
			{/* 3.3V BUCK (TPS62933): the 30 V input rating covers a miswired 5 V source. */}
			<chip {...tps62933} layer="bottom" name="U2" pcbX={0} pcbY={0} pcbRotation={90} schX={-0.38} schY={0} connections={{
					RT: "net.GND",
					VIN: "net.VSYS",
					GND: "net.GND",
					SW: "net.SW",
					BST: "net.BST",
					SS: "net.SS",
					FB: "net.FB",
				}} noConnect={["EN"]} />
			<inductor {...ind1u_20pct_5a} layer="bottom" name="L1" pcbX={0.38} pcbY={-3.94} pcbRotation={90} schX={-3.22} schY={0} connections={{ pin1: "net.SW", pin2: "net.P3V3" }} />
			<resistor {...res220k_1pct} layer="bottom" name="R1" pcbX={-5.84} pcbY={-0.89} pcbRotation={180} schX={2.2} schY={1.6} schRotation={-90} connections={{ pin1: "net.P3V3", pin2: "net.FB" }} />
			<resistor {...res75k_1pct} layer="bottom" name="R2" pcbX={-4.57} pcbY={1.65} schX={3.8} schY={1.6} schRotation={-90} connections={{ pin1: "net.FB", pin2: "net.GND" }} />
			<capacitor {...cap10p50v} layer="bottom" name="C9" pcbX={-5.72} pcbY={-3.05} pcbRotation={180} schX={4.2} schY={-0.6} schRotation={-90} connections={{ pin1: "net.P3V3", pin2: "net.FB" }} />
			<capacitor {...cap100n50v} layer="bottom" name="C67" pcbX={-2.67} pcbY={-1.76} pcbRotation={90} schX={0.87} schY={1.6} schRotation={-90} connections={{ pin1: "net.BST", pin2: "net.SW" }} />
			<capacitor {...cap10n50v} layer="bottom" name="C68" pcbX={3.43} pcbY={-0.51} pcbRotation={-90} schX={-2.2} schY={-1.2} schRotation={-90} connections={{ pin1: "net.SS", pin2: "net.GND" }} />
			<capacitor {...cap22u25v} layer="bottom" name="C3" pcbX={-4.44} pcbY={-5.84} schX={1.5} schY={3.4} schRotation={-90} connections={{ pin1: "net.P3V3", pin2: "net.GND" }} />
			<capacitor {...cap22u25v} layer="bottom" name="C4" pcbX={-4.43} pcbY={-8.38} schX={3.1} schY={3.4} schRotation={-90} connections={{ pin1: "net.P3V3", pin2: "net.GND" }} />
			<capacitor {...cap100n50v} layer="bottom" name="C5" pcbX={-4.44} pcbY={-10.8} schX={4.7} schY={3.4} schRotation={-90} connections={{ pin1: "net.P3V3", pin2: "net.GND" }} />
			<capacitor {...cap22u25v} layer="bottom" name="C10" pcbX={0.38} pcbY={2.79} schX={-4.9} schY={2.2} schRotation={-90} connections={{ pin1: "net.VSYS", pin2: "net.GND" }} />
			<capacitor {...cap100n50v} layer="bottom" name="C64" pcbX={0.38} pcbY={5.33} schX={-3.9} schY={1.6} schRotation={-90} connections={{ pin1: "net.VSYS", pin2: "net.GND" }} />
		</group>
		<group
			name="portPowerBudget"
			schTitle="USB 5V EFUSE"
			schX="-14"
			schY="-4"
			schSheetName={SHEET}
			pcbX={-41.58}
			pcbY={16.84}
			pcbPositionMode="relative_to_board_anchor"
			schMaxTraceDistance="0.1"
		>
			<schematicbox
				{...portPowerBox}
				title="USB 5V EFUSE"
				titleInside
				titleAlignment="top_left"
				titleFontSize={0.22}
				titleColor="#006464"
				strokeStyle="dashed"
			/>
			<Description text="USB feeds the shared 5 V rail; blocks port-to-USB backfeed and limits total current." box={portPowerBox} position="below" />
			{/* USB sources the shared 5 V rail; the eFuse blocks port-to-USB backfeed. */}
			<chip {...tps25947} layer="bottom" name="U14" pcbX={0} pcbY={0} pcbRotation={-90} schX={0} schY={0.4} connections={{
					EN: "net.TPS_UV",
					OVLO: "net.TPS_OV",
					IN: "net.VBUS_C",
					OUT: "net.VSYS",
					GND: "net.GND",
					ILM: "net.TPS_ILM",
					ITIMER: "net.TPS_ITIMER",
				}} noConnect={["AUXOFF", "N_FLT", "DVDT"]} />
			{/* ILIM = 3334 / R_ILM => 1k = 3.33 A (3.0 A min) for the whole 5 V rail (board + ports). */}
			<resistor {...res1k_1pct} layer="bottom" name="R50" pcbX={0.02} pcbY={2.9} schX={2.25} schY={-0.6} schRotation={-90} connections={{ pin1: "net.TPS_ILM", pin2: "net.GND" }} />
			{/* Divider: UVLO rise ~4.41 V, OVLO rise ~5.75 V, above the 5.5 V USB-C VBUS maximum. */}
			<resistor {...res100k_1pct} layer="bottom" name="R51" pcbX={-1.52} pcbY={-7.85} pcbRotation={180} schX={3.5} schY={3.0} schRotation={-90} connections={{ pin1: "net.VBUS_C", pin2: "net.TPS_UV_SER" }} />
			<resistor {...res15k_1pct} layer="bottom" name="R57" pcbX={2.94} pcbY={-5.23} pcbRotation={180} schX={3.5} schY={1.8} schRotation={-90} connections={{ pin1: "net.TPS_UV_SER", pin2: "net.TPS_UV" }} />
			<resistor {...res10k_1pct} layer="bottom" name="R52" pcbX={0.49} pcbY={-2.77} schX={3.5} schY={0.6} schRotation={-90} connections={{ pin1: "net.TPS_UV", pin2: "net.TPS_OV" }} />
			<resistor {...res33k_1pct} layer="bottom" name="R53" pcbX={-1.51} pcbY={-5.23} schX={3.5} schY={-0.6} schRotation={-90} connections={{ pin1: "net.TPS_OV", pin2: "net.GND" }} />
			<capacitor {...cap1n50v} layer="bottom" name="C62" pcbX={3.05} pcbY={1.9} pcbRotation={-90} schX={3.8} schY={-3.4} schRotation={-90} connections={{ pin1: "net.TPS_ITIMER", pin2: "net.GND" }} />
		</group>
		<group
			name="busPower"
			schTitle="5V SYSTEM RAIL"
			schX="0"
			schY="-4"
			schSheetName={SHEET}
			pcbX={-43.33}
			pcbY={21.53}
			pcbPositionMode="relative_to_board_anchor"
			schMaxTraceDistance="0.1"
		>
			<schematicbox
				{...busBox}
				title="5V SYSTEM RAIL / BULK"
				titleInside
				titleAlignment="top_left"
				titleFontSize={0.22}
				titleColor="#006464"
				strokeStyle="dashed"
			/>
			<Description text="One 5 V rail (USB through the eFuse + ports); D1 clamps the shared rail." box={busBox} position="above" />
			<capacitor {...cap100u16v} layer="bottom" name="C61" pcbX={-0.28} pcbY={3.79} pcbRotation={90} schX={-1.0} schY={-2.8} schRotation={-90} connections={{ pin1: "net.VSYS", pin2: "net.GND" }} />
			<capacitor {...cap100n50v} layer="bottom" name="C53" pcbX={-1.75} pcbY={-1.02} pcbRotation={90} schX={0.0} schY={-2.8} schRotation={-90} connections={{ pin1: "net.VSYS", pin2: "net.GND" }} />
			<capacitor {...cap100u16v} layer="bottom" name="C58" pcbX={-1.81} pcbY={-5.86} pcbRotation={90} schX={1.0} schY={-2.8} schRotation={-90} connections={{ pin1: "net.VSYS", pin2: "net.GND" }} />
			<diode {...tvsSmbj65ca} layer="bottom" name="D1" pcbX={3.83} pcbY={3.09} pcbRotation={-90} schX={2.1} schY={-2.8} schRotation={90} variant="tvs" pinLabels={{ pin1: "anode", pin2: "cathode" }} connections={{ cathode: "net.VSYS", anode: "net.GND" }} />
		</group>
	</>
);
