# HOMEd Zepp

ZeppOS mini app for controlling ZigBee devices from [HOMEd](https://github.com/u236/homed-service-web), with the first target being `T-Rex 3`.

The app shows a flat list of ZigBee devices, opens a device card with current parameters, and renders controls based on HOMEd exposes, similar to the existing web UI.

## Current Status

This repository contains the first working v1 implementation:

- `Device App + Side Service + Settings App`
- target runtime: `ZeppOS API 4.0`
- target screen first: round `480x480`
- settings for `serverUrl`, `username`, `password`
- cached last successful device snapshot in Zepp settings storage
- manual refresh and auto refresh every 15 seconds while the list screen is open

Supported control types in v1:

- read-only params for sensors and binary values
- `toggle`
- `number`
- `select`
- `button`
- `light.status`
- `light.level`
- `light.colorTemperature`

Unsupported control groups are still visible in the UI but marked as unavailable:

- `lock`
- `cover`
- `thermostat`
- `thermostatProgram`

## Project Structure

```text
app-side/   HOMEd client, auth, websocket sync, snapshot cache, command handling
page/       watch UI pages: devices list, device details, select options
setting/    Zepp mobile settings page for server URL and credentials
utils/      small UI helpers
assets/     icon and app assets
```

## HOMEd Integration

The Zepp app does not use MQTT directly and does not require any backend adapter.

Integration is based on the same web contract used by `homed-service-web`:

1. `POST /` for authentication when credentials are configured
2. `WebSocket` connection to the HOMEd web service
3. topic subscriptions for service/device/expose state
4. command publishing back through HOMEd transport topics

This app intentionally mirrors the existing HOMEd web behavior instead of introducing a separate API layer.

## Development

Install dependencies:

```bash
npm install
```

Run QR preview for installing a dev build on the watch:

```bash
npm run preview
```

Build a `.zab` package:

```bash
npm run build
```

## Installing a Dev Build

The simplest flow is through the QR code produced by `zpm preview`.

1. Enable `Developer Mode` in the Zepp mobile app.
2. Open the paired `T-Rex 3` device page.
3. Open `Developer Mode` and choose `Scan`.
4. Run `npm run preview` in this repository.
5. Scan the QR code shown in the terminal.

## Configuration

Open the app settings in Zepp and fill in:

- `serverUrl`, for example `http://192.168.1.10:8080`
- `username`
- `password`

If `username` and `password` are left empty, the app assumes auth is disabled on the HOMEd web instance.

## Limitations

- Runtime behavior has not yet been verified on a physical `T-Rex 3`.
- The build succeeds, but real hardware still needs confirmation that Zepp runtime provides a working `WebSocket`.
- The login flow depends on session reuse between `POST /` and the WebSocket connection.
- Advanced exposes such as `color`, `cover`, `lock`, and full thermostat flows are intentionally out of scope for v1.

## References

- [awesome-zeppos](https://github.com/zepp-health/awesome-zeppos)
- [ha-zepp](https://github.com/ga2mer/ha-zepp)
- [homed-service-web](https://github.com/u236/homed-service-web)
- [Zepp CLI overview](https://docs.zepp.com/docs/guides/tools/cli/overview/)
- [Zepp app.json reference](https://docs.zepp.com/docs/reference/app-json/)
