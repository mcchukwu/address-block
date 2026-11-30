# Wherehood

Four words for every 3 m cell on Earth. A free, open way to name a spot without a street address. The core works offline.

## Use it

```js
import { cellIdFor, encodeCellAddress } from "address-block";

const cell = cellIdFor({ lat: 9.05785, lng: 7.49508 });
const { words, base32 } = encodeCellAddress(cell);
console.log(words.join(" "), base32);
```

That prints four words and an eleven character short code. The [spec](spec/README.md) holds the frozen grid and address formats, the shared vectors, and the Go, TypeScript and Dart implementations.

## Run it

Requires Node 24. Go and Dart are only needed for the shared spec checks.

```sh
npm install
npm run dev
```

Create `.env.local` with `VITE_MAPS_API_KEY`, `VITE_MAPS_MAP_ID_LIGHT` and `VITE_MAPS_MAP_ID_DARK`. Without keys the app still runs, but the map reports that it cannot load.

Open http://localhost:5173. Run the full gate with `npm run check` and the browser journeys with `npm run e2e`.

## Project

[LICENSE](LICENSE) is MIT. Report security issues through [SECURITY.md](SECURITY.md). Contributions follow [CONTRIBUTING.md](CONTRIBUTING.md).
