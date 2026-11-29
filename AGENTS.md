# Engineering rules

A free, open way to name any 3 m cell on Earth with a short speakable address. The core is pure and works offline. Everything else sits around it.

## Stack
Web: React Router (SPA), Vite, TypeScript, Tailwind v4, shadcn/ui (Radix, vaul, sonner), lucide-react, motion (LazyMotion), zustand with persist, Vitest, Playwright. API: Go with net/http, Postgres, pgx, sqlc. Mobile: Flutter. Hosting: Vercel for the web app and the preview function. Existing dependencies stay. A new one needs a task that names it or a one line reason added here. The Sonner wrapper takes its theme from next-themes, which shadcn installs with the component.

## Architecture
- `spec/` is the core domain: cells and addresses. Pure, frozen, framework free. Changes need a new version and new vectors.
- Dependencies point inward: routes, features, domain. Adapters (Google Maps, Places, geolocation, share, storage, HTTP) sit at the edge. Only `app/map/` touches `google.maps`.
- Language: Cell, Address (the words), Short code, Selection, Claim, Project, Key. Use these names in code, tests and copy.
- Plain functions and types. No interface until a second implementation or a test seam needs it. No barrel files, base classes, or modules named manager, helper or util.
- Parse at the boundary (URL, input, API responses, stored state) into typed values. Never pass a raw string inward.

## Libraries
- Use maintained libraries for solved problems. Add UI through the shadcn CLI. Do not hand build primitives such as dialogs, drawers, menus, tooltips or toasts.
- `qrcode.react` renders the share QR code. QR encoding is a solved problem and the code must work offline.
- `@vercel/functions` provides `next()` for the Routing Middleware that serves link previews.
- `lighthouse` and `chrome-launcher` run the mobile performance gate against the production build.
- Keep performance: lazy load the map and any heavy screen, import icons by name, use LazyMotion, and stay inside the JavaScript budget.
- Every user facing choice lives in the settings store, never in a constant. Persisted state is versioned, migrated, and falls back to defaults when corrupt.

## Tests
- Failing test first, taken from the task, then the smallest change that passes.
- Unit tests for pure domain, browser tests for journeys with Google stubbed, contract tests for each adapter. Do not mock our own domain.
- Done means `npm run check` and `npm run e2e` are green.

## Code
- Source files stay under 200 lines. Split by responsibility.
- Comments explain why, never what. No task ids, milestones or tool names in code, commits or docs.
- Write like a careful human maintainer: exact names, no filler, no emojis, no em dashes.
- Encode every value placed in a URL, header or HTML. No dangerouslySetInnerHTML. External links use rel="noopener noreferrer".
- No secrets in the client. The Maps key is restricted by referrer and API.
- Go: errors wrapped with context, context on every call, timeouts and body limits on every handler, constant time compares for secrets, keys and sessions stored hashed.

## Interface
- Order of work: layout and alignment, then states (loading, empty, error, success), then motion.
- Colors, radii, spacing and motion come from tokens. No raw hex in components.
- Animate only transform and opacity. Honor prefers-reduced-motion. Glow only on small elements.
- Color is never the only signal. Visible focus. 44 px touch targets. No page scroll on either axis.
- Use dvh and safe-area insets. Content edges sit on a 4 px grid. Hover backgrounds extend outside the layout box.
- The same layout logic must port to the mobile app: search on top, address and actions within thumb reach.
- New features enter through an existing surface (address box, menu, drawer, sheet). Do not add persistent controls unless the task says so.
- Every component defines loading, empty, error and offline states. Use skeletons, not spinners, after 200 ms.
- One signature animation: the four words resolving. Other motion only answers a user action.
- Heavy or rarely used UI is lazy loaded. Do not raise the initial JavaScript budget without a measured reason.

## Output
Finish with one line: `done` or `blocked: <reason>`. No reports, plans or summaries.
