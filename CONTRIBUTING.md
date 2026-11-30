# Contributing

Open an issue before a large change. Small fixes can go straight to a pull request.

Write a failing test before the code. Run `npm run check` and `npm run e2e` before you send the change. Keep source files under 200 lines and use the names in [AGENTS.md](AGENTS.md).

The spec is frozen. A change to a cell or address format needs a new version and new vectors. Never rewrite an existing version or its vectors.

Do not commit secrets. `npm run secrets` scans the full git history and CI blocks a change that contains a key.
