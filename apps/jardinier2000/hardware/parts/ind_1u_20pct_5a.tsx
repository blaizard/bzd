const footprint = (
<footprint>
        <smtpad portHints={["pin1"]} pcbX="-1.2499975mm" pcbY="0mm" width="1.1999976mm" height="2.6999946mm" shape="rect" />
<smtpad portHints={["pin2"]} pcbX="1.2499975mm" pcbY="0mm" width="1.1999976mm" height="2.6999946mm" shape="rect" />
<silkscreenpath route={[{"x":-0.4762880999999908,"y":-1.5784829999999914},{"x":-1.8715100999999947,"y":-1.5784829999999914},{"x":-2.10018629999999,"y":-1.3499338000000023},{"x":-2.10018629999999,"y":1.3500353999999959},{"x":-1.8715100999999947,"y":1.5787116000000054},{"x":-0.4762880999999908,"y":1.5787116000000054}]} />
<silkscreenpath route={[{"x":0.4762373000000082,"y":1.5786099999999976},{"x":1.8714593000000121,"y":1.5786099999999976},{"x":2.100059299999984,"y":1.3500099999999975},{"x":2.100059299999984,"y":-1.3500099999999975},{"x":1.8714593000000121,"y":-1.5786099999999834},{"x":0.4762373000000082,"y":-1.5786099999999834}]} />
<silkscreentext text="{NAME}" pcbX="-0.0127127mm" pcbY="2.5748mm" anchorAlignment="center" fontSize="1mm" />
<courtyardoutline outline={[{"x":-2.0999962999999866,"y":1.5999972999999983},{"x":2.0999962999999866,"y":1.5999972999999983},{"x":2.0999962999999866,"y":-1.5999972999999983},{"x":-2.0999962999999866,"y":-1.5999972999999983},{"x":-2.0999962999999866,"y":1.5999972999999983}]} />
      </footprint>
)

export const ind1u_20pct_5a = {
  supplierPartNumbers: {
    jlcpcb: ["C3002557"],
  },
  manufacturerPartNumber: "CKST322512-1uH/M",
  cadModel: { jscad: { type: "cuboid", size: [3.7, 2.7, 1.2] }, positionOffset: { x: 0, y: 0, z: -0.6 } },
  inductance: "1uH",
  tolerance: "20%",
  maxCurrentRating: "5A",
  footprint,
} as const;
