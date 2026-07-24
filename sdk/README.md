# lego-csai-web-sdk

TypeScript Web SDK for **LEGO Education CS&AI** hardware over **Web Bluetooth** (Chrome / Edge).

Public API shape aligns with the Python [`legoeducation`](https://pypi.org/project/legoeducation/) package (`SingleMotor`, `DoubleMotor`, `ColorSensor`, `Controller`).

> Not an official LEGO product. LEGO® is a trademark of the LEGO Group.  
> Protocol details are for interoperability; do not redistribute LEGO’s BUSL-licensed Python package source.

## Install

### From GitHub

```bash
npm install "github:fyx0730/lego-web-sdk#main:sdk"
```

Equivalent forms:

```bash
# git+https
npm install "git+https://github.com/fyx0730/lego-web-sdk.git#main:sdk"

# package.json
"lego-csai-web-sdk": "github:fyx0730/lego-web-sdk#main:sdk"
```

`prepare` runs `tsc` on install, so consumers get a built `dist/` even though it is not committed.

### From npm (after `npm publish`)

```bash
npm install lego-csai-web-sdk
```

### Local path (monorepo / sibling checkout)

```bash
npm install file:../lego-web-sdk/sdk
```

## Devices

| Class | Capabilities |
|-------|----------------|
| `SingleMotor` | `motor_*`, light / beep, position / speed notifications |
| `DoubleMotor` | `motor_*` + `movement_*` + IMU |
| `ColorSensor` | color / RGB / HSV / reflection via notifications |
| `Controller` | left / right stick percent & angle |

## Quick start

```ts
import {
  WebBluetoothTransport,
  SingleMotor,
  DoubleMotor,
  ColorSensor,
  Controller,
  setDefaultTransport,
  LEGO_COLOR_RED,
  MOVEMENT_TURN_DIRECTION_LEFT,
} from "lego-csai-web-sdk";

// Must run inside a user gesture (button click)
setDefaultTransport(new WebBluetoothTransport());

const motor = new SingleMotor();
await motor.connect();
await motor.motorRunForDegrees(180, { speed: 40 });
await motor.lightColor(LEGO_COLOR_RED);
console.log(motor.motor.position);
await motor.disconnect();
```

Requirements:

- Chromium browser (Chrome / Edge)
- Secure context: `https://` or `http://localhost`
- Firmware RPC ≈ **1.0.73** (update via [Coding Canvas](https://code.legoeducation.com))

## Develop this package

```bash
cd sdk
npm install
npm run build
npm run demo:chrome
# http://localhost:5173/examples/chrome-lab.html
```

| Script | Purpose |
|--------|---------|
| `npm run build` | Compile `src/` → `dist/` |
| `npm run prepare` | Auto-build on `npm install` (for git consumers) |
| `npm run demo:chrome` | Local lab page for all 4 devices |
| `npm run example:mock` | Mock transport smoke test |

## Transports

| Transport | Use |
|-----------|-----|
| `WebBluetoothTransport` | Real hardware in the browser |
| `MockTransport` | UI / unit tests without BLE |

## Notes

- Color constants match the Python **App** scheme (`LEGO_COLOR_RED = 1`); the SDK maps to firmware ids on the wire.
- `connect()` sends `programFlow Start` so light / beep RPCs work.
- See repo root `README.md` for repository layout and publishing checklist.
