# address-block — agent rules

- Files: app/spec source ≤200 lines. Tests, data, and `spec/verify.go` are exempt; split by contract.
- No barrel files. Import the module that owns the symbol.
- No abstraction before its third real use. Two copies beat a wrong interface.
- No dependency without a stated reason. Dependencies: React, React DOM, React Router, `@react-router/node`, `@react-router/dev`, `isbot` (SPA root prerender), Vite, TypeScript, Vitest, `@playwright/test`, `@axe-core/playwright`, ESLint, `@eslint/js`, `globals`, `typescript-eslint`, Knip, and type packages for React, Node and Google Maps. Google Maps JS is external and keyed.
- No process artifacts in the repo: no plans, reviews, handoffs, playbooks, reports or screenshots.
- Extract primitives from working code, never from imagined reuse.
- React Router framework mode, `ssr: false`, one route `/:code?`; the URL code is cell-address base32; dotted four-word input redirects to canonical; selection uses `replace`; load/reload selects and centres; no `window` during render.
- `spec/` is frozen. Do not change constants, bit order, words, vectors or hashes without a new version and files.
- `npm run check` is the gate: lint, types, unit, Knip, spec verify, guard. CI also runs spec:go and e2e. Paste its output.
- `npm run spec:go` is the independent Go verifier; it runs in CI.
- `npm run guard` scans every git-tracked file except itself for the two forbidden legacy framework and brand names.
- Local map: `VITE_MAPS_API_KEY` in `.env.local`; map id defaults to `DEMO_MAP_ID`; e2e stubs Google.
- `ABUJA_FALLBACK` is temporary; M1 removes it. Map-layer colours are rgba per map type; UI tokens are OKLCH.
