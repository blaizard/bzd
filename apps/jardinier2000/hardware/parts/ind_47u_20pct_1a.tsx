const footprint = (
<footprint>
        <smtpad portHints={["pin1"]} pcbX="-1.799971mm" pcbY="0mm" width="1.5999968mm" height="4.6999906mm" shape="rect" />
<smtpad portHints={["pin2"]} pcbX="1.799971mm" pcbY="0mm" width="1.5999968mm" height="4.6999906mm" shape="rect" />
<silkscreenpath route={[{"x":-2.5001727999998593,"y":2.500071200000093},{"x":2.4997664000001123,"y":2.500071200000093}]} />
<silkscreenpath route={[{"x":2.4997664000001123,"y":-2.499918799999932},{"x":-2.5002489999999398,"y":-2.499918799999932}]} />
<silkscreentext text="{NAME}" pcbX="0.001651mm" pcbY="3.509012mm" anchorAlignment="center" fontSize="1mm" />
<courtyardoutline outline={[{"x":-2.8499693999999636,"y":2.750071200000093},{"x":2.8499693999999636,"y":2.750071200000093},{"x":2.8499693999999636,"y":-2.749918799999932},{"x":-2.8499693999999636,"y":-2.749918799999932},{"x":-2.8499693999999636,"y":2.750071200000093}]} />
      </footprint>
)

export const ind47u_20pct_1a = {
  supplierPartNumbers: {
    jlcpcb: ["C86617"],
  },
  manufacturerPartNumber: "SWPA5040S470MT",
  cadModel: { jscad: { type: "cuboid", size: [5.2, 4.7, 2] }, positionOffset: { x: 0, y: 0, z: -1 } },
  inductance: "47uH",
  tolerance: "20%",
  maxCurrentRating: "1.1A",
  footprint,
} as const;
