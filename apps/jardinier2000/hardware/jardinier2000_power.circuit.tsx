// Power schematic sheet.
import { cap100n } from "./parts/cap_100n";
import { cap100u } from "./parts/cap_100u";
import { cap10p } from "./parts/cap_10p";
import { cap10u } from "./parts/cap_10u";
import { cap1u } from "./parts/cap_1u";
import { cap22u } from "./parts/cap_22u";
import { ch217 } from "./parts/ch217";
import { fuse4a } from "./parts/fuse_4a";
import { husb238 } from "./parts/husb238";
import { ind1u } from "./parts/ind_1u";
import { lm66100 } from "./parts/lm66100";
import { res100k } from "./parts/res_100k";
import { res150k } from "./parts/res_150k";
import { res1m } from "./parts/res_1m";
import { res22 } from "./parts/res_22";
import { res22k6 } from "./parts/res_22k6";
import { res33k } from "./parts/res_33k";
import { res40k2 } from "./parts/res_40k2";
import { res510k } from "./parts/res_510k";
import { res91k } from "./parts/res_91k";
import { tps2116 } from "./parts/tps2116";
import { tps631000 } from "./parts/tps631000";
import { usbC } from "./parts/usb_c";
import { usblc6 } from "./parts/usblc6";
import { Description } from "./schematic_description";

const usbCBox = { schX: 0.905, schY: 2.282, width: 10.43, height: 9.445 };
const buckBox = { schX: 1.157, schY: 1.332, width: 11.746, height: 6.265 };
const portPowerBox = { schX: -0.533, schY: -0.858, width: 8.508, height: 9.675 };
const busBox = { schX: -0.605, schY: 3.622, width: 11.63, height: 11.045 };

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
			exposedNets={["GND", "I2C_SCL", "I2C_SDA", "USB_DN", "USB_DP", "VBUS"]}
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
			<Description text="USB-C PD sink requests 5 V / 3 A; contract status on I2C 0x08." box={usbCBox} />
			<Description text="VSET=GND (5 V), ISET=22.6k (3 A). VSET must not float (20 V)." box={usbCBox} position="bottom" />
			{/* USB-C INPUT / PD / ESD / FUSE */}
			<chip {...usbC} layer="bottom"
				name="J1"
				pcbX={4.4}
				pcbY={7}
				pcbRotation={90}
				allowOffBoard
				pcbPositionMode="relative_to_board_anchor"
				connections={{
					EH1: "net.GND",
					EH2: "net.GND",
					EH3: "net.GND",
					EH4: "net.GND",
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
			<fuse {...fuse4a} layer="bottom" name="F1" pcbX={-4.2} pcbY={7} pcbRotation={0} pcbPositionMode="relative_to_board_anchor" currentRating="4A" voltageRating="15V" connections={{ pin1: "net.VBUS_C", pin2: "net.VBUS" }} />
			<chip {...usblc6} layer="bottom" name="U3" pcbX={-2} pcbY={0} pcbPositionMode="relative_to_board_anchor" pinLabels={{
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
			<chip {...husb238} layer="bottom" name="U8" pcbX={-13} pcbY={10} pcbPositionMode="relative_to_board_anchor" connections={{
					VIN: "net.VBUS_C",
					CC1: "net.CC1",
					CC2: "net.CC2",
					VSET: "net.GND",
					ISET: "net.PD_ISET",
					SDA: "net.I2C_SDA",
					SCL: "net.I2C_SCL",
					GND: "net.GND",
				}} noConnect={["D_POS", "D_NEG", "GATE"]} />
			<resistor {...res22k6} layer="bottom" name="R44" pcbX={-13} pcbY={6.8} pcbPositionMode="relative_to_board_anchor" schRotation={-90} resistance="22.6k" connections={{ pin1: "net.PD_ISET", pin2: "net.GND" }} />
			<capacitor {...cap1u} layer="bottom" name="C59" pcbX={-9} pcbY={2.5} pcbPositionMode="relative_to_board_anchor" capacitance="1uF" connections={{ pin1: "net.VBUS_C", pin2: "net.GND" }} />
			<resistor {...res22} layer="bottom" name="R5" pcbX={1.7} pcbY={-2} pcbPositionMode="relative_to_board_anchor" resistance="22R" connections={{ pin1: "net.USB_DP_ESD", pin2: "net.USB_DP" }} />
			<resistor {...res22} layer="bottom" name="R6" pcbX={5.9} pcbY={-2} pcbPositionMode="relative_to_board_anchor" resistance="22R" connections={{ pin1: "net.USB_DN_ESD", pin2: "net.USB_DN" }} />
			<capacitor {...cap22u} layer="bottom" name="C1" pcbX={-6} pcbY={-2} pcbPositionMode="relative_to_board_anchor" capacitance="22uF" connections={{ pin1: "net.VBUS", pin2: "net.GND" }} />
			<capacitor {...cap100n} layer="bottom" name="C2" pcbX={-10.2} pcbY={-2} pcbPositionMode="relative_to_board_anchor" capacitance="100nF" connections={{ pin1: "net.VBUS", pin2: "net.GND" }} />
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
			<chip {...tps631000} layer="bottom" name="U2" pinLabels={{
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
			<inductor {...ind1u} layer="bottom" name="L1" inductance="1uH" connections={{ pin1: "net.LX2", pin2: "net.LX1" }} />
			<resistor {...res510k} layer="bottom" name="R1" resistance="510k" connections={{ pin1: "net.P3V3", pin2: "net.FB" }} />
			<resistor {...res91k} layer="bottom" name="R2" resistance="91k" connections={{ pin1: "net.FB", pin2: "net.GND" }} />
			<capacitor {...cap22u} layer="bottom" name="C3" capacitance="22uF" connections={{ pin1: "net.P3V3", pin2: "net.GND" }} />
			<capacitor {...cap22u} layer="bottom" name="C4" capacitance="22uF" connections={{ pin1: "net.P3V3", pin2: "net.GND" }} />
			<capacitor {...cap100n} layer="bottom" name="C5" capacitance="100nF" connections={{ pin1: "net.P3V3", pin2: "net.GND" }} />
			<capacitor {...cap10p} layer="bottom" name="C9" capacitance="10pF" connections={{ pin1: "net.P3V3", pin2: "net.FB" }} />
			<capacitor {...cap22u} layer="bottom" name="C10" capacitance="22uF" connections={{ pin1: "net.P3V3", pin2: "net.GND" }} />
		</subcircuit>
		<subcircuit
			name="portPowerBudget"
			schTitle="PORT 5V SWITCH (CH217)"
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
				title="PORT 5V SWITCH (CH217)"
				titleInside
				titleAlignment="top_left"
				titleFontSize={0.22}
				titleColor="#006464"
				strokeStyle="dashed"
			/>
			<Description text="Lets USB source the port rail; blocks port-to-USB backfeed." box={portPowerBox} position="bottom" />
			{/* PORT 5V SWITCH (CH217) */}
			<chip {...ch217} layer="bottom" name="U14" pinLabels={{
					pin1: "VOUT",
					pin2: "GND",
					pin3: "FLAG_N",
					pin4: "EN_N",
					pin5: "ISET",
					pin6: "VIN",
				}} connections={{
					VOUT: "net.USB_PORT",
					GND: "net.GND",
					EN_N: "net.GND",
					FLAG_N: "net.PORT_PWR_FLT",
					ISET: "net.CH217_ISET",
					VIN: "net.VBUS",
				}} />
			<resistor {...res40k2} layer="bottom" name="R36" resistance="40.2k" schRotation={-90} connections={{ pin1: "net.CH217_ISET", pin2: "net.GND" }} />
			<resistor {...res100k} layer="bottom" name="R37" resistance="100k" schRotation={90} connections={{ pin1: "net.PORT_PWR_FLT", pin2: "net.P3V3" }} />
			<capacitor {...cap10u} layer="bottom" name="C44" capacitance="10uF" schRotation={-90} connections={{ pin1: "net.VBUS", pin2: "net.GND" }} />
			<capacitor {...cap10u} layer="bottom" name="C45" capacitance="10uF" schRotation={-90} connections={{ pin1: "net.USB_PORT", pin2: "net.GND" }} />
			<capacitor {...cap100n} layer="bottom" name="C46" capacitance="100nF" schRotation={-90} connections={{ pin1: "net.PORT_PWR_FLT", pin2: "net.GND" }} />
			{/* USB may source the port rail, but the port rail may not backfeed USB. */}
			<chip {...lm66100} layer="bottom" name="U16" pinLabels={{
					pin1: "VIN",
					pin2: "GND",
					pin3: "CE_N",
					pin4: "NC",
					pin5: "ST",
					pin6: "VOUT",
				}} connections={{
					VIN: "net.USB_PORT",
					GND: "net.GND",
					CE_N: "net.PORT_5V",
					VOUT: "net.PORT_5V",
				}} noConnect={["NC", "ST"]} />
			<capacitor {...cap10u} layer="bottom" name="C49" capacitance="10uF" schRotation={-90} connections={{ pin1: "net.PORT_5V", pin2: "net.GND" }} />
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
			<Description text="USB priority: USB powers the board while above ~4.0V; the port rail takes over below that." box={busBox} />
			{/* USB priority: MODE=VBUS, PR1 divider ~4.03V, ST resistor adds hysteresis. */}
			<chip {...tps2116} layer="bottom" name="U31" pinLabels={{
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
			<capacitor {...cap1u} layer="bottom" name="C56" capacitance="1uF" connections={{ pin1: "net.VBUS", pin2: "net.GND" }} />
			<capacitor {...cap1u} layer="bottom" name="C57" capacitance="1uF" connections={{ pin1: "net.PORT_5V", pin2: "net.GND" }} />
			<capacitor {...cap22u} layer="bottom" name="C61" capacitance="22uF" connections={{ pin1: "net.PORT_5V", pin2: "net.GND" }} />
			<resistor {...res100k} layer="bottom" name="R47" resistance="100k" connections={{ pin1: "net.VBUS", pin2: "net.PR1_MUX" }} />
			<resistor {...res33k} layer="bottom" name="R48" resistance="33k" connections={{ pin1: "net.PR1_MUX", pin2: "net.GND" }} />
			<resistor {...res1m} layer="bottom" name="R49" resistance="1M" connections={{ pin1: "net.PR1_MUX", pin2: "net.PWR_MUX_ST" }} />
			<capacitor {...cap100n} layer="bottom" name="C60" capacitance="100nF" connections={{ pin1: "net.PR1_MUX", pin2: "net.GND" }} />
			<resistor {...res100k} layer="bottom" name="R45" resistance="100k" connections={{ pin1: "net.VBUS", pin2: "net.VBUS_PRESENT" }} />
			<resistor {...res150k} layer="bottom" name="R46" resistance="150k" connections={{ pin1: "net.VBUS_PRESENT", pin2: "net.GND" }} />
			<capacitor {...cap10u} layer="bottom" name="C50" capacitance="10uF" connections={{ pin1: "net.VSYS", pin2: "net.GND" }} />
			<capacitor {...cap22u} layer="bottom" name="C51" capacitance="22uF" connections={{ pin1: "net.VSYS", pin2: "net.GND" }} />
			<capacitor {...cap100n} layer="bottom" name="C52" capacitance="100nF" connections={{ pin1: "net.VBUS_PRESENT", pin2: "net.GND" }} />
			<capacitor {...cap100n} layer="bottom" name="C53" capacitance="100nF" connections={{ pin1: "net.VSYS", pin2: "net.GND" }} />
			<capacitor {...cap100u} layer="bottom" name="C58" capacitance="100uF" connections={{ pin1: "net.VSYS", pin2: "net.GND" }} />
		</subcircuit>
	</>
);
