import type { ChipProps } from "@tscircuit/props"

const pinLabels = {
  pin13: ["EH"],
  pin14: ["GND1","B12A1"],
  pin15: ["VBUS1","A4B9"],
  pin16: ["GND2","B1A12"],
  pin17: ["VBUS2","A9B4"],
  pin18: ["CC2","B5"],
  pin19: ["SBU1","A8"],
  pin20: ["DP2","B6"],
  pin21: ["DN1","A7"],
  pin22: ["DP1","A6"],
  pin23: ["DN2","B7"],
  pin24: ["CC1","A5"],
  pin25: ["SBU2","B8"],
  pin26: ["EH2"]
} as const

const pinAttributes = {
  pin13: {isPassive: true, requiresGround: true},
  pin14: {requiresGround: true},
  pin15: {requiresPower: true, requiresVoltage: "5V"},
  pin16: {requiresGround: true},
  pin17: {requiresPower: true, requiresVoltage: "5V"},
  pin18: {isPassive: true},
  pin19: {isPassive: true},
  pin20: {isPassive: true},
  pin21: {isPassive: true},
  pin22: {isPassive: true},
  pin23: {isPassive: true},
  pin24: {isPassive: true},
  pin25: {isPassive: true},
  pin26: {isPassive: true, requiresGround: true}
} satisfies NonNullable<ChipProps["pinAttributes"]>

const footprint = (
<footprint>
        <hole pcbX="-5.149977mm" pcbY="-1.2062968mm" diameter="0.700024mm" />
<hole pcbX="5.149977mm" pcbY="-1.2062968mm" diameter="0.700024mm" />
<smtpad portHints={["pin14"]} pcbX="-3.209925mm" pcbY="2.0238212mm" width="0.5999988mm" height="0.999998mm" shape="rect" />
<smtpad portHints={["pin15"]} pcbX="-2.410079mm" pcbY="2.0238212mm" width="0.5999988mm" height="0.999998mm" shape="rect" />
<smtpad portHints={["pin16"]} pcbX="3.209925mm" pcbY="2.0235672mm" width="0.5999988mm" height="0.999998mm" shape="rect" />
<smtpad portHints={["pin17"]} pcbX="2.410079mm" pcbY="2.0235672mm" width="0.5999988mm" height="0.999998mm" shape="rect" />
<smtpad portHints={["pin18"]} pcbX="1.749933mm" pcbY="2.0235672mm" width="0.2999994mm" height="0.999998mm" shape="rect" />
<smtpad portHints={["pin19"]} pcbX="1.250061mm" pcbY="2.0235672mm" width="0.2999994mm" height="0.999998mm" shape="rect" />
<smtpad portHints={["pin20"]} pcbX="0.749935mm" pcbY="2.0235672mm" width="0.2999994mm" height="0.999998mm" shape="rect" />
<smtpad portHints={["pin21"]} pcbX="0.250063mm" pcbY="2.0220432mm" width="0.2999994mm" height="0.999998mm" shape="rect" />
<smtpad portHints={["pin22"]} pcbX="-0.250063mm" pcbY="2.0235672mm" width="0.2999994mm" height="0.999998mm" shape="rect" />
<smtpad portHints={["pin23"]} pcbX="-0.749935mm" pcbY="2.0220432mm" width="0.2999994mm" height="0.999998mm" shape="rect" />
<smtpad portHints={["pin24"]} pcbX="-1.250061mm" pcbY="2.0235672mm" width="0.2999994mm" height="0.999998mm" shape="rect" />
<smtpad portHints={["pin25"]} pcbX="-1.749933mm" pcbY="2.0235672mm" width="0.2999994mm" height="0.999998mm" shape="rect" />
<smtpad portHints={["pin13"]} pcbX="-5.624957mm" pcbY="-1.2238228mm" width="1.5500096mm" height="2.5999948mm" shape="rect" />
<smtpad portHints={["pin26"]} pcbX="5.624957mm" pcbY="-1.1938508mm" width="1.5500096mm" height="2.5999948mm" shape="rect" />
<silkscreenpath route={[{"x":-5.139944000000014,"y":-1.481226399999855},{"x":-5.344999168268487,"y":-1.3962897682685025},{"x":-5.429935800000067,"y":-1.1912346000000298}]} />
<silkscreenpath route={[{"x":-5.429935799999839,"y":-1.1712448000000677},{"x":-5.359640080175836,"y":-1.0015359198240503},{"x":-5.189931200000046,"y":-0.9312402000000475}]} />
<silkscreenpath route={[{"x":5.140096399999948,"y":-1.482191599999851},{"x":5.345142588534941,"y":-1.3972639487211609},{"x":5.430088200000114,"y":-1.192225199999939}]} />
<silkscreenpath route={[{"x":5.430088200000114,"y":-1.1722353999998631},{"x":5.359801460669814,"y":-1.002535499448868},{"x":5.190109000000007,"y":-0.9322307999999566}]} />
<silkscreenpath route={[{"x":4.474184599999944,"y":-3.8062662000000955},{"x":4.474184599999944,"y":1.2937490000001617}]} />
<silkscreenpath route={[{"x":-4.506518799999981,"y":-3.8062662000000955},{"x":-4.506518799999981,"y":1.2937490000001617}]} />
<silkscreenpath route={[{"x":-4.506518799999981,"y":1.2937490000001617},{"x":4.474184599999944,"y":1.2937490000001617}]} />
<silkscreenpath route={[{"x":-5.219928600000003,"y":-3.8062662000000955},{"x":-4.506518799999981,"y":-3.8062662000000955}]} />
<silkscreenpath route={[{"x":4.5020483999999215,"y":-5.206263400000012},{"x":4.5020483999999215,"y":-4.206265399999893}]} />
<silkscreenpath route={[{"x":-4.501946799999928,"y":-5.206263400000012},{"x":-4.501946799999928,"y":-4.206265399999893}]} />
<silkscreenpath route={[{"x":-4.199940799999922,"y":-6.156274199999984},{"x":4.200042400000029,"y":-6.156274199999984}]} />
<silkscreenpath route={[{"x":-4.199940799999922,"y":-5.206263400000012},{"x":-4.199940799999922,"y":-6.156274199999984}]} />
<silkscreenpath route={[{"x":4.200042400000029,"y":-5.206263400000012},{"x":4.200042400000029,"y":-6.156274199999984}]} />
<silkscreenpath route={[{"x":-4.501946799999928,"y":-5.206263400000012},{"x":4.5020483999999215,"y":-5.206263400000012}]} />
<silkscreenpath route={[{"x":-5.219928600000003,"y":-3.8062662000000955},{"x":5.207050799999934,"y":-3.8062662000000955}]} />
<silkscreenpath route={[{"x":5.2200301999999965,"y":-4.206265399999893},{"x":5.220055600000137,"y":-3.8062662000000955}]} />
<silkscreenpath route={[{"x":-5.219928600000003,"y":-4.206265399999893},{"x":-5.219928600000003,"y":-3.8062662000000955}]} />
<silkscreenpath route={[{"x":-5.219928600000003,"y":-4.206265399999893},{"x":5.2200301999999965,"y":-4.206265399999893}]} />
<silkscreentext text="{NAME}" pcbX="0.005207mm" pcbY="3.5226772mm" anchorAlignment="center" fontSize="1mm" />
<courtyardoutline outline={[{"x":-6.6499617999999145,"y":2.7738202000000456},{"x":6.649961800000028,"y":2.7738202000000456},{"x":6.649961800000028,"y":-6.388214800000014},{"x":-6.6499617999999145,"y":-6.388214800000014},{"x":-6.6499617999999145,"y":2.7738202000000456}]} />
      </footprint>
)

export const usbC = {
  supplierPartNumbers: {
    jlcpcb: ["C3020046"],
  },
  manufacturerPartNumber: "TYPE-C 16PFS 2JCB1.2-H6.5 IPX8",
  cadModel: { jscad: { type: "cuboid", size: [9, 7.3, 3.3] }, positionOffset: { x: 0, y: 0, z: -1.65 } },
  pinLabels,
  pinAttributes,
  footprint,
} as const;
