import type { ChipProps } from "@tscircuit/props"

const pinLabels = {
  pin1: ["RT"],
  pin2: ["EN"],
  pin3: ["VIN"],
  pin4: ["GND"],
  pin5: ["SW"],
  pin6: ["BST"],
  pin7: ["SS"],
  pin8: ["FB"],
} as const

const pinAttributes = {
  pin2: {isInput: true},
  pin3: {requiresPower: true, requiresVoltage: "5V", mustBeConnected: true},
  pin4: {requiresGround: true, mustBeConnected: true},
  pin5: {providesPower: true},
} satisfies NonNullable<ChipProps["pinAttributes"]>

const footprint = (
<footprint>
        <smtpad portHints={["pin1"]} pcbX="-0.750062mm" pcbY="-0.64008mm" width="0.2800096mm" height="0.6800088mm" shape="rect" />
<smtpad portHints={["pin2"]} pcbX="-0.249936mm" pcbY="-0.64008mm" width="0.2800096mm" height="0.6800088mm" shape="rect" />
<smtpad portHints={["pin3"]} pcbX="0.249936mm" pcbY="-0.64008mm" width="0.2800096mm" height="0.6800088mm" shape="rect" />
<smtpad portHints={["pin4"]} pcbX="0.750062mm" pcbY="-0.64008mm" width="0.2800096mm" height="0.6800088mm" shape="rect" />
<smtpad portHints={["pin5"]} pcbX="0.750062mm" pcbY="0.64008mm" width="0.2800096mm" height="0.6800088mm" shape="rect" />
<smtpad portHints={["pin6"]} pcbX="0.249936mm" pcbY="0.64008mm" width="0.2800096mm" height="0.6800088mm" shape="rect" />
<smtpad portHints={["pin7"]} pcbX="-0.249936mm" pcbY="0.64008mm" width="0.2800096mm" height="0.6800088mm" shape="rect" />
<smtpad portHints={["pin8"]} pcbX="-0.750062mm" pcbY="0.64008mm" width="0.2800096mm" height="0.6800088mm" shape="rect" />
<silkscreenpath route={[{"x":1.1430000000000007,"y":-0.5080000000000098},{"x":1.1430000000000007,"y":-0.5080000000000098},{"x":1.1430000000000007,"y":0.5079999999999956},{"x":1.1430000000000007,"y":0.5079999999999956}]} />
<silkscreenpath route={[{"x":-1.1430000000000007,"y":0.5079999999999956},{"x":-1.1430000000000007,"y":-0.5080000000000098}]} />
<silkscreencircle pcbX="-1.199896mm" pcbY="-0.850138mm" radius="0.07493mm" />
<silkscreentext text="{NAME}" pcbX="-0.0635mm" pcbY="1.9906mm" anchorAlignment="center" fontSize="1mm" />
<courtyardoutline outline={[{"x":-1.300010599999979,"y":1.2300843999999813},{"x":1.2999851999999947,"y":1.2300843999999813},{"x":1.2999851999999947,"y":-1.2300843999999955},{"x":-1.300010599999979,"y":-1.2300843999999955},{"x":-1.300010599999979,"y":1.2300843999999813}]} />
      </footprint>
)

export const tps62933 = {
  supplierPartNumbers: {
    jlcpcb: ["C3200405"],
  },
  manufacturerPartNumber: "TPS62933DRLR",
  cadModel: { jscad: { type: "cuboid", size: [2.1, 1.6, 0.6] }, positionOffset: { x: 0, y: 0, z: -0.3 } },
  pinLabels,
  pinAttributes,
  footprint,
} as const;
