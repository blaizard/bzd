// JLCPCB/LCSC part numbers for the Jardinier2000 BOM.

export const PARTS = {
	// 0805 resistors, 1%
	r2r2: { jlcpcb: ["C17521"] },
	r22: { jlcpcb: ["C17561"] },
	r120: { jlcpcb: ["C17437"] },
	r4k7: { jlcpcb: ["C17673"] },
	r5k1: { jlcpcb: ["C27834"] },
	r10k: { jlcpcb: ["C17414"] },
	r47k: { jlcpcb: ["C17713"] },
	r40k2: { jlcpcb: ["C228820"] }, // 40.2k, 1%, YAGEO AC0805FR-0740K2L
	r100k: { jlcpcb: ["C149504"] },
	r560k: { jlcpcb: ["C15785"] },
	r1m: { jlcpcb: ["C17514"] },

	// 0805 / 1210 capacitors
	c10p: { jlcpcb: ["C1785"] },
	c18p: { jlcpcb: ["C1797"] },
	c100n: { jlcpcb: ["C49678"] },
	c1u: { jlcpcb: ["C28323"] },
	c4u7: { jlcpcb: ["C1779"] },
	c10u: { jlcpcb: ["C15850"] },
	c22u: { jlcpcb: ["C45783"] },
	c100u: { jlcpcb: ["C7432790"] },

	// Inductors
	l1u: { jlcpcb: ["C3002557"] },
	l10u: { jlcpcb: ["C189932"] },

	// 32.768 kHz RTC crystal, 12.5 pF load
	xtal32k: { jlcpcb: ["C32346"] },

	// Fuse (4 A, 24 V, 2920)
	fuse: { jlcpcb: ["C19078760"] },

	// Diodes
	smf5: { jlcpcb: ["C19077498"] },
	mbr0530: { jlcpcb: ["C53100353"] },
	bat54: { jlcpcb: ["C7502694"] }, // BAT54WS, SOD-323, exact footprint match
	sm712: { jlcpcb: ["C502564"] }, // RS-485 asymmetric TVS, SOT-23

	// Transistors
	ao3400: { jlcpcb: ["C5296723"] },
	dmg2301l: { jlcpcb: ["C7472914"] },
	s8050: { jlcpcb: ["C2146"] },

	// ICs / module
	// SD NAND 1 Gbit (128 MB), SD 2.0 + SPI, LGA-8 8x6mm, SLC, -25..+85C, 60k P/E, 10y retention.
	// Pin-compatible alternatives: C55223695 MKDV1GIL-ABC (industrial -40C, 80k P/E),
	// C2838632 CSNP1GCR01-AOW (CS, -40C, power-loss protection).
	sdnand: { jlcpcb: ["C51966230"] }, // MK MKDV1GCL-ABF
	esp32: { jlcpcb: ["C2913204"] },
	tps631000: { jlcpcb: ["C5219190"] },
	usblc6: { jlcpcb: ["C7519"] },
	tmp1075: { jlcpcb: ["C2864807"] }, // TMP1075DGKR reel variant
	thvd1420: { jlcpcb: ["C3235215"] },
	ch217: { jlcpcb: ["C7462749"] }, // CH217K, SOT-23-6
	txb0108: { jlcpcb: ["C53406"] }, // TXB0108PWR reel variant

	// Connectors
	usbC: { jlcpcb: ["C165948"] },
	fpc24: { jlcpcb: ["C202112"] },
	// M8 A-coded 4-pin female, angled through-hole, IP67, M10x0.75 panel thread (CAZN M8-S4A-GPL M10-JD).
	portConn: { jlcpcb: ["C19108970"] },

	// SMD tact switch, 4 x 3 mm
	switch: { jlcpcb: ["C720477"] },
};
