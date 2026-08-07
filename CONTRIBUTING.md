# Contributing to Minishift

Thanks for helping build Minishift. This document covers dev setup, day-to-day commands, branch/PR conventions, and where issues live.

## Dev setup

Prerequisites:

- **Node.js 20 LTS** — pinned via `.nvmrc`. Run `nvm use` after cloning.
- **Docker Desktop** — for building images locally and running `docker compose`.
- **Supabase CLI** — for local Supabase (`supabase start`, `supabase db push`).

First-time setup:

```bash
git clone https://github.com/FishyDanny/Minishift.git
cd Minishift
nvm use              # Node 20 LTS
cp .env.example .env # then fill in Supabase URL + service_role key
npm ci
npm ci --prefix client
npm ci --prefix server
supabase start       # local Supabase stack
supabase db push     # apply migrations
make dev             # bring up backend + client + scheduler
```

## `make` commands

A `Makefile` wraps the common workflows. The commands:

| Command         | What it does                                                          |
| --------------- | --------------------------------------------------------------------- |
| `make dev`      | Run backend, client, and scheduler locally (dev mode)                 |
| `make build`    | Build all three Docker images (backend, client, scheduler)            |
| `make test`     | Run server jest (`npm --prefix server test`) + Python unittest        |
| `make lint`     | `npm run lint`                                                        |
| `make format`   | `npm run format`                                                      |
| `make e2e`      | Run Cypress headless (`npm run cypress:run`)                          |
| `make prod`     | Build and start the production Docker Compose stack                   |
| `make migrate`  | `supabase db push` (apply migrations to local Supabase)               |
| `make clean`    | Remove build artefacts, `node_modules` caches, Docker dangling images |
| `make ci-local` | Run lint + format check + typecheck + tests locally (mirrors CI)      |

### After adding or upgrading a server dependency

`docker-compose.yml` masks `/app/server/node_modules` with an anonymous
volume, and Docker **reuses that volume** when the container is recreated —
including on `docker compose up --build`. So a new dependency installs on the
host, the image rebuilds with it, and the container still boots with the old
`node_modules` and dies on `Cannot find module 'x'`. Renew the volume:

```bash
docker compose up -d --build --force-recreate --renew-anon-volumes backend
```

## Branch convention

- `feature/<short>` — new functionality
- `fix/<short>` — bug fixes
- `chore/<short>` — tooling, deps, docs
- `docs/<short>` — documentation only

Branch off `main`, rebase before opening a PR, and keep branches short-lived.

## PR conventions

Open PRs against `main`. Required CI checks must be green before merge:

- `npm run lint`
- `npm run check-format`
- Typecheck — `npx tsc --noEmit` inside `server/` and inside `client/`
- Server jest — `npm --prefix server test` (do **not** run root jest; the root `jest.config.ts` is stale and points at a nonexistent root `tests/` dir)
- Python unittest — `python -m unittest test_scheduler.py -v` inside `server/microservices/python-autoscheduler/`
- Docker build — all three images build successfully

Squash-merge is the default. Use the PR template (`.github/PULL_REQUEST_TEMPLATE.md`) and fill in the checklist.

### Pre-commit hook

Husky + lint-staged run lint and format on staged files. The hook is installed automatically by `npm install` at the repo root (husky's `prepare` script). If it is missing, run `npm run prepare` once.

## Running Supabase locally

```bash
supabase start                 # start local Postgres + Auth + Storage
supabase db push               # apply supabase/migrations/* to local DB
supabase status                # show local URLs + API keys
supabase stop                  # stop the local stack (keeps data)
supabase stop --no-backup      # stop and wipe local data
```

Copy the `API URL` and `service_role key` from `supabase status` into `.env` as `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`.

## Where issues live

GitHub Issues replace Jira user stories. Work is tracked under milestones M1–M4 (see `ROADMAP.md`). Use the bug / feature issue templates in `.github/ISSUE_TEMPLATE/`. Reference issues in commits and PRs with `Closes #NN` / `Refs #NN`.
