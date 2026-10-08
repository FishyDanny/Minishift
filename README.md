# 🌱 Minishift — Workforce Management (Rostering · HR · Monitoring)

> A B2B SaaS for Australian small businesses with shift workers. Starts as roster/shift management and grows into a full workforce platform — onboarding/offboarding + policy management (HR) and consent-based activity monitoring for remote staff (Monitor).

**Status (4 Oct 2026):** Deployed at https://minishift.campsitestudios.net on the owner's self-hosted server, running `main` as rebuilt on 1 October 2026 (`5b73cbf`). Minishift is offered as a **free early access build**: nothing to pay, no card to enter, every feature included. The audit fixes (`quality-pass`, see [`docs/AUDIT.md`](./docs/AUDIT.md)) and the tenant-isolation fix are merged into `main` and live. Not ready to charge: there is no email delivery yet (#73: invites, password reset and roster notices only log), and the Monetisation gates in [`docs/AUDIT.md`](./docs/AUDIT.md) (ABN, Stripe live mode, legal review, tested backups) are open. Revenue target: AU$500/mo (side-business).

**Free early access (from 1 October 2026):** no prices or plans are shown anywhere in the product. The server reads `EARLY_ACCESS` and the client build reads `REACT_APP_EARLY_ACCESS` (parsed in [`shared/types/plans.ts`](./shared/types/plans.ts)); both default to on, which lifts every payment-only limit (the staff limit, the HR plan gate, the subscription gate) and refuses checkout. Stripe billing itself is built and was run end to end in test mode; turning early access off is in [`docs/DEPLOY.md`](./docs/DEPLOY.md) §5. The earlier pricing plan is in [`docs/PRICING.md`](./docs/PRICING.md).

Demo: a 74-second walkthrough of the core job (fictional venue and staff) is recorded by [`scripts/demo/record-demo.mjs`](./scripts/demo/record-demo.mjs).

📖 **For product, architecture, pricing, and go-to-market detail, see [`docs/`](./docs).** This README is the project front door — what Minishift is, how to run it, how to test it, and where the repo lives.

---

## 🗺️ Modules & roadmap

| Module             | Status                      | What it is                                                                                                                                         | Spec                                                                                        |
| ------------------ | --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| **Rostering**      | ✅ Built                    | Auto-scheduling (OR-Tools CP-SAT), shift trading marketplace, bidding, availability, templates, calendar, compliance engine, RBAC, multi-tenancy   | [`docs/FEATURES.md`](./docs/FEATURES.md) §1                                                 |
| **Billing / SaaS** | ✅ Built (M1), switched off | Stripe subscriptions, trial, paywall. Off in production; the app is a free early access build, with no prices shown                                | [`docs/PRICING.md`](./docs/PRICING.md), [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) §6 |
| **HR**             | ✅ Built (M3)               | Onboarding/offboarding pipelines, versioned policies + acknowledgements, screenings, enriched profiles, unified violation feed                     | [`docs/HR_MODULE.md`](./docs/HR_MODULE.md)                                                  |
| **Monitor**        | ⚠️ Partly (M4)              | Backend, consent model, ingest, dashboard built. The Tauri desktop agent is legally-blocked pending surveillance-law sign-off, so nothing captures | [`docs/MONITOR_MODULE.md`](./docs/MONITOR_MODULE.md)                                        |

Full phased plan, sequencing rationale, and IP/legal boundaries: [`ROADMAP.md`](./ROADMAP.md). Live work is tracked in GitHub issues (milestones M1–M4).

> The HR and Monitor modules are **clean-room** equivalents built from functional requirements only — no copied code, schemas, or proprietary logic from any employer-internal system. The Monitor module is consent-first and retention-bounded to comply with the Privacy Act 1988 and state Surveillance Devices Acts.

### The wedge

Minishift's differentiator is **auto-scheduling that keeps to the venue's own limits and explains itself, at a flat per-venue price**:

- The OR-Tools solver treats the venue's limits (default 12h a day, 152h a month, 10h rest between days, all set in Settings) as hard constraints, then spreads the hours across available staff.
- **Why couldn't this shift be filled?** For every shift it leaves open, it names each person and the rule that ruled them out ("Jordan would get only 9h rest before opening Sunday").
- **Publish receipts:** every publish saves who published, when, the limits in force, what the check found, and every shift. Managers can export the receipts for a range of weeks as a CSV (one row per shift, with each person's hours and breaches).

These are the owner's limits, not award interpretation or legal advice. See [`docs/GTM.md`](./docs/GTM.md) for positioning and [`docs/AUDIT.md`](./docs/AUDIT.md) for the current state.

---

## 🧱 Tech stack

| Layer                          | Tech                                                                                                                                                         |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Client (SPA)**               | React 19.3, TypeScript 5.9, MUI v7, React Router 6, Axios, Vite 8 (Vitest for tests), `@minishift/shared` (file dep)                                         |
| **Server (API)**               | Node.js 20+ + Express 4.21.2 (TypeScript), `pg` (Postgres), `ioredis` (Redis), `bcryptjs`, `jsonwebtoken`; containerised (Docker/GHCR)                       |
| **Shared**                     | TypeScript types only (contracts shared by client + server, no `any`)                                                                                        |
| **Auto-scheduler**             | Python 3.11, FastAPI, Google OR-Tools CP-SAT, Pydantic — separate microservice, proxied via `SCHEDULER_URL`                                                  |
| **Database / Auth / Sessions** | Self-hosted Postgres (`pg.Pool`) + Redis (`ioredis`); auth via bcryptjs + self-signed JWT + Redis sessions (HttpOnly `sb-access-token` cookie). No Supabase. |
| **Billing (M1, built)**        | Stripe (Checkout + Billing Portal + webhooks)                                                                                                                |
| **Storage (M3/M4)**            | Built (#86): HR documents go to local disk or an S3-compatible bucket, chosen by `STORAGE_DRIVER` (`server/src/services/storage.service.ts`)                 |
| **Desktop agent (M4)**         | Tauri (planned) — `minishift-agent`, separate repo                                                                                                           |
| **Marketing site (M1)**        | Vite + React + Tailwind — in this repo at [`minishift-site/`](./minishift-site), deploys to Cloudflare Pages (`s72-minishift-site.pages.dev`)                |

Architecture, data model, auth flows, deploy topology, and security: [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md).

---

## 🚀 Quick start

### Prerequisites

- **Node.js 20 LTS** (pinned via `.nvmrc` — run `nvm use`)
- **Docker Desktop** (for local image builds and `docker compose`)

### Run it

```bash
cp .env.example .env        # fill in JWT_SECRET; Stripe keys are optional in dev
make dev                    # = docker compose up: Postgres, Redis, backend, client, scheduler
```

`make dev` is the whole stack in one command (db/init.sql and the migrations load on first boot). Use `docker compose up -d` instead to run it in the background; don't run both.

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

| Suite                | Command                                                                                                          | What it covers                                                                           |
| -------------------- | ---------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| **Server (Jest)**    | `npm --prefix server test`                                                                                       | Unit + integration: shift, bid, trade, availability, compliance services & routes        |
| **Client**           | `npm --prefix client test`                                                                                       | Vitest (jsdom) + Testing Library                                                         |
| **Python scheduler** | `python -m unittest discover -p "test_*.py"` in the scheduler container (see [`docs/AUDIT.md`](./docs/AUDIT.md)) | Timezone and DST, availability, hour caps, rest, roles, overlaps, fairness, why-unfilled |
| **Click-through**    | `node scripts/demo/click-through.mjs <url> <outDir>` (Playwright)                                                | Register to publish at 1440 and 375, fails on console errors or sideways scroll          |
| **e2e (Cypress)**    | `npm run cypress:run`                                                                                            | Browser flows (requires Postgres + Redis running via `docker compose`)                   |

> Tests run per package: `npm --prefix server test` and the client command above. (The stale root `jest.config.ts` that pointed at a nonexistent `tests/` folder has been removed.)

Test catalog and coverage detail: [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) §10.

### Demo venue for sales calls

`DEMO_PASSWORD='<a password>' npm --prefix server run seed:demo` builds "Laneway Coffee": an owner (`owner@laneway.test`), twelve fictional staff and two weeks of open shifts starting next Monday on the venue's clock. Running it again deletes the demo venue and rebuilds it, so each call starts from the same place. Every login uses `DEMO_PASSWORD`, which is never printed. It refuses to run with `NODE_ENV=production` unless `DEMO_SEED_ALLOW_PRODUCTION=yes` is set.

One shift per weekend is deliberately unfillable: only Jordan can work the Saturday close and the Sunday open, and doing both leaves 9 hours of rest against the venue's 10. Run the Auto-Scheduler for a week and it fills 20 of 21 shifts and says why the last one stays open.

---

## 🔧 DevOps

### CI

CI lives in [`.github/workflows/ci.yml`](./.github/workflows/ci.yml) and runs on every PR and push to `main`:

- **lint & format** — `npm run lint`, `npm run check-format`
- **typecheck** — `npx tsc --noEmit` in `server/` and `client/`
- **server tests** — `npm --prefix server test` (Jest)
- **python scheduler** — black, isort, flake8, and `python -m unittest test_scheduler.py -v`
- **docker build** — all three images build (no push) to catch Dockerfile regressions
- **dependency audit** — `npm audit --omit=dev` fails the build on a high or critical advisory in what ships (see `docs/HARDENING.md`)

[`codeql.yml`](./.github/workflows/codeql.yml) runs the CodeQL security queries on every PR, every push to `main` and weekly. Code scanning is not enabled on this private repo, so the results are not uploaded to the Security tab: the SARIF is kept as a build artifact and the job fails on any finding that is neither fixed nor listed, with its reason, in [`.github/codeql/accepted-findings.json`](./.github/codeql/accepted-findings.json). [`e2e.yml`](./.github/workflows/e2e.yml) (Cypress) is manual-only. Dependency updates are planned in [`docs/DEPENDENCY-PLAN.md`](./docs/DEPENDENCY-PLAN.md).

### Image registry

Images publish to GitHub Container Registry (GHCR) on push to `main` and on `v*` tags ([`docker-publish.yml`](./.github/workflows/docker-publish.yml)):

| Image     | Pull command                                                |
| --------- | ----------------------------------------------------------- |
| Backend   | `docker pull ghcr.io/fishydanny/minishift-backend:latest`   |
| Client    | `docker pull ghcr.io/fishydanny/minishift-client:latest`    |
| Scheduler | `docker pull ghcr.io/fishydanny/minishift-scheduler:latest` |

Tag scheme: `latest` on `main`, `sha-<short>` on every push, semver tags (`v1.2.3`, `v1.2`, `v1`) on releases. Multi-arch: `linux/amd64` + `linux/arm64`.

### Deploy

Live deploy: the owner's self-hosted server, reached at https://minishift.campsitestudios.net, running the Docker images (backend, client, scheduler) with Postgres and Redis, billing off. The images are also published to GHCR. The Python scheduler runs as its own container reached via `SCHEDULER_URL`. [`render.yaml`](./render.yaml) is kept as a backup declarative config. Full topology + env vars: [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) §8.

---

## 📁 Repo layout

```
Minishift/
├── client/                 # React SPA (Vite)
│   └── src/{pages,components,context,api,theme,utils}
├── server/                 # Express 4.21.2 API
│   ├── src/{controllers,services,data-access,routes,middleware,utils,types,constants}
│   └── microservices/python-autoscheduler/   # OR-Tools CP-SAT
├── shared/                 # TypeScript type contracts (client + server)
├── db/                     # DB schema (init.sql core + migrations/ 002-015, applied on server boot)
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
