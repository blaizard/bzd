const footprint = (
<footprint>
        <smtpad portHints={["pin1"]} pcbX="0.89789mm" pcbY="-0.649986mm" width="0.93599mm" height="0.499999mm" shape="rect" />
<smtpad portHints={["pin2"]} pcbX="0.89789mm" pcbY="0.649986mm" width="0.93599mm" height="0.499999mm" shape="rect" />
<smtpad portHints={["pin3"]} pcbX="-0.89789mm" pcbY="0mm" width="0.93599mm" height="0.499999mm" shape="rect" />
<silkscreenpath route={[{"x":0.7011923999998544,"y":1.1262106000000358},{"x":-0.7011924000000818,"y":1.1262106000000358},{"x":-0.7011924000000818,"y":0.41059100000006765}]} />
<silkscreenpath route={[{"x":0.7011923999998544,"y":-1.1262105999999221},{"x":-0.7011924000000818,"y":-1.1262105999999221},{"x":-0.7011924000000818,"y":-0.41059100000006765}]} />
<silkscreenpath route={[{"x":0.7011923999998544,"y":0.23939500000005864},{"x":0.7011923999998544,"y":-0.23939500000005864}]} />
<silkscreentext text="{NAME}" pcbX="0.0889mm" pcbY="2.1176mm" anchorAlignment="center" fontSize="1mm" />
<courtyardoutline outline={[{"x":-1.6158849999999347,"y":1.249998000000005},{"x":1.6158849999999347,"y":1.249998000000005},{"x":1.6158849999999347,"y":-1.249998000000005},{"x":-1.6158849999999347,"y":-1.249998000000005},{"x":-1.6158849999999347,"y":1.249998000000005}]} />
      </footprint>
)

export const mosfetSi1308edl = {
  supplierPartNumbers: {
    jlcpcb: ["C7603347"],
  },
  manufacturerPartNumber: "SI1308EDL",
  footprint,
} as const;
