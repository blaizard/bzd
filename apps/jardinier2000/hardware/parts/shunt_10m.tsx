const footprint = (
<footprint>
        <smtpad portHints={["pin1"]} pcbX="-3.250057mm" pcbY="0mm" width="2.499995mm" height="3.3999932mm" shape="rect" />
<smtpad portHints={["pin2"]} pcbX="3.250057mm" pcbY="0mm" width="2.499995mm" height="3.3999932mm" shape="rect" />
<silkscreenpath route={[{"x":4.8860455999999886,"y":1.9999959999998964},{"x":4.8860455999999886,"y":-1.9999959999998964}]} />
<silkscreenpath route={[{"x":-4.885969399999908,"y":1.9999959999998964},{"x":-4.885969399999908,"y":-1.9999959999998964}]} />
<silkscreenpath route={[{"x":1.651000000000181,"y":2.032000000000039},{"x":4.886071000000129,"y":2.032000000000039}]} />
<silkscreenpath route={[{"x":1.651000000000181,"y":-1.9999959999998964},{"x":4.886071000000129,"y":-1.9999959999998964}]} />
<silkscreenpath route={[{"x":-1.65099999999984,"y":2.032000000000039},{"x":-4.885969399999908,"y":2.032000000000039}]} />
<silkscreenpath route={[{"x":-4.885969399999908,"y":-1.9999959999998964},{"x":-1.65099999999984,"y":-1.9999959999998964}]} />
<silkscreentext text="{NAME}" pcbX="0.013843mm" pcbY="3.032mm" anchorAlignment="center" fontSize="1mm" />
<courtyardoutline outline={[{"x":-4.750054499999919,"y":1.949996599999963},{"x":4.750054499999919,"y":1.949996599999963},{"x":4.750054499999919,"y":-1.949996599999963},{"x":-4.750054499999919,"y":-1.949996599999963},{"x":-4.750054499999919,"y":1.949996599999963}]} />
      </footprint>
)

export const shunt10m = {
  supplierPartNumbers: {
    jlcpcb: ["C323803"],
  },
  manufacturerPartNumber: "LR2512-23R010F4",
  footprint,
} as const;
