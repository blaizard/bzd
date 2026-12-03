# Specifications

Here is a list of requirements that the jardinier2000 is intended to fulfill. This should be used as the guideline to ensure the development of the project is going toward the right direction.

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

The power budget should be split as follow:

- 5V @ 3A for the input.
- Reserve 1A @ 3.3V for all non-port loads combined, the rest is shared between the ports.
- The 5V input power can come from the USB-C on the board OR from any of the ports.
- If one or multiple ports combined exceed the power budget:
  - The rest of the board should work properly.

## Connectivity

- 4 ports available.
- Each port provides:
  - 2-way communication using RS485 transport.
  - 5V power supply.
- The esp32s3 is the master.
- Everything connected to the ports are slaves.
- It should accept short or long cables at each ports.
- Ports should handle hot plugging.

# Use Cases
