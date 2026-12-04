# Astrolabe

A web sky app: where the Sun, Moon, planets, stars and satellites are from where you stand,
through walls, clouds and the ground. See [CLAUDE.md](CLAUDE.md) for architecture and rules.

Run `make` to list shortcuts (`make dev`, `make phone`, `make verify`, …), or use pnpm directly:

```sh
pnpm install
pnpm dev          # http://localhost:5173
pnpm dev:phone    # https on the LAN, for testing on a phone (accept the certificate warning)
pnpm check && pnpm lint && pnpm lint:deps && pnpm test && pnpm build
pnpm --filter @astrolabe/web exec playwright install chromium   # once, for pnpm test:e2e
```
