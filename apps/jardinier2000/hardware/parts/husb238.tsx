import type { ChipProps } from "@tscircuit/props"

const pinLabels = {
  pin1: ["VIN"],
  pin2: ["D_POS"],
  pin3: ["D_NEG"],
  pin4: ["CC1"],
  pin5: ["CC2"],
  pin6: ["SDA"],
  pin7: ["SCL"],
  pin8: ["VSET"],
  pin9: ["ISET"],
  pin10: ["GATE"],
  pin11: ["GND"],
} as const

const pinAttributes = {
  pin1: { isInput: true, capabilities: [], requiresPower: true, mustBeConnected: true, shouldHaveDecouplingCapacitor: true, recommendedDecouplingCapacitorCapacitance: "1uF" },
  pin11: { capabilities: [], requiresGround: true, requiresVoltage: 0, mustBeConnected: true },
  pin10: { isOutput: true, capabilities: [], canUseOpenDrain: true },
  pin9: { isInput: true, capabilities: [] },
  pin8: { isInput: true, capabilities: [] },
  pin7: { isInput: true, capabilities: ["i2c_scl"], needsExternalPullup: true },
  pin6: { isInput: true, isOutput: true, isBidirectional: true, capabilities: ["i2c_sda"], needsExternalPullup: true, canUseOpenDrain: true },
  pin5: { isInput: true, isOutput: true, isBidirectional: true, capabilities: [] },
  pin4: { isInput: true, isOutput: true, isBidirectional: true, capabilities: [] },
  pin3: { isInput: true, isOutput: true, isBidirectional: true, capabilities: [] },
  pin2: { isInput: true, isOutput: true, isBidirectional: true, capabilities: [] },
} satisfies NonNullable<ChipProps["pinAttributes"]>

const footprinterPinLabels = {
  ...pinLabels,
  pin11: [...pinLabels.pin11, "thermalpad"],
} as const

export const husb238 = {
  supplierPartNumbers: {
    jlcpcb: ["C7471904"],
  },
  manufacturerPartNumber: "HUSB238_002DD",
  pinLabels: footprinterPinLabels,
  pinAttributes,
  footprint: "dfn10_thermalpad1.5mmx2.5mm_p0.5mm_w3.47mm_pw0.28mm_pl0.66mm_pin1location(leftside,bottom)",
} as const;
