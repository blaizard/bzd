const footprint = (
<footprint>
        <smtpad portHints={["pin1"]} pcbX="1.101344mm" pcbY="-0.94996mm" width="1.0374884mm" height="0.532003mm" shape="rect" />
<smtpad portHints={["pin2"]} pcbX="1.101344mm" pcbY="0.94996mm" width="1.0374884mm" height="0.532003mm" shape="rect" />
<smtpad portHints={["pin3"]} pcbX="-1.101344mm" pcbY="0mm" width="1.0374884mm" height="0.532003mm" shape="rect" />
<silkscreenpath route={[{"x":0.8586978000000727,"y":1.5262098000000606},{"x":-0.8586978000000727,"y":1.5262098000000606},{"x":-0.8586978000000727,"y":0.49458879999997407}]} />
<silkscreenpath route={[{"x":0.8586978000000727,"y":-1.5262097999999469},{"x":-0.8586978000000727,"y":-1.5262097999999469},{"x":-0.8586978000000727,"y":-0.49458879999997407}]} />
<silkscreenpath route={[{"x":0.8586978000000727,"y":0.45539659999997184},{"x":0.8586978000000727,"y":-0.45539659999985815}]} />
<silkscreentext text="{NAME}" pcbX="0.0635mm" pcbY="2.524mm" anchorAlignment="center" fontSize="1mm" />
<courtyardoutline outline={[{"x":-1.8700882000000547,"y":1.700009800000089},{"x":1.870088199999941,"y":1.700009800000089},{"x":1.870088199999941,"y":-1.6999843999999484},{"x":-1.8700882000000547,"y":-1.6999843999999484},{"x":-1.8700882000000547,"y":1.700009800000089}]} />
      </footprint>
)

export const tvsPsm712 = {
  supplierPartNumbers: {
    jlcpcb: ["C32677"],
  },
  manufacturerPartNumber: "PSM712-LF-T7",
  cadModel: "sot23",
  pinAttributes: {
    pin1: {isPassive: true},
    pin2: {isPassive: true},
    pin3: {requiresGround: true},
  },
  footprint,
} as const;
