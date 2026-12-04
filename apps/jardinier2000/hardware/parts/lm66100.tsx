const footprint = (
<footprint>
        <smtpad portHints={["pin1"]} pcbX="-0.649986mm" pcbY="-1.100074mm" width="0.350012mm" height="0.850011mm" shape="rect" />
<smtpad portHints={["pin2"]} pcbX="0mm" pcbY="-1.100074mm" width="0.350012mm" height="0.850011mm" shape="rect" />
<smtpad portHints={["pin3"]} pcbX="0.649986mm" pcbY="-1.100074mm" width="0.350012mm" height="0.850011mm" shape="rect" />
<smtpad portHints={["pin4"]} pcbX="0.649986mm" pcbY="1.100074mm" width="0.350012mm" height="0.850011mm" shape="rect" />
<smtpad portHints={["pin5"]} pcbX="0mm" pcbY="1.100074mm" width="0.350012mm" height="0.850011mm" shape="rect" />
<smtpad portHints={["pin6"]} pcbX="-0.649986mm" pcbY="1.100074mm" width="0.350012mm" height="0.850011mm" shape="rect" />
<silkscreenpath route={[{"x":-0.999998000000005,"y":0.4999990000000025},{"x":-0.999998000000005,"y":-0.48999140000000807},{"x":0.9999979999998914,"y":-0.48999140000000807},{"x":0.9999979999998914,"y":0.48999140000000807},{"x":0.9899903999998969,"y":0.4999990000000025},{"x":-0.999998000000005,"y":0.4999990000000025}]} />
<silkscreencircle pcbX="-1.070102mm" pcbY="-0.910082mm" radius="0.050038mm" />
<silkscreencircle pcbX="-0.780034mm" pcbY="-0.260096mm" radius="0.050038mm" />
<silkscreentext text="{NAME}" pcbX="-0.0635mm" pcbY="2.524mm" anchorAlignment="center" fontSize="1mm" />
<courtyardoutline outline={[{"x":-1.249998000000005,"y":1.7750795000000608},{"x":1.2499979999998914,"y":1.7750795000000608},{"x":1.2499979999998914,"y":-1.775079499999947},{"x":-1.249998000000005,"y":-1.775079499999947},{"x":-1.249998000000005,"y":1.7750795000000608}]} />
      </footprint>
)

export const lm66100 = {
  supplierPartNumbers: {
    jlcpcb: ["C2869734"],
  },
  manufacturerPartNumber: "LM66100DCKR",
  pinAttributes: {
    pin1: {requiresPower: true, requiresVoltage: "5V"},
    pin2: {requiresGround: true},
    pin6: {providesPower: true},
  },
  footprint,
} as const;
