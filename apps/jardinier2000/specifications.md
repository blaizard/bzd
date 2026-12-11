# Specifications

Here is a list of requirements that the jardinier2000 is intended to fulfill. This should be used as the guideline to ensure the development of the project is going toward the right direction.

## Manufacturing

### PCB

- Should be ready for JLCPCB assembly services: https://jlcpcb.com/
- Should use 2 layers PCB.
- The component chosen for the board should meet the following citerias:
  - Low cost.
  - Prioritize "basic" parts instead of "extended" for assambly. If "extended" please report.
  - High availability.
  - Long term availability.

## Environment

The design must be water proof (at least IP65):

- 6: Protected against access to hazardous parts. Dust-tight.
- 5: Protected against water jets from any angle.

The device might be outside but the following constraints are acceptable:

- Temperature should be above 5C and below 40C.
- No direct sunlight.

## Power

The board should be low power-enabled, meaning the following:

- Have low quiescent voltage converters.
- Keep track of the time during deep sleep (with the RTC).

The power budget should be split as follow (assuming 25C operating temperature):

- The 5V input source can come from:
  - The onboard USB-C (5V @ 3A max).
  - Any of the ports.
- Reserve 1A @ 3.3V for all non-port loads combined, the rest is shared between the ports.
- The 5V port rail is a shared bus whose total available current is the USB-C path (3A max) plus any sourcing ports.
- Each port supports up to 2A nominal (source/sink).
- In any cases, the board should be protected from any condition that could damage the components.
- The 3.3V stage must be protected against overvoltage from the 5V input, including a port source above the 5V range.

## Connectivity

### Ports

- 4 ports available.
- The 4 ports are seen as a single one from the point of view of the esp32s3.
- Each port provides:
  - 2-way communication via one half-duplex RS-485 channel.
  - 5V power supply.
- The esp32s3 is the master.
- Everything connected to the ports are slaves.
- Any device sourcing 5V on a port must include its own reverse-current blocking.
- It should accept short or long cables at each ports.
- Ports should handle hot plugging.
- Ports will be rarely hot plugged, only few times during setup.

### USB C

- Should be used to program the esp32s3.

## Display

- The display should be 3.97 inch GDEY0397T81P:
  - Home page: https://www.good-display.com/product/613.html
  - Specification: https://v4.cecdn.yun300.cn/100001_1909185148/GDEY0397T81P.pdf
- The display can stay hardware powered and can be set to sleep by software.

# Accepted Limitations

- The 2A limit per port is a PTC which is not a limit but a hard cut off; it is loose, derates with temperature, and at 2A continuous it is at its hold limit. This is ok for now.
- The 3.3V rail is trimmed slightly below 3.3V to keep the GDEY0397T81P VCI within its maximum over component tolerance; this is accepted.
- A port hard short, or a near-2A port source powering the board, may reset the board; with a healthy USB-C supply present, the board keeps running.
- Ports and board share one 5V budget, so a large port load (or several ports combined) can reset the board even with a good USB-C supply; this is accepted for now.
- Port 5V inputs are protected against ESD and short-circuit but not against a miswired source above ~6V; this is accepted. The 3.3V stage remains protected against such a source.

# Use Cases

## Power supply

1. The board is powered via USB-C and no ports are used. The user hot plugs a humidity sensor to one of the port, the software auto-detects it and make use of it.
2. The board is not power at all. The use plugs a lamp actuator to one of the ports which provides 5V. The board is then power via this port and recognizes the lamp.
3. The board is powered via USB-C and 2 ports also provide independenly 5V to the board. The board should work properly. The USB-C on the board is then dropped. The board should still work properly.
