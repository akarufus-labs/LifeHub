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

The easiest way to start everything is the one-command run script (also the
command to use as a hosting platform's "run command" after `pnpm install`):

```bash
./scripts/dev.sh
```

It:

1. loads `.env` from the repo root (variables already set in the environment
   win over `.env`),
2. fails fast if `DATABASE_URL` is missing,
3. pushes the database schema (`drizzle-kit push`, non-interactive — stdin
   is `/dev/null`, so it never hangs waiting for a prompt),
4. starts the API server (port `API_PORT`, default 3000) and the frontend
   (port `WEB_PORT`, default 8080, base path `BASE_PATH`, default `/`),
5. exits non-zero and stops the other process as soon as either one dies,
   so a crash is never hidden behind a half-running app.

Options (environment variables): `API_PORT`, `WEB_PORT`, `BASE_PATH`,
`SKIP_DB_PUSH=1` to skip the schema push, and `DB_PUSH_FORCE=1` to
auto-approve schema changes that drizzle-kit would otherwise ask about (e.g.
data loss). If the push fails because it needs confirmation, run
`pnpm --filter @workspace/db run push` once in a terminal.

To run the two processes manually instead:

```bash
# Terminal 1
DATABASE_URL=... PORT=3000 pnpm --filter @workspace/api-server run dev

# Terminal 2 (API_PORT tells the dev proxy where the API is; default 3000)
PORT=8080 BASE_PATH=/ pnpm --filter @workspace/nachlass run dev
```

The frontend proxies `/api` requests to the API server, so visiting the
frontend's port (8080 by default) gives you the full app.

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

[PolyForm Noncommercial 1.0.0](LICENSE) — free for personal, non-commercial use: clone it, run it, and change it to fit your own needs. Commercial use (including selling it or offering it as a hosted service/SaaS) is not permitted without a separate commercial license — reach out to [@akaRufus](https://github.com/akaRufus) if you are interested.
