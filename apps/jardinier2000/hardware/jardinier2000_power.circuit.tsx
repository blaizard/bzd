// Power schematic sheet.
import { cap100n50v } from "./parts/cap_100n_50v";
import { cap100u16v } from "./parts/cap_100u_16v";
import { cap10n50v } from "./parts/cap_10n_50v";
import { cap10p50v } from "./parts/cap_10p_50v";
import { cap10u25v } from "./parts/cap_10u_25v";
import { cap1n50v } from "./parts/cap_1n_50v";
import { cap1u50v } from "./parts/cap_1u_50v";
import { cap22u25v } from "./parts/cap_22u_25v";
import { cap4u7_50v } from "./parts/cap_4u7_50v";
import { fuse4a } from "./parts/fuse_4a";
import { ind1u_20pct_5a } from "./parts/ind_1u_20pct_5a";
import { res100k_1pct } from "./parts/res_100k_1pct";
import { res10k_1pct } from "./parts/res_10k_1pct";
import { res150k_1pct } from "./parts/res_150k_1pct";
import { res15k_1pct } from "./parts/res_15k_1pct";
import { res1k5_1pct } from "./parts/res_1k5_1pct";
import { res1m_1pct } from "./parts/res_1m_1pct";
import { res22_1pct } from "./parts/res_22_1pct";
import { res33k_1pct } from "./parts/res_33k_1pct";
import { res470k_1pct } from "./parts/res_470k_1pct";
import { res5k1_1pct } from "./parts/res_5k1_1pct";
import { res68k_1pct } from "./parts/res_68k_1pct";
import { tps2116 } from "./parts/tps2116";
import { tps25947 } from "./parts/tps25947";
import { tps631000 } from "./parts/tps631000";
import { usbC } from "./parts/usb_c";
import { usblc6 } from "./parts/usblc6";
import { Description } from "./schematic_description";

const usbCBox = { schX: 1.3, schY: 3.25, width: 10.3, height: 9.5 };
const buckBox = { schX: -0.1, schY: 1.3, width: 11.9, height: 6.4 };
const portPowerBox = { schX: 0.1, schY: -0.4, width: 9.7, height: 8.2 };
const busBox = { schX: -0.4, schY: 0, width: 9.3, height: 9.0 };

export const POWER_SHEET_NAME = "Power";

const SHEET = POWER_SHEET_NAME;

export const PowerSheet = () => (
	<>
		<subcircuit
			name="usbCInput"
			schTitle="USB-C INPUT / PD / ESD / FUSE"
			schX="-14"
			schY="8"
			schSheetName={SHEET}
			pcbX={40}
			pcbY={-22}
			pcbPositionMode="relative_to_board_anchor"
			exposedNets={["GND", "USB_DN", "USB_DP", "VBUS"]}
		>
			<schematicbox
				{...usbCBox}
				title="USB-C INPUT / PD / ESD / FUSE"
				titleInside
				titleAlignment="top_left"
				titleFontSize={0.22}
				titleColor="#006464"
				strokeStyle="dashed"
			/>
			<Description text="USB-C 5V sink (5.1k Rd on CC1/CC2); no PD negotiation." box={usbCBox} />
			<Description text="Source current is the CC advertisement (default/1.5A/3A); VBUS is 5V." box={usbCBox} position="bottom" />
			{/* USB-C INPUT / PD / ESD / FUSE */}
			<chip {...usbC} layer="bottom"
				name="J1" schX={-0.2} schY={5.2}
				pcbX={4.4}
				pcbY={7}
				pcbRotation={90}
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
			<fuse {...fuse4a} layer="bottom" name="F1" schX={-0.2} schY={3} pcbX={-4.2} pcbY={7} pcbRotation={0} pcbPositionMode="relative_to_board_anchor" currentRating="4A" voltageRating="15V" connections={{ pin1: "net.VBUS_C", pin2: "net.VBUS" }} />
			<chip {...usblc6} layer="bottom" name="U3" schX={3.6} schY={3.8} pcbX={-2} pcbY={0} pcbPositionMode="relative_to_board_anchor" pinLabels={{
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
			<resistor {...res5k1_1pct} layer="bottom" name="R3" schX={2.2} schY={5.4} schRotation={-90} pcbX={-13} pcbY={10} pcbPositionMode="relative_to_board_anchor" connections={{ pin1: "net.CC1", pin2: "net.GND" }} />
			<resistor {...res5k1_1pct} layer="bottom" name="R4" schX={-1.2} schY={1.2} schRotation={-90} pcbX={-13} pcbY={6.8} pcbPositionMode="relative_to_board_anchor" connections={{ pin1: "net.CC2", pin2: "net.GND" }} />
			<capacitor {...cap100n50v} layer="bottom" name="C59" schRotation={-90} schX={1.8} schY={-0.4} pcbX={-3} pcbY={-3} pcbPositionMode="relative_to_board_anchor" connections={{ pin1: "net.VBUS_C", pin2: "net.GND" }} />
			<resistor {...res22_1pct} layer="bottom" name="R5" schX={3.52} schY={1.2} pcbX={1.7} pcbY={-2} pcbPositionMode="relative_to_board_anchor" connections={{ pin1: "net.USB_DP_ESD", pin2: "net.USB_DP" }} />
			<resistor {...res22_1pct} layer="bottom" name="R6" schX={5.28} schY={1.2} pcbX={5.9} pcbY={-2} pcbPositionMode="relative_to_board_anchor" connections={{ pin1: "net.USB_DN_ESD", pin2: "net.USB_DN" }} />
			<capacitor {...cap100n50v} layer="bottom" name="C2" schX={-2.67} schY={-0.4} schRotation={-90} pcbX={-10.2} pcbY={-2} pcbPositionMode="relative_to_board_anchor" connections={{ pin1: "net.VBUS", pin2: "net.GND" }} />
		</subcircuit>
		<subcircuit
			name="buckBoost"
			schTitle="3.3V BUCK-BOOST (TPS631000)"
			schX="0"
			schY="8"
			schSheetName={SHEET}
			pcbX={-18}
			pcbY={-8}
			pcbPositionMode="relative_to_board_anchor"
			exposedNets={["GND", "P3V3", "VSYS"]}
		>
			<schematicbox
				{...buckBox}
				title="3.3V BUCK-BOOST (TPS631000)"
				titleInside
				titleAlignment="top_left"
				titleFontSize={0.22}
				titleColor="#006464"
				strokeStyle="dashed"
			/>
			<Description text="3.3 V logic rail from the 5 V bus; rides through input sags." box={buckBox} />
			{/* 3.3V BUCK-BOOST (TPS631000) */}
			<chip {...tps631000} layer="bottom" name="U2" schX={-0.38} schY={0} pinLabels={{
					pin1: "VOUT",
					pin2: "LX2",
					pin3: "LX1",
					pin4: "VIN",
					pin5: "EN",
					pin6: "MODE",
					pin7: "GND",
					pin8: "FB",
				}} connections={{
					VOUT: "net.P3V3",
					LX2: "net.LX2",
					LX1: "net.LX1",
					VIN: "net.VSYS",
					EN: "net.VSYS",
					MODE: "net.GND",
					GND: "net.GND",
					FB: "net.FB",
				}} />
			<inductor {...ind1u_20pct_5a} layer="bottom" name="L1" schX={-3.22} schY={0} connections={{ pin1: "net.LX2", pin2: "net.LX1" }} />
			<resistor {...res470k_1pct} layer="bottom" name="R1" schX={2.2} schY={1.6} schRotation={-90} connections={{ pin1: "net.P3V3", pin2: "net.FB_SER" }} />
			<resistor {...res68k_1pct} layer="bottom" name="R58" schX={0.6} schY={1.6} schRotation={-90} connections={{ pin1: "net.FB_SER", pin2: "net.FB" }} />
			<resistor {...res100k_1pct} layer="bottom" name="R2" schX={3.8} schY={1.6} schRotation={-90} connections={{ pin1: "net.FB", pin2: "net.GND" }} />
			<capacitor {...cap22u25v} layer="bottom" name="C3" schX={1.5} schY={3.4} schRotation={-90} connections={{ pin1: "net.P3V3", pin2: "net.GND" }} />
			<capacitor {...cap22u25v} layer="bottom" name="C4" schX={3.1} schY={3.4} schRotation={-90} connections={{ pin1: "net.P3V3", pin2: "net.GND" }} />
			<capacitor {...cap100n50v} layer="bottom" name="C5" schX={4.7} schY={3.4} schRotation={-90} connections={{ pin1: "net.P3V3", pin2: "net.GND" }} />
			<capacitor {...cap10p50v} layer="bottom" name="C9" schX={4.2} schY={-0.6} schRotation={-90} connections={{ pin1: "net.P3V3", pin2: "net.FB" }} />
			<capacitor {...cap22u25v} layer="bottom" name="C10" schX={-4.9} schY={3} schRotation={-90} connections={{ pin1: "net.VSYS", pin2: "net.GND" }} />
			<capacitor {...cap100n50v} layer="bottom" name="C64" schX={-3.9} schY={1.6} schRotation={-90} connections={{ pin1: "net.VSYS", pin2: "net.GND" }} />
		</subcircuit>
		<subcircuit
			name="portPowerBudget"
			schTitle="PORT 5V SWITCH (TPS25947)"
			schX="-14"
			schY="-4"
			schSheetName={SHEET}
			pcbX={42}
			pcbY={18}
			pcbPositionMode="relative_to_board_anchor"
			exposedNets={["GND", "P3V3", "PORT_5V", "PORT_PWR_FLT", "VBUS"]}
		>
			<schematicbox
				{...portPowerBox}
				title="PORT 5V SWITCH (TPS25947)"
				titleInside
				titleAlignment="top_left"
				titleFontSize={0.22}
				titleColor="#006464"
				strokeStyle="dashed"
			/>
			<Description text="Lets USB source the port rail; blocks port-to-USB backfeed." box={portPowerBox} position="bottom" />
			{/* USB may source the port rail, but the port rail may not backfeed USB. */}
			<chip {...tps25947} layer="bottom" name="U14" schX={0} schY={0.4} connections={{
					EN: "net.TPS_UV",
					OVLO: "net.TPS_OV",
					IN: "net.VBUS",
					OUT: "net.PORT_5V",
					N_FLT: "net.PORT_PWR_FLT",
					DVDT: "net.TPS_DVDT",
					GND: "net.GND",
					ILM: "net.TPS_ILM",
					ITIMER: "net.TPS_ITIMER",
				}} noConnect={["AUXOFF"]} />
			<resistor {...res1k5_1pct} layer="bottom" name="R50" schX={2.25} schY={-0.6} schRotation={-90} connections={{ pin1: "net.TPS_ILM", pin2: "net.GND" }} />
			{/* Divider: UVLO rise ~4.41 V, OVLO rise ~5.75 V, above the 5.5 V USB-C VBUS maximum. */}
			<resistor {...res100k_1pct} layer="bottom" name="R51" schX={-3.6} schY={3.0} schRotation={-90} connections={{ pin1: "net.VBUS", pin2: "net.TPS_UV_SER" }} />
			<resistor {...res15k_1pct} layer="bottom" name="R57" schX={-3.6} schY={1.8} schRotation={-90} connections={{ pin1: "net.TPS_UV_SER", pin2: "net.TPS_UV" }} />
			<resistor {...res10k_1pct} layer="bottom" name="R52" schX={-3.6} schY={0.6} schRotation={-90} connections={{ pin1: "net.TPS_UV", pin2: "net.TPS_OV" }} />
			<resistor {...res33k_1pct} layer="bottom" name="R53" schX={-3.28} schY={-0.6} schRotation={-90} connections={{ pin1: "net.TPS_OV", pin2: "net.GND" }} />
			<resistor {...res100k_1pct} layer="bottom" name="R37" schX={2.6} schY={2.6} schRotation={90} connections={{ pin1: "net.PORT_PWR_FLT", pin2: "net.P3V3" }} />
			<capacitor {...cap4u7_50v} layer="bottom" name="C44" schX={-2.4} schY={-3.4} schRotation={-90} connections={{ pin1: "net.VBUS", pin2: "net.GND" }} />
			<capacitor {...cap10n50v} layer="bottom" name="C45" schX={-0.8} schY={-3.4} schRotation={-90} connections={{ pin1: "net.TPS_DVDT", pin2: "net.GND" }} />
			<capacitor {...cap100n50v} layer="bottom" name="C46" schX={0.8} schY={-3.4} schRotation={-90} connections={{ pin1: "net.PORT_PWR_FLT", pin2: "net.GND" }} />
			<capacitor {...cap10u25v} layer="bottom" name="C49" schX={2.55} schY={-3.4} schRotation={-90} connections={{ pin1: "net.PORT_5V", pin2: "net.GND" }} />
			<capacitor {...cap1n50v} layer="bottom" name="C62" schX={3.8} schY={-3.4} schRotation={-90} connections={{ pin1: "net.TPS_ITIMER", pin2: "net.GND" }} />
		</subcircuit>
		<subcircuit
			name="busPower"
			schTitle="POWER PATH / SOURCE MUX"
			schX="0"
			schY="-4"
			schSheetName={SHEET}
			pcbX={0}
			pcbY={-8}
			pcbPositionMode="relative_to_board_anchor"
			exposedNets={["GND", "VBUS", "PORT_5V", "VSYS", "VBUS_PRESENT"]}
		>
			<schematicbox
				{...busBox}
				title="POWER PATH / SOURCE MUX"
				titleInside
				titleAlignment="top_left"
				titleFontSize={0.22}
				titleColor="#006464"
				strokeStyle="dashed"
			/>
			<Description text="USB priority: USB powers the board while above ~4.0V; the port rail takes over below that." box={busBox} position="above" />
			{/* USB priority: MODE=VBUS, PR1 divider ~4.03V, ST resistor adds hysteresis. */}
			<chip {...tps2116} layer="bottom" name="U31" schX={-0.26} schY={0} pinLabels={{
					pin1: "GND",
					pin2: "VOUT1",
					pin3: "VIN1",
					pin4: "PR1",
					pin5: "MODE",
					pin6: "VIN2",
					pin7: "VOUT2",
					pin8: "ST",
				}} connections={{
					GND: "net.GND",
					VOUT1: "net.VSYS",
					VIN1: "net.VBUS",
					PR1: "net.PR1_MUX",
					MODE: "net.VBUS",
					VIN2: "net.PORT_5V",
					VOUT2: "net.VSYS",
					ST: "net.PWR_MUX_ST",
				}} />
			<capacitor {...cap1u50v} layer="bottom" name="C56" schX={-3.92} schY={3.4} schRotation={-90} connections={{ pin1: "net.VBUS", pin2: "net.GND" }} />
			<capacitor {...cap1u50v} layer="bottom" name="C57" schX={-3.9} schY={-2.8} schRotation={-90} connections={{ pin1: "net.PORT_5V", pin2: "net.GND" }} />
			<capacitor {...cap22u25v} layer="bottom" name="C61" schX={-2.9} schY={-2.8} schRotation={-90} connections={{ pin1: "net.PORT_5V", pin2: "net.GND" }} />
			<resistor {...res100k_1pct} layer="bottom" name="R47" schX={-1.8} schY={3.4} schRotation={-90} connections={{ pin1: "net.VBUS", pin2: "net.PR1_MUX" }} />
			<resistor {...res33k_1pct} layer="bottom" name="R48" schX={-1.8} schY={2} schRotation={-90} connections={{ pin1: "net.PR1_MUX", pin2: "net.GND" }} />
			<resistor {...res1m_1pct} layer="bottom" name="R49" schX={-0.48} schY={3.4} connections={{ pin1: "net.PR1_MUX", pin2: "net.PWR_MUX_ST" }} />
			<capacitor {...cap1n50v} layer="bottom" name="C60" schX={0} schY={2} schRotation={-90} connections={{ pin1: "net.PR1_MUX", pin2: "net.GND" }} />
			<resistor {...res100k_1pct} layer="bottom" name="R45" schX={1.4} schY={3.4} connections={{ pin1: "net.VBUS", pin2: "net.VBUS_PRESENT" }} />
			<resistor {...res150k_1pct} layer="bottom" name="R46" schX={3.08} schY={2} schRotation={-90} connections={{ pin1: "net.VBUS_PRESENT", pin2: "net.GND" }} />
			<capacitor {...cap10u25v} layer="bottom" name="C50" schX={0} schY={-2.8} schRotation={-90} connections={{ pin1: "net.VSYS", pin2: "net.GND" }} />
			<capacitor {...cap22u25v} layer="bottom" name="C51" schX={1.0} schY={-2.8} schRotation={-90} connections={{ pin1: "net.VSYS", pin2: "net.GND" }} />
			<capacitor {...cap100n50v} layer="bottom" name="C52" schX={-3.27} schY={2} schRotation={-90} connections={{ pin1: "net.VBUS_PRESENT", pin2: "net.GND" }} />
			<capacitor {...cap100n50v} layer="bottom" name="C53" schX={2.0} schY={-2.8} schRotation={-90} connections={{ pin1: "net.VSYS", pin2: "net.GND" }} />
			<capacitor {...cap100u16v} layer="bottom" name="C58" schX={3.0} schY={-2.8} schRotation={-90} connections={{ pin1: "net.VSYS", pin2: "net.GND" }} />
		</subcircuit>
	</>
);
