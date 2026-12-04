const footprint = (
<footprint>
        <smtpad portHints={["pin1"]} pcbX="-1.700022mm" pcbY="0mm" width="1.1999976mm" height="1.3999972mm" shape="rect" />
<smtpad portHints={["pin2"]} pcbX="1.700022mm" pcbY="0mm" width="1.1999976mm" height="1.3999972mm" shape="rect" />
<silkscreenpath route={[{"x":-1.4999969999999934,"y":0.999998000000005},{"x":1.4999970000000076,"y":0.999998000000005}]} />
<silkscreenpath route={[{"x":0,"y":0},{"x":-0.5079999999999956,"y":0.5080000000000098},{"x":-0.5079999999999956,"y":-0.5079999999999956}]} />
<silkscreenpath route={[{"x":0,"y":0},{"x":-0.5079999999999956,"y":-0.5079999999999956}]} />
<silkscreenpath route={[{"x":-1.4999969999999934,"y":-0.9999979999999908},{"x":1.4999970000000076,"y":-0.9999979999999908}]} />
<silkscreenpath route={[{"x":0,"y":-0.2539999999999907},{"x":0,"y":0.2540000000000049}]} />
<silkscreenpath route={[{"x":0,"y":0},{"x":0.5079999999999956,"y":-0.5079999999999956},{"x":0.5079999999999956,"y":0.5080000000000098}]} />
<silkscreenpath route={[{"x":0,"y":0},{"x":0.5079999999999956,"y":0.5080000000000098}]} />
<silkscreenpath route={[{"x":0,"y":0.5080000000000098},{"x":0,"y":-0.5079999999999956}]} />
<silkscreenpath route={[{"x":-0.7620000000000005,"y":0},{"x":0.7620000000000005,"y":0}]} />
<silkscreentext text="{NAME}" pcbX="-0.0127mm" pcbY="1.9906mm" anchorAlignment="center" fontSize="1mm" />
<fabricationnotepath route={[{"x":0.4999990000000025,"y":-0.4999989999999883},{"x":0.4999990000000025,"y":0.4999990000000025},{"x":0,"y":0},{"x":0.4999990000000025,"y":-0.4999989999999883}]} strokeWidth="0mm" isFilled hasStroke={false} />
<fabricationnotepath route={[{"x":-0.4999990000000025,"y":0.4999990000000025},{"x":-0.4999990000000025,"y":-0.4999989999999883},{"x":0,"y":0},{"x":-0.4999990000000025,"y":0.4999990000000025}]} strokeWidth="0mm" isFilled hasStroke={false} />
<courtyardoutline outline={[{"x":-2.5500207999999844,"y":1.1499981999999989},{"x":2.5500207999999986,"y":1.1499981999999989},{"x":2.5500207999999986,"y":-1.1499981999999846},{"x":-2.5500207999999844,"y":-1.1499981999999846},{"x":-2.5500207999999844,"y":1.1499981999999989}]} />
      </footprint>
)

export const tvsSmf6 = {
  supplierPartNumbers: {
    jlcpcb: ["C2857316"],
  },
  manufacturerPartNumber: "SMF6.0CA",
  footprint,
} as const;
