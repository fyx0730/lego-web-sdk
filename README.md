# lego-web-sdk

Browser SDK for **LEGO Education CS&AI** hardware (Web Bluetooth).

**Repo:** https://github.com/fyx0730/lego-web-sdk

| Path | What it is |
|------|------------|
| [`sdk/`](./sdk/) | **Publishable npm package** [`lego-csai-web-sdk`](./sdk/README.md) (MIT) |
| [`reference/python-api/`](./reference/python-api/) | Unofficial mirror of LEGO Education Python API docs for API alignment (their license applies — see that folder’s `LICENSE`) |

```
lego-web-sdk/
├── README.md                 ← you are here
├── sdk/                      ← npm package root (install this)
│   ├── package.json          # name: lego-csai-web-sdk
│   ├── src/
│   ├── dist/                 # built on prepare / not committed
│   └── examples/             # chrome-lab.html
└── reference/python-api/     # docs only, not part of the npm tarball
```

## Why this layout

- **`sdk/` is the package** so reference docs never ship inside `npm pack`.
- Package name is **`lego-csai-web-sdk`** (not `@lego-education/…`) to avoid implying an official LEGO org scope.
- Consumers install with GitHub’s `…#main:sdk` subdirectory syntax (or npm after you publish).

## Use in another frontend project

```bash
npm install "github:fyx0730/lego-web-sdk#main:sdk"
```

```ts
import { WebBluetoothTransport, SingleMotor } from "lego-csai-web-sdk";
```

Full API notes: [`sdk/README.md`](./sdk/README.md).

## First push to GitHub

`origin` should already be `https://github.com/fyx0730/lego-web-sdk.git`. Create the empty repo on GitHub if needed, then from the **repo root** (not only `sdk/`):

```bash
cd /Users/elite/lego-web-sdk
git add .
git status
git commit -m "Initial public release of lego-csai-web-sdk"
git branch -M main
git push -u origin main
```

### Optional: publish to npm

```bash
cd sdk
npm login
npm publish
# others: npm install lego-csai-web-sdk
```

## Local development

```bash
cd sdk
npm install
npm run demo:chrome
```

## License

- **SDK code** (`sdk/`): [MIT](./sdk/LICENSE)
- **Reference docs** (`reference/python-api/`): LEGO Group materials under their `LICENSE` / `TRADEMARK` — not redistributed as part of the npm package
