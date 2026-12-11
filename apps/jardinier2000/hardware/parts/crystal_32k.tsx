const footprint = (
<footprint>
        <smtpad portHints={["pin1"]} pcbX="-1.250061mm" pcbY="0mm" width="0.999998mm" height="1.7999964mm" shape="rect" />
<smtpad portHints={["pin2"]} pcbX="1.250061mm" pcbY="0mm" width="0.999998mm" height="1.7999964mm" shape="rect" />
<silkscreenpath route={[{"x":-0.5079999999999956,"y":0.7621269999999924},{"x":0.5079999999999956,"y":0.7621269999999924}]} />
<silkscreenpath route={[{"x":0.5079999999999956,"y":-0.7618730000000085},{"x":-0.5079999999999956,"y":-0.7618730000000085}]} />
<silkscreentext text="{NAME}" pcbX="-0.012065mm" pcbY="1.91186mm" anchorAlignment="center" fontSize="1mm" />
<courtyardoutline outline={[{"x":-2.0000599999999906,"y":1.1499981999999989},{"x":2.0000599999999906,"y":1.1499981999999989},{"x":2.0000599999999906,"y":-1.1499981999999989},{"x":-2.0000599999999906,"y":-1.1499981999999989},{"x":-2.0000599999999906,"y":1.1499981999999989}]} />
      </footprint>
)

export const crystal32k = {
  supplierPartNumbers: {
    jlcpcb: ["C32346"],
  },
  manufacturerPartNumber: "Q13FC13500004",
  cadModel: { jscad: { type: "cuboid", size: [3.2, 1.5, 0.8] }, positionOffset: { x: 0, y: 0, z: -0.4 } },
  footprint,
} as const;
