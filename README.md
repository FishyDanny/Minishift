# 🌱 Minishift — Workforce Management (Rostering · HR · Monitoring)

> A B2B SaaS for Australian small businesses with shift workers. Starts as roster/shift management and grows into a full workforce platform — onboarding/offboarding + policy management (HR) and consent-based activity monitoring for remote staff (Monitor).

**Status:** Rostering built · Billing/SaaS built (M1) · HR built (M3) · Monitor backend built, desktop agent legally-blocked (M4). Not yet deployed — the backend has no production host and `vercel.json` still points at a placeholder. Revenue target: AU$500/mo (side-business).

📖 **For product, architecture, pricing, and go-to-market detail, see [`docs/`](./docs).** This README is the project front door — what Minishift is, how to run it, how to test it, and where the repo lives.

---

## 🗺️ Modules & roadmap

| Module             | Status         | What it is                                                                                                                                         | Spec                                                                                        |
| ------------------ | -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| **Rostering**      | ✅ Built       | Auto-scheduling (OR-Tools CP-SAT), shift trading marketplace, bidding, availability, templates, calendar, compliance engine, RBAC, multi-tenancy   | [`docs/FEATURES.md`](./docs/FEATURES.md) §1                                                 |
| **Billing / SaaS** | ✅ Built (M1)  | Stripe subscriptions, 14-day no-card trial, paywall, marketing site (planned), deploy                                                              | [`docs/PRICING.md`](./docs/PRICING.md), [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) §6 |
| **HR**             | ✅ Built (M3)  | Onboarding/offboarding pipelines, versioned policies + acknowledgements, screenings, enriched profiles, unified violation feed                     | [`docs/HR_MODULE.md`](./docs/HR_MODULE.md)                                                  |
| **Monitor**        | ⚠️ Partly (M4) | Backend, consent model, ingest, dashboard built. The Tauri desktop agent is legally-blocked pending surveillance-law sign-off, so nothing captures | [`docs/MONITOR_MODULE.md`](./docs/MONITOR_MODULE.md)                                        |

Full phased plan, sequencing rationale, and IP/legal boundaries: [`ROADMAP.md`](./ROADMAP.md). Live work is tracked in GitHub issues (milestones M1–M4).

> The HR and Monitor modules are **clean-room** equivalents built from functional requirements only — no copied code, schemas, or proprietary logic from any employer-internal system. The Monitor module is consent-first and retention-bounded to comply with the Privacy Act 1988 and state Surveillance Devices Acts.

### The wedge

Minishift's differentiator is **compliance-enforced auto-scheduling at a self-serve SMB price**: the OR-Tools solver refuses to propose a roster that breaches AU labour rules (12h daily cap, 152h monthly cap, 10h rest between consecutive-day shifts). Most roster tools either don't enforce labour rules (digital spreadsheets) or are enterprise-priced with procurement cycles. See [`docs/GTM.md`](./docs/GTM.md) for positioning and competitive analysis.

---

## 🧱 Tech stack

| Layer                          | Tech                                                                                                                                                         |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Client (SPA)**               | React 19.2, TypeScript 4.9, MUI v7, React Router 6, Axios, CRA + `@craco/craco`, `@minishift/shared` (file dep)                                              |
| **Server (API)**               | Node.js 20+ + Express 4.21.2 (TypeScript), `pg` (Postgres), `ioredis` (Redis), `bcryptjs`, `jsonwebtoken`; containerised (Docker/GHCR)                       |
| **Shared**                     | TypeScript types only (contracts shared by client + server, no `any`)                                                                                        |
| **Auto-scheduler**             | Python 3.11, FastAPI, Google OR-Tools CP-SAT, Pydantic — separate microservice, proxied via `SCHEDULER_URL`                                                  |
| **Database / Auth / Sessions** | Self-hosted Postgres (`pg.Pool`) + Redis (`ioredis`); auth via bcryptjs + self-signed JWT + Redis sessions (HttpOnly `sb-access-token` cookie). No Supabase. |
| **Billing (M1, built)**        | Stripe (Checkout + Billing Portal + webhooks)                                                                                                                |
| **Storage (M3/M4)**            | TBD (planned) — candidate: local FS / S3 / a hosted object store (HR docs, monitor screenshots)                                                              |
| **Desktop agent (M4)**         | Tauri (planned) — `minishift-agent`, separate repo                                                                                                           |
| **Marketing site (M1)**        | Vite + React + Tailwind — `minishift-site`, separate repo (planned)                                                                                          |

Architecture, data model, auth flows, deploy topology, and security: [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md).

---

## 🚀 Quick start

### Prerequisites

- **Node.js 20 LTS** (pinned via `.nvmrc` — run `nvm use`)
- **Docker Desktop** (for local image builds and `docker compose`)

### Run it

```bash
cp .env.example .env        # fill in JWT_SECRET + Stripe keys (optional in dev)
docker compose up -d        # local Postgres + Redis (db/init.sql auto-loads)
make dev                    # backend + client + scheduler in dev mode
```

- **Client:** http://localhost:3000
- **Server API:** http://localhost:3080
- **Scheduler API:** http://localhost:3081

Full `make` command table and branch/PR conventions: [`CONTRIBUTING.md`](./CONTRIBUTING.md).

### Environment

Copy `.env.example` → `.env` and fill in:

```
DATABASE_URL=postgresql://minishift:minishift@localhost:5432/minishift
REDIS_URL=redis://localhost:6379
JWT_SECRET=dev-jwt-secret-change-me
SCHEDULER_URL=http://localhost:3081   # python auto-scheduler
```

Stripe + `APP_URL` vars are optional in dev (when `STRIPE_SECRET_KEY` is unset the subscription gate is bypassed) — see [`docs/PRICING.md`](./docs/PRICING.md) §3.

---

## 🧪 Testing

| Suite                | Command                                                                                   | What it covers                                                                              |
| -------------------- | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| **Server (Jest)**    | `npm --prefix server test`                                                                | Unit + integration: shift, bid, trade, availability, compliance services & routes           |
| **Client**           | `npm --prefix client test`                                                                | CRA test runner + Testing Library                                                           |
| **Python scheduler** | `cd server/microservices/python-autoscheduler && python -m unittest test_scheduler.py -v` | Timezone, availability, hour caps, rest periods, role hierarchy, overlaps, month boundaries |
| **e2e (Cypress)**    | `npm run cypress:run`                                                                     | Browser flows (requires Postgres + Redis running via `docker compose`)                      |

> Do **not** run the root `jest.config.ts` — it is stale and points at a nonexistent root `tests/` dir. Use `npm --prefix server test`.

Test catalog and coverage detail: [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) §10.

---

## 🔧 DevOps

### CI

CI lives in [`.github/workflows/ci.yml`](./.github/workflows/ci.yml) and runs on every PR and push to `main`:

- **lint & format** — `npm run lint`, `npm run check-format`
- **typecheck** — `npx tsc --noEmit` in `server/` and `client/`
- **server tests** — `npm --prefix server test` (Jest)
- **python scheduler** — black, isort, flake8, and `python -m unittest test_scheduler.py -v`
- **docker build** — all three images build (no push) to catch Dockerfile regressions

Non-blocking: [`codeql.yml`](./.github/workflows/codeql.yml) (weekly + PR security scan) and [`e2e.yml`](./.github/workflows/e2e.yml) (manual Cypress).

### Image registry

Images publish to GitHub Container Registry (GHCR) on push to `main` and on `v*` tags ([`docker-publish.yml`](./.github/workflows/docker-publish.yml)):

| Image     | Pull command                                                |
| --------- | ----------------------------------------------------------- |
| Backend   | `docker pull ghcr.io/fishydanny/minishift-backend:latest`   |
| Client    | `docker pull ghcr.io/fishydanny/minishift-client:latest`    |
| Scheduler | `docker pull ghcr.io/fishydanny/minishift-scheduler:latest` |

Tag scheme: `latest` on `main`, `sha-<short>` on every push, semver tags (`v1.2.3`, `v1.2`, `v1`) on releases. Multi-arch: `linux/amd64` + `linux/arm64`.

### Deploy

Primary deploy: **Docker containers published to GHCR** (backend, client, scheduler) running on a container host (**to be confirmed** — candidates: Render / Railway / Fly), with self-hosted or managed **Postgres + Redis**. The Python scheduler runs as its own container reached via `SCHEDULER_URL`. [`render.yaml`](./render.yaml) is kept as a backup declarative config. Full topology + env vars: [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) §8.

---

## 📁 Repo layout

```
Minishift/
├── client/                 # React SPA (CRA + craco)
│   └── src/{pages,components,context,api,theme,utils}
├── server/                 # Express 4.21.2 API
│   ├── src/{controllers,services,data-access,routes,middleware,utils,types,constants}
│   └── microservices/python-autoscheduler/   # OR-Tools CP-SAT
├── shared/                 # TypeScript type contracts (client + server)
├── db/                     # DB schema (init.sql core + migrations/ — 002 built, 003–004 planned)
├── cypress/                # e2e tests
├── docs/                   # product, architecture, features, flows, GTM, pricing, module specs
├── mockups/                # design mockups
├── docker-compose.yml      # local stack
├── docker-compose.prod.yml # prod stack
├── render.yaml             # backup deploy config
├── Makefile                # common workflows (see CONTRIBUTING.md)
└── .env.example            # env template
```

---

## 📚 Documentation

All depth lives in [`docs/`](./docs) — start at [`docs/README.md`](./docs/README.md):

- [`docs/PRODUCT_OVERVIEW.md`](./docs/PRODUCT_OVERVIEW.md) — vision, ICP, personas, pricing math
- [`ROADMAP.md`](./ROADMAP.md) — milestones M1–M4, sequencing, IP/legal boundaries
- [`docs/FEATURES.md`](./docs/FEATURES.md) — canonical feature catalogue (status + tracking issues)
- [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) — components, data model, auth, deploy, security
- [`docs/USER_FLOWS.md`](./docs/USER_FLOWS.md) — end-to-end persona journeys + per-feature flows
- [`docs/GTM.md`](./docs/GTM.md) — go-to-market: ICP, competitive, channels, funnel, retention
- [`docs/PRICING.md`](./docs/PRICING.md) — tiers, Stripe wiring, trial logic, GST, pricing experiments
- [`docs/HR_MODULE.md`](./docs/HR_MODULE.md) / [`docs/MONITOR_MODULE.md`](./docs/MONITOR_MODULE.md) — module build specs
- [`CONTRIBUTING.md`](./CONTRIBUTING.md) — dev setup, `make` commands, branch/PR conventions

---

## 🙏 Origin

Minishift began as a UNSW COMP3900 capstone project (Team W18A-DATE: Liem Phan, Chloe Hu, Adib Akbari, Benjamin Liu, Danny Li) and is now an independent commercial product maintained by Danny Li. The rostering core was built during the capstone; billing, HR, and Monitor are post-capstone commercial work.

## 📄 License

Proprietary — all rights reserved. See [`LICENSE`](./LICENSE). No open-source licence is granted; contact the repository owner for usage terms. Use of the hosted service is governed by its Terms of Service, not by `LICENSE`.
