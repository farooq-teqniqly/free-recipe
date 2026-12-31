# free-recipe

A JavaScript API for recipes, running as a Cloudflare Worker.

## Required tooling

- Node.js 22.19 or newer
- [actionlint](https://github.com/rhysd/actionlint/releases) and
  [ShellCheck](https://github.com/koalaman/shellcheck/releases) on `PATH`, used by the git hooks
- [jq](https://jqlang.org/download/) on `PATH`, used by the `pr-review-loop` skill

## Commands

| Command | Purpose |
| --- | --- |
| `npm install` | Install dependencies and git hooks |
| `npm run dev` | Run the Worker locally (`GET /api/health`) |
| `npm test` | Run the tests |
| `npm run lint` | Lint, including the layer boundary rule |
| `npm run format:check` | Check formatting |
| `npm run build` | Build the Worker with `cf` |
| `npm run deploy` | Deploy to Cloudflare (run `npx cf auth login` first) |
