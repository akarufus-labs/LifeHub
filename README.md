# LifeHub

A pnpm workspace monorepo for self-hosting LifeHub (Nachlass Manager) — a
small app for a household or family to keep track of accounts, contracts
and tasks together.

## Prerequisites

- Node.js (`^22.23.4 || ^24.22.1 || >=26.12.1`, see `package.json#engines`)
- pnpm
- PostgreSQL

## Setup

```bash
pnpm install
cp .env.example .env   # then fill in DATABASE_URL at minimum
pnpm --filter @workspace/db run push   # create the database schema
```

## Running

LifeHub runs as two processes: the API server and the Vite frontend.

```bash
# Terminal 1
DATABASE_URL=... PORT=3000 pnpm --filter @workspace/api-server run dev

# Terminal 2
PORT=8080 BASE_PATH=/ pnpm --filter @workspace/nachlass run dev
```

Or start both with a single command (e.g. as a hosting platform's "run
command" after `pnpm install`), with `DATABASE_URL` set in the environment:

```bash
(PORT=3000 pnpm --filter @workspace/api-server run dev &) && PORT=8080 BASE_PATH=/ pnpm --filter @workspace/nachlass run dev
```

The frontend proxies `/api` requests to the API server, so visiting the
frontend's port (8080 above) gives you the full app.

## Accounts

LifeHub protects itself with simple user accounts (username + password,
no email). Everyone with an account sees and edits the same shared
household data — there's no per-user scoping. Registration is open by
default; set `REGISTRATION_CODE` (see `.env.example`) if your instance is
reachable from the public internet and you want to require an invite code
before anyone can create an account.

## Environment variables

See [`.env.example`](./.env.example) for the full list with descriptions.
At minimum you need `DATABASE_URL`. `SESSION_SECRET` is optional — if
unset, a random one is generated on first start and persisted in the
database.

## Architecture

See [`ARCHITECTURE.md`](./ARCHITECTURE.md) for the monorepo layout, the
stack, and a description of each package.

## License

MIT — see [`LICENSE`](./LICENSE).
