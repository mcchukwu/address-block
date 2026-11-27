# Engineering rules
A free, open way to name any 3 m cell on Earth with a short speakable address. The core is pure and works offline. Everything else sits around it.

## Stack
Web: React Router (SPA), Vite, TypeScript, Vitest, Playwright. API: Go with net/http, Postgres, pgx, sqlc. Mobile: Flutter. Hosting: Vercel for the web app and the preview function. Existing dependencies stay. A new one needs a task that names it or a one line reason added here.

## Architecture
- `spec/` is the core domain: cells and addresses. Pure, frozen, framework free. Changes need a new version and new vectors.
- Dependencies point inward: routes, features, domain. Adapters (Google Maps, Places, geolocation, share, storage, HTTP) sit at the edge. Only `app/map/` touches `google.maps`.
- Language: Cell, Address (the words), Short code, Selection, Claim, Project, Key. Use these names in code, tests and copy.
- Plain functions and types. No interface until a second implementation or a test seam needs it. No barrel files, base classes, or modules named manager, helper or util.
- Parse at the boundary (URL, input, API responses) into typed values. Never pass a raw string inward.

## Tests
- Failing test first, taken from the task, then the smallest change that passes.
- Unit tests for pure domain, browser tests for journeys with Google stubbed, contract tests for each adapter. Do not mock our own domain.
- Done means `npm run check` and `npm run e2e` are green.

## Code
- Source files stay under 200 lines. Split by responsibility.
- Comments explain why, never what. No task ids, milestones or tool names in code, commits or docs.
- Write like a careful human maintainer: exact names, no filler, no emojis, no em dashes.
- Prefer platform APIs: dialog, Popover, fetch, URL, Intl, Web Animations.
- Encode every value placed in a URL, header or HTML. No dangerouslySetInnerHTML. External links use rel="noopener noreferrer".
- No secrets in the client. The Maps key is restricted by referrer and API.
- Go: errors wrapped with context, context on every call, timeouts and body limits on every handler, constant time compares for secrets, keys and sessions stored hashed.

## Interface
- Order of work: layout and alignment, then states (loading, empty, error, success), then motion.
- Animate only transform and opacity. Honor prefers-reduced-motion. Glow only on small elements.
- Color is never the only signal. Visible focus. 44 px touch targets. No page scroll on either axis.
- Use dvh and safe-area insets. Content edges sit on a 4 px grid. Hover backgrounds extend outside the layout box.

## Output
Finish with one line: `done` or `blocked: <reason>`. No reports, plans or summaries.
