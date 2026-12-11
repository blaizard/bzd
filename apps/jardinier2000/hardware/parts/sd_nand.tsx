const footprint = (
<footprint>
        <smtpad portHints={["pin5"]} pcbX="3.424936mm" pcbY="-1.905mm" width="0.999998mm" height="0.6999986mm" shape="rect" />
<smtpad portHints={["pin6"]} pcbX="3.424936mm" pcbY="-0.635mm" width="0.999998mm" height="0.6999986mm" shape="rect" />
<smtpad portHints={["pin7"]} pcbX="3.424936mm" pcbY="0.635mm" width="0.999998mm" height="0.6999986mm" shape="rect" />
<smtpad portHints={["pin8"]} pcbX="3.424936mm" pcbY="1.905mm" width="0.999998mm" height="0.6999986mm" shape="rect" />
<smtpad portHints={["pin4"]} pcbX="-3.424936mm" pcbY="-1.905mm" width="0.999998mm" height="0.6999986mm" shape="rect" />
<smtpad portHints={["pin3"]} pcbX="-3.424936mm" pcbY="-0.635mm" width="0.999998mm" height="0.6999986mm" shape="rect" />
<smtpad portHints={["pin2"]} pcbX="-3.424936mm" pcbY="0.635mm" width="0.999998mm" height="0.6999986mm" shape="rect" />
<smtpad portHints={["pin1"]} pcbX="-3.424936mm" pcbY="1.905mm" width="0.999998mm" height="0.6999986mm" shape="rect" />
<silkscreenpath route={[{"x":3.99999200000002,"y":2.5362153999999464},{"x":3.99999200000002,"y":2.999994000000015},{"x":-3.99999200000002,"y":2.999994000000015}]} />
<silkscreenpath route={[{"x":-3.99999200000002,"y":-2.536063000000013},{"x":-3.99999200000002,"y":-2.999994000000015},{"x":3.99999200000002,"y":-2.999994000000015},{"x":3.99999200000002,"y":-2.536063000000013}]} />
<silkscreenpath route={[{"x":-3.99999200000002,"y":2.999994000000015},{"x":-3.99999200000002,"y":2.5362153999999464}]} />
<silkscreencircle pcbX="-5.199888mm" pcbY="1.905mm" radius="0.199898mm" />
<silkscreentext text="{NAME}" pcbX="-0.702818mm" pcbY="4.0226mm" anchorAlignment="center" fontSize="1mm" />
<courtyardoutline outline={[{"x":-5.651817999999935,"y":3.2726000000000113},{"x":4.24618200000009,"y":3.2726000000000113},{"x":4.24618200000009,"y":-3.247199999999907},{"x":-5.651817999999935,"y":-3.247199999999907},{"x":-5.651817999999935,"y":3.2726000000000113}]} />
      </footprint>
)

export const sdNand = {
  supplierPartNumbers: {
    jlcpcb: ["C51966230"],
  },
  manufacturerPartNumber: "MKDV1GCL-ABF",
  cadModel: { jscad: { type: "cuboid", size: [8, 6, 0.8] }, positionOffset: { x: 0, y: 0, z: -0.4 } },
  pinAttributes: {
    pin4: {requiresGround: true},
    pin8: {requiresPower: true, requiresVoltage: "3.3V"},
  },
  footprint,
} as const;
