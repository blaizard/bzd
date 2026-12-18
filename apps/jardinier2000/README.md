# Jardinier2000

## Software

::: //apps/jardinier2000:diagram

### Program

```bash
./tools/bazel run //apps/jardinier2000:jardinier2000.platform --config=esp32s3 --run_under=@bzd_espressif//runner/esp32s3:uart --config=prod
```

## Hardware

- v0.1: a6dc53e17e0d28d296f038ecd4dc024c1fd0ac4c
- v0.2: 74176779d8ccca15caded8594085d71fdf246d6d
- v0.3: df0af719c6ed84ffad3405cfd515e991b74d881e
- v0.4:
  - Mirrored silkscreen for SW buttons

Visualize the hardware:

```bash
./tools/bazel run //apps/jardinier2000/hardware:jardinier2000.dev
```
