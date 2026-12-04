const footprint = (
<footprint>
        <smtpad portHints={["pin1"]} pcbX="-0.975106mm" pcbY="-2.199894mm" width="0.3800094mm" height="1.4500098mm" radius="0.1900047mm" shape="pill" />
<smtpad portHints={["pin2"]} pcbX="-0.324866mm" pcbY="-2.199894mm" width="0.3800094mm" height="1.4500098mm" radius="0.1900047mm" shape="pill" />
<smtpad portHints={["pin3"]} pcbX="0.32512mm" pcbY="-2.199894mm" width="0.3800094mm" height="1.4500098mm" radius="0.1900047mm" shape="pill" />
<smtpad portHints={["pin4"]} pcbX="0.975106mm" pcbY="-2.199894mm" width="0.3800094mm" height="1.4500098mm" radius="0.1900047mm" shape="pill" />
<smtpad portHints={["pin8"]} pcbX="-0.975106mm" pcbY="2.199894mm" width="0.3800094mm" height="1.4500098mm" radius="0.1900047mm" shape="pill" />
<smtpad portHints={["pin7"]} pcbX="-0.324866mm" pcbY="2.199894mm" width="0.3800094mm" height="1.4500098mm" radius="0.1900047mm" shape="pill" />
<smtpad portHints={["pin6"]} pcbX="0.32512mm" pcbY="2.199894mm" width="0.3800094mm" height="1.4500098mm" radius="0.1900047mm" shape="pill" />
<smtpad portHints={["pin5"]} pcbX="0.975106mm" pcbY="2.199894mm" width="0.3800094mm" height="1.4500098mm" radius="0.1900047mm" shape="pill" />
<silkscreenpath route={[{"x":-1.5761970000000929,"y":-1.0713974000000235},{"x":-1.5761970000000929,"y":1.0713974000000235},{"x":1.5761969999998655,"y":1.0713974000000235},{"x":1.5761969999998655,"y":-1.0713974000000235},{"x":-1.5761970000000929,"y":-1.0713974000000235}]} />
<silkscreencircle pcbX="-0.975106mm" pcbY="-0.319024mm" radius="0.150114mm" />
<silkscreencircle pcbX="-1.609344mm" pcbY="-2.13106mm" radius="0.150114mm" />
<silkscreentext text="{NAME}" pcbX="-0.0889mm" pcbY="3.7432mm" anchorAlignment="center" fontSize="1mm" />
<courtyardoutline outline={[{"x":-1.7499970000000076,"y":3.17489890000013},{"x":1.7499969999998939,"y":3.17489890000013},{"x":1.7499969999998939,"y":-3.1748989000000165},{"x":-1.7499970000000076,"y":-3.1748989000000165},{"x":-1.7499970000000076,"y":3.17489890000013}]} />
      </footprint>
)

export const tmp1075 = {
  supplierPartNumbers: {
    jlcpcb: ["C2864807"],
  },
  manufacturerPartNumber: "TMP1075DGKR",
  pinAttributes: {
    pin4: {requiresGround: true},
    pin8: {requiresPower: true, requiresVoltage: "3.3V"},
  },
  footprint,
} as const;
