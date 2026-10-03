# Minishift — Architecture

> Comprehensive technical reference for engineers working on the Minishift workforce-management platform (FishyDanny/Minishift).
> Source of truth: the code in this repo. Where this doc describes something that does not yet exist, it is labelled **(planned)** with the milestone that delivers it (see [`ROADMAP.md`](../ROADMAP.md)).

Minishift is a B2B SaaS for AU small businesses with shift workers. It starts as a roster/shift-management product (auto-scheduling, trading, bidding, compliance, RBAC, multi-tenancy) and grows into a full workforce platform via two clean-room modules: **HR** (onboarding/offboarding + policy management) and **Monitor** (consent-based activity monitoring for remote staff). The product is multi-tenant by `company_id`, backed by self-hosted **Postgres** (via `pg.Pool`) + **Redis** (sessions) with **self-hosted auth** (bcrypt + self-signed JWT + Redis sessions — no Supabase), an Express API, a React 19 SPA, a Python OR-Tools scheduler, a Vite marketing site, and a planned Tauri desktop agent. Storage for HR documents / monitor screenshots is **not yet wired** (planned — candidate: local FS / S3 / a hosted object store).

```mermaid
graph TB
    subgraph Browser
        C[Client SPA<br/>React 19 + MUI v7 + Vite]
    end
    subgraph Containers[Docker / GHCR — host to be confirmed]
        L[minishift-site<br/>Vite marketing site]
        V[Client static build<br/>+ Express API<br/>from server/src/app.ts]
        P[Python Auto-Scheduler<br/>FastAPI + OR-Tools CP-SAT<br/>port 3081]
    end
    subgraph Data[Self-hosted data layer]
        DB[(Postgres<br/>db/init.sql + db/migrations/*.sql<br/>app-enforced tenancy)]
        RS[(Redis<br/>sessions, jti lookup)]
    end
    subgraph Stripe
        S[Stripe Billing<br/>Checkout + Portal + Webhooks]
    end
    subgraph Desktop
        A[minishift-agent<br/>Tauri, M4]
    end

    U([User]) --> C
    U --> L
    C -->|/api/* HTTPS, HttpOnly cookie + Bearer| V
    L -->|CTA → app signup| C
    V -->|pg.Pool, app-enforced company_id| DB
    V -->|ioredis, createSession/sessionExists| RS
    V -->|POST /api/scheduler/generate-schedule<br/>SCHEDULER_URL| P
    V -->|Checkout / Portal / Webhook| S
    S -->|raw-body signed webhook| V
    A -->|agent token, /api/monitor/*| V
    A -->|consent + shift-aware capture| V
```

---

## 1. Components

### 1.1 Client (product SPA)

- **Responsibility:** Employee/manager/admin UI for shifts, rosters, availability, trades, bids, templates, calendar, billing, HR (M3), monitor dashboards (M4).
- **Key paths:** `client/src/App.tsx` (root: `ThemeProvider` → `AuthProvider` → `Header` → `Outlet`), `client/src/router.tsx`, `client/src/context/AuthContext.tsx`, `client/src/pages/*` (Login, Register, Dashboard, Bids, ShiftTrading/, Sidebar/AssignShift, ShiftTemplate, Staff, UserManagement, planned Billing/HR/Monitor), `client/src/api/*.api.ts` (axios wrappers, e.g. `ShiftAssign.api.ts`), `client/src/theme/theme.ts`, `client/src/utils/sessionUtils.tsx`.
- **Tech:** React 19.3, TypeScript 5.9, MUI v7 (`@mui/material` 7.3.4 + `@mui/icons-material`), `@emotion/react`, React Router 6.30, Axios 1.20, `date-fns` 4, Vite 8 with `@vitejs/plugin-react` (scripts: `vite` / `npm run build` = typecheck then `vite build` into `client/build/` / `vitest run`), `@minishift/shared` (file dep on `../shared`, reached through the `@shared` alias in `client/vite.config.ts`). Build-time variables keep their Create React App names: `envPrefix` accepts `REACT_APP_`, and source reads `import.meta.env.REACT_APP_*`.
- **Auth on the client:** session token persisted by `AuthContext` and sent via axios headers; backend also accepts the `sb-access-token` HttpOnly cookie. `402` is intercepted to redirect to `/billing` (M1, built).
- **Status:** Rostering built. Billing page + trial banner + 402 interceptor (M1, built), HR pages (M3), Monitor pages (M4) pending.

### 1.2 Server (Express API)

- **Responsibility:** REST API; business logic; Postgres access via `pg.Pool`; multi-tenant scoping (app-enforced `company_id`); RBAC; compliance enforcement; Stripe billing (M1, built); HR + monitor services (M3/M4); proxy to the Python scheduler.
- **Key paths:** `server/src/app.ts` (Express entry; see §5), `server/src/routes/*` (auth, shifts, rosters, user, users, scheduler, availabilities, templates, bids, billing; planned hr, monitor), `server/src/controllers/*` (incl. `billing.controller.ts`), `server/src/services/*` (auth, shift, roster, bid, availability, compliance, notification, reporting, template, timecard, user, stripe; planned hr*, monitor*), `server/src/data-access/*` (repositories), `server/src/middleware/` (`auth.middleware.ts`, `rbac.middleware.ts`, `error.middleware.ts`, `validation.middleware.ts`, `subscription.middleware.ts`), `server/src/utils/database.ts` (Postgres `pg.Pool` + Redis `ioredis`), `server/src/utils/auth.ts` (JWT issue/verify + Redis session helpers), `server/src/utils/logger.ts`, `server/src/types/auth-request.ts`.
- **Tech:** Node.js 20+ + Express 4.21.2 (TypeScript), `pg`, `ioredis`, `bcryptjs`, `jsonwebtoken`, `cookie-parser`, `cors`, `dotenv`. No `@supabase/supabase-js` dependency. Tests via Jest (unit + integration); Cypress for e2e.
- **Containerised:** the app runs as a long-running process in a container (see §8). `app.ts` still exports the Express app and skips `app.listen` when `process.env.VERCEL` is set, but the real deploy path is Docker/GHCR; the Vercel guard is retained only for legacy compatibility.
- **Status:** Rostering built. Billing stack + `requireActiveSubscription` (M1, built), HR routes (M3), monitor routes (M4) pending.

### 1.3 Shared (TS types)

- **Responsibility:** Single source of typed contracts imported by both `client` and `server` (avoids drift). Consumed by the client via the `@minishift/shared` file dependency.
- **Key paths:** `shared/types/` — `index.ts`, `user.types.ts` (defines `Role` enum: `employee | team_leader | manager | admin`, `EmploymentType`, `Employee` interface), `shift.types.ts`, `roster.types.ts`, `availability.types.ts`, `bid.types.ts`, `template.types.ts`, `billing.types.ts` (M1, built: `Plan`, `SubscriptionStatus`, `CheckoutRequest`, `SubscriptionInfo`, etc.). Planned: HR/monitor types (M3/M4).
- **Tech:** TypeScript only, no runtime.
- **Status:** Rostering + billing types present. HR/Monitor types pending.
- **Rule:** Per the global TS rule, no `any` type declarations here — only interfaces and enums.

### 1.4 Python auto-scheduler

- **Responsibility:** Constraint-based shift assignment using Google OR-Tools CP-SAT. Enforces 12h daily cap, 152h monthly cap, 10h rest between consecutive-day shifts, role eligibility, availability matching, no overlapping assignments, month-boundary constraints.
- **Key paths:** `server/microservices/python-autoscheduler/main.py` (FastAPI app, port 3081), `scheduler.py` (OR-Tools solver logic), `scheduler_api.py` (router, mounted under `/api/scheduler`), `constraints.py`, `test_scheduler.py`, `requirements.txt`, `Dockerfile`.
- **Tech:** Python 3.11, FastAPI 0.104, uvicorn 0.24, `ortools` 9.14, `pydantic` 2.12, `python-dotenv`.
- **Transport:** The Express server proxies requests to it via `SCHEDULER_URL` (set in container env); the client never calls it directly. The scheduler's router prefix is `/api/scheduler`, so its `generate-schedule` endpoint is reached at `${SCHEDULER_URL}/api/scheduler/generate-schedule`.
- **Status:** Built and tested (`test_scheduler.py`).

### 1.5 Desktop agent — `minishift-agent` (planned, M4)

- **Responsibility:** Consent-first capture of screenshots, active-window title + URL, and idle detection for remote staff during scheduled shifts only; blocklist matching; encrypted upload to the backend ingest endpoints; employee transparency UI.
- **Key paths:** New, separate repo `minishift-agent` (not in this monorepo).
- **Tech:** Tauri (preferred over Electron — smaller, Rust core, lower overhead). Talks to the backend with an **agent token**, not the user's session JWT.
- **Status:** Planned (M4). Consent + retention are blocking per the Privacy Act 1988 / state Surveillance Devices Acts.

### 1.6 Marketing site — `minishift-site` (planned, M1)

- **Responsibility:** Public landing + pricing page; CTA links into the app's signup URL.
- **Key paths:** New dir `/Users/danny/Documents/projects/minishift-site` (separate git repo).
- **Tech:** Vite + React + Tailwind. Env: `VITE_APP_URL`.
- **Status:** Planned (M1).

---

## 2. Data model

All core tables are `company_id`-scoped. There is **no Supabase and no RLS** — tenancy is enforced in application SQL (every query filters by `company_id` derived from `req.user`). Source: `db/init.sql` (auto-loaded on first postgres boot) plus idempotent `db/migrations/*.sql` (e.g. `002_subscriptions.sql`) for existing volumes. int8 columns are parsed to JS numbers via `pg.types.setTypeParser` (see `server/src/utils/database.ts`).

```mermaid
erDiagram
    companies ||--o{ profiles : "has"
    companies ||--o{ codes : "issues"
    companies ||--o{ rosters : "owns"
    companies ||--o{ shifts : "owns"
    companies ||--o{ availabilities : "scopes"
    companies ||--o{ trades : "scopes"
    companies ||--o{ shift_bids : "scopes"
    companies ||--o{ templates : "owns"
    profiles ||--o{ shifts : "employee_id"
    profiles ||--o{ availabilities : "employee_id"
    profiles ||--o{ trades : "shift_owner_id / offering_employee_id"
    profiles ||--o{ shift_bids : "bidder_id"
    rosters ||--o{ shifts : "roster_id"
    shifts ||--o{ trades : "posted_shift_id / offered_shift_id"
    shifts ||--o{ shift_bids : "shift_id"
    availabilities ||--o{ availabilities : "parent_id (repeat series)"
    templates }o--o{ template_roster : "rosters JSONB"
    templates }o--o{ template_shifts : "shifts JSONB"

    companies {
        uuid id PK
        text name
        timestamptz created_at
    }
    profiles {
        uuid id PK "single identity table"
        text first_name
        text last_name
        text email UK "UNIQUE NOT NULL"
        text password_hash "bcryptjs"
        text role "employee|team_leader|manager|admin"
        text employment_type "casual|part-time|full-time"
        uuid company_id FK
        timestamptz created_at
    }
    codes {
        uuid id PK
        text code UK
        uuid company_id FK
        text role
        bool is_valid
        timestamptz expires_at
        uuid used_by
        timestamptz used_at
    }
    rosters {
        bigint id PK
        date date
        text roster_name
        jsonb shifts
        int assigned
        uuid company_id FK
        uuid created_by
    }
    shifts {
        bigint id PK
        uuid employee_id FK
        uuid company_id FK
        bigint roster_id FK
        timestamptz time_start
        timestamptz time_end
        text location
        text role_tag
        text status "scheduled|active|completed|cancelled"
        date date
        bool is_trading
        bool is_overnight
        uuid previous_shift_owner
        uuid created_by
    }
    availabilities {
        uuid id PK
        uuid employee_id FK
        uuid company_id FK
        timestamptz start
        timestamptz end
        bool full_day
        text repeat "None|Daily|Weekly|Fortnightly|Monthly|Weekday|Weekend"
        timestamptz repeat_end
        uuid parent_id FK
    }
    trades {
        uuid id PK
        bigint posted_shift_id FK
        bigint offered_shift_id FK
        uuid company_id FK
        uuid shift_owner_id FK
        uuid offering_employee_id FK
        text owner_review_status "pending|accepted|rejected"
        text manager_review_status "pending|approved|rejected|cancelled|withdrawn"
        uuid reviewed_by
        timestamptz shift_start_date
    }
    shift_bids {
        uuid id PK
        bigint shift_id FK
        uuid bidder_id FK
        uuid company_id FK
    }
    templates {
        bigint id PK
        uuid company_id FK
        text template_name
        text template_status "draft|..."
        jsonb rosters
        uuid created_by
    }
    template_roster {
        bigint id PK
        text roster_name
        jsonb shifts
    }
    template_shifts {
        bigint id PK
        text role
        text time_start
        text time_stop
    }
```

There is **no** `on_auth_user_created` / `handle_new_user` trigger. `profiles` is the single identity table — `AuthService.register` (`server/src/services/auth.service.ts`) creates the `profiles` row directly (bcrypt-hashed password, email, name, role, company_id). See §3 for the full auth flow.

### Migrations 002–004

`002_subscriptions.sql` is in the repo (`db/migrations/`). `003_hr.sql` and `004_monitor.sql` are planned (M3/M4); see [`ROADMAP.md`](../ROADMAP.md) and the module specs.

```mermaid
erDiagram
    companies ||--o{ subscription_events : "logs"
    companies ||--o{ policies : "publishes"
    companies ||--o{ employee_documents : "scopes"
    companies ||--o{ onboarding_tasks : "scopes"
    companies ||--o{ offboarding_tasks : "scopes"
    companies ||--o{ screenings : "scopes"
    companies ||--o{ blocklists : "defines"
    companies ||--o{ monitor_consents : "scopes"
    companies ||--o{ activity_events : "scopes"
    companies ||--o{ screenshots : "scopes"
    companies ||--o{ flagged_sites : "scopes"
    companies ||--o{ productivity_scores : "scopes"
    companies ||--o{ monitor_retention_settings : "has"
    profiles ||--o{ policy_acknowledgements : "acks"
    policies ||--o{ policy_acknowledgements : "acked by"
    profiles ||--o{ employee_documents : "owns"
    profiles ||--o{ onboarding_tasks : "assigned"
    profiles ||--o{ offboarding_tasks : "assigned"
    profiles ||--o{ screenings : "subject"
    profiles ||--o{ monitor_consents : "consents"
    profiles ||--o{ activity_events : "subject"
    profiles ||--o{ screenshots : "subject"
    profiles ||--o{ flagged_sites : "subject"
    profiles ||--o{ productivity_scores : "subject"
    blocklists ||--o{ flagged_sites : "matches"
    activity_events ||--o{ screenshots : "captures"
    activity_events ||--o{ flagged_sites : "flags"
    shifts ||--o{ activity_events : "shift_id (optional)"
    shifts ||--o{ productivity_scores : "shift_id"

    companies {
        uuid id PK
        text stripe_customer_id "002"
        text plan "002 trial|small|pro|canceled"
        timestamptz trial_ends_at "002"
        text subscription_status "002"
    }
    subscription_events {
        uuid id PK
        text event_id UK "Stripe idempotency"
        uuid company_id FK
        jsonb payload
        timestamptz created_at
    }
    policies {
        uuid id PK
        uuid company_id FK
        text title
        text body
        int version
        timestamptz published_at
        uuid superseded_by
    }
    policy_acknowledgements {
        uuid id PK
        uuid policy_id FK
        uuid profile_id FK
        int policy_version
        timestamptz acknowledged_at
    }
    employee_documents {
        uuid id PK
        uuid profile_id FK
        uuid company_id FK
        text type "contract|ID|cert|other"
        text storage_path
        timestamptz uploaded_at
    }
    onboarding_tasks {
        uuid id PK
        uuid company_id FK
        uuid profile_id FK
        text title
        text kind
        text status
        timestamptz due_at
        timestamptz completed_at
    }
    offboarding_tasks {
        uuid id PK
        uuid company_id FK
        uuid profile_id FK
        text title
        text kind
        text status
        timestamptz completed_at
    }
    screenings {
        uuid id PK
        uuid profile_id FK
        uuid company_id FK
        text kind
        text status
        text provider_ref
        text result
        timestamptz completed_at
    }
    blocklists {
        uuid id PK
        uuid company_id FK
        text pattern
        text category
        text severity
        uuid created_by
    }
    monitor_consents {
        uuid id PK
        uuid profile_id FK
        uuid company_id FK
        timestamptz consented_at
        int policy_version
        text agent_id
        timestamptz revoked_at
    }
    activity_events {
        uuid id PK
        uuid profile_id FK
        uuid company_id FK
        bigint shift_id FK
        timestamptz ts
        text active_window_title
        text active_url
        int duration_ms
        int idle_ms
    }
    flagged_sites {
        uuid id PK
        uuid profile_id FK
        uuid company_id FK
        uuid activity_event_id FK
        uuid blocklist_id FK
        timestamptz ts
        text severity
    }
    screenshots {
        uuid id PK
        uuid profile_id FK
        uuid company_id FK
        uuid activity_event_id FK
        text storage_path
        timestamptz ts
        timestamptz retention_until
    }
    productivity_scores {
        uuid id PK
        uuid profile_id FK
        uuid company_id FK
        bigint shift_id FK
        int active_ms
        int idle_ms
        int flagged_count
        numeric score
    }
    monitor_retention_settings {
        uuid company_id PK
        int activity_retention_days
        int screenshot_retention_days
    }
```

- **002 subscriptions** (M1, built, `db/migrations/002_subscriptions.sql`): adds `stripe_customer_id`, `plan`, `trial_ends_at`, `subscription_status` to `companies`; new `subscription_events` table (Stripe webhook idempotency log, `event_id` unique).
- **003 HR** (M3, `003_hr.sql`): `policies`, `policy_acknowledgements`, `employee_documents`, `onboarding_tasks`, `offboarding_tasks`, `screenings`, plus `profile_extensions` (emergency contact, certifications JSONB, employment history JSONB, start/end dates).
- **004 monitor** (M4, `004_monitor.sql`): `monitor_consents`, `blocklists`, `activity_events`, `flagged_sites`, `screenshots`, `productivity_scores`, `monitor_retention_settings`.

---

## 3. Auth & sessions

Identity is self-hosted. The `profiles` table is the single identity table, carrying `password_hash` (bcryptjs) + a UNIQUE NOT NULL `email`. `server/src/utils/auth.ts` issues/verifies self-signed **JWT** (jsonwebtoken, `JWT_SECRET`) with a `jti`; sessions are recorded/checked in **Redis** (`createSession` / `sessionExists` / `destroySession`). There is **no Supabase Auth**, no `admin.createUser`, and no `handle_new_user` / `on_auth_user_created` trigger.

### Register flow

`POST /auth/register` → `AuthService.register` (`server/src/services/auth.service.ts`):

1. Validate password (≥8 chars, uppercase + lowercase + digit).
2. Branch on input:
   - **`companyName` provided** → insert a `companies` row → `role = 'admin'`. Also sets `plan = 'trial'`, `trial_ends_at = now() + 14 days`, `subscription_status = 'trialing'` (M1, built).
   - **`inviteCode` provided** → look up `codes` row, validate `is_valid` + `expires_at` + `role` → `companyId = codeRow.company_id`, `role = codeRow.role`.
   - Neither → `Error('Must provide companyName or inviteCode')`.
3. Hash the password with bcryptjs and insert the `profiles` row directly (email, password_hash, first_name, last_name, role, company_id).
4. If invite code, mark `codes.is_valid = false`, set `used_by` + `used_at`.

### Login flow

`POST /auth/login` → `AuthService.login`: load `profiles` by email → verify bcrypt password → issue a self-signed JWT (with `jti`) via `verifyAccessToken`/`createAccessToken` → `createSession` records the `jti` in Redis → set the HttpOnly cookie `sb-access-token` (sameSite=lax, 24h, secure in production).

### Request auth (`requireAuth` — `server/src/middleware/auth.middleware.ts`)

- Token resolution order: **HttpOnly cookie `sb-access-token`** first, then **`Authorization: Bearer <token>`** fallback.
- `verifyAccessToken` verifies the self-signed JWT and returns the `jti`.
- `sessionExists(jti)` checks Redis that the session is still live.
- Then loads the full `profiles` row and attaches it to `req.user` (typed `Employee`).
- 401 on missing/invalid token, missing Redis session, or missing profile.

```mermaid
sequenceDiagram
    participant FE as Client
    participant API as Express /auth
    participant Svc as AuthService
    participant Auth as auth.ts (JWT + bcrypt)
    participant Redis as Redis
    participant DB as Postgres (pg.Pool)

    Note over FE,API: Register
    FE->>API: POST /auth/register {email,password,firstName,lastName,companyName}
    API->>Svc: register(...)
    alt companyName
        Svc->>DB: insert companies {name, plan=trial, trial_ends_at=now+14d}
        Svc->>Svc: role='admin'
    else inviteCode
        Svc->>DB: select codes where code=?
        Svc->>Svc: role=codeRow.role
    end
    Svc->>Auth: bcrypt.hash(password)
    Svc->>DB: insert profiles {email, password_hash, name, role, company_id}
    alt inviteCode
        Svc->>DB: update codes set is_valid=false, used_by, used_at
    end
    Svc-->>API: {userId, companyId, role}
    API-->>FE: 200 + session

    Note over FE,API: Login
    FE->>API: POST /auth/login {email,password}
    API->>Svc: login(...)
    Svc->>DB: select profiles where email=?
    Svc->>Auth: bcrypt.compare(password, hash)
    Svc->>Auth: sign JWT {jti}
    Svc->>Redis: createSession(jti)
    API-->>FE: 200 + HttpOnly cookie sb-access-token

    Note over FE,API: Authenticated request
    FE->>API: GET /shifts/my-shifts (cookie or Bearer)
    API->>API: requireAuth: verifyAccessToken(token)
    API->>Redis: sessionExists(jti)
    API->>DB: select profiles where id=jwt.sub
    API->>API: req.user = profile
    API->>API: route handler (company_id-scoped query)
    API-->>FE: 200 + data
```

---

## 4. Multi-tenancy & RBAC

### Tenant isolation

- Every resource row carries a `company_id` column (`shifts`, `rosters`, `availabilities`, `trades`, `shift_bids`, `templates`, `codes`; planned HR + monitor tables likewise).
- Every service query filters by `company_id` derived from `req.user.company_id` (set by `requireAuth`). A user in company A can never read or write company B's rows through the API.
- **There is no RLS and no service-role key.** Tenant isolation is **enforced in application code** — every query scopes by `company_id` from `req.user`.
- **Limits of this guarantee:** if a service handler forgets to scope by `company_id`, the `pg.Pool` client will return cross-tenant data — nothing in Postgres will save you. Mitigations: keep scoping in the data-access layer (`server/src/data-access/*.repository.ts`), enforce `company_id` in every repository method, and add integration tests that assert cross-tenant 403/empty results. Per-user RLS is a future hardening item (see §12).

### RBAC

- Roles: `employee`, `team_leader`, `manager`, `admin` (`shared/types/user.types.ts` `Role` enum; matches the `profiles.role` CHECK constraint).
- `requireRole(...allowed: Role[])` (`server/src/middleware/rbac.middleware.ts`) — returns 403 `Forbidden` if `req.user.role` is not in `allowed`; otherwise `next()`. Used per-route, e.g. `router.post('/create', requireAuth, requireRole(Role.Manager, Role.Admin), handler)`.
- Role semantics (from README): employee = personal shifts + availability; team_leader = team schedules; manager = department schedules, rosters, assignments, auto-scheduler; admin = full system access + invite code generation + user management.
- `shifts.role_tag` (same enum) constrains which employees can be assigned to a shift (role-or-below).
- Invite codes carry the role the joiner will receive (`codes.role`); only admins generate codes (`AuthService.generateInviteCode` enforces `profile.role === 'admin'`).

---

## 5. Request pipeline

`server/src/app.ts` constructs the Express app and mounts middleware + routes in this order:

0. `app.set('trust proxy', trustProxyHops())` — hop count from `TRUST_PROXY`, default `0`. Not a boolean; see §9.
1. `helmet()` with `crossOriginResourcePolicy: 'cross-origin'` (#78)
   1b. `pino-http` — assigns the request id before anything can fail (#80)
2. `cors({ origin: process.env.CORS_ORIGIN || 'http://localhost:3000', credentials: true })`
3. `express.json()` (with a `verify` hook on `/billing/webhook` that captures the **raw body** for Stripe signature verification)
4. `cookieParser()`
5. `enforceSameOrigin` — rejects POST/PUT/PATCH/DELETE carrying a foreign `Origin` (#78; the CSRF stance, §9)
6. `GET /health` (basic liveness) and `GET /readyz` (checks `pool.query('SELECT 1')` + `redis.ping()`) — mounted **before** auth so they're always reachable.
7. `/api-docs` mounts an extra `helmet.contentSecurityPolicy` that permits the Swagger UI CDN — path-scoped, so the relaxation never reaches a data route.
8. `/auth/login` and `/auth/register` carry `authRateLimiter` (`express-rate-limit`, defaults 10 per 10 min per address, skipped when `NODE_ENV=test`).
9. Route mounts (each router applies its own `requireAuth` / `requireRole` / `requireActiveSubscription` per-route):
   - `/auth`, `/shifts`, `/rosters`, `/user`, `/scheduler`, `/availabilities`, `/templates`, `/bids`, `/billing`
10. **Dual mount:** every router above is also mounted under `/api/*` (`/api/auth`, `/api/shifts`, …). This lets the same Express app serve the Vite dev client and the containerised backend behind the same paths.
11. `if (!process.env.VERCEL) app.listen(port)` — binds a port when not on Vercel. `port` defaults to `3080`. (The Vercel guard is legacy; the real path is containers.)
12. `notFoundHandler` then `errorHandler` — terminal, mounted after every route including the `/api/*` duplicates. Nothing may be mounted after them (#80).
13. `export default app`.

### Where subscription / plan gates slot in (M1, built; M3 planned)

- `requireActiveSubscription` (M1, built) and `requirePlan('pro')` (M3, planned) are **per-route**, applied **after** `requireAuth` (and after `requireRole` where relevant), **never globally** — so `/auth/*` and `/billing/*` stay reachable for expired/canceled users (they must be able to log in and pay). When `STRIPE_SECRET_KEY` is unset the gate is **bypassed** (returns active) so dev/test pass without Stripe.
- Example (M1): `router.get('/my-shifts', requireAuth, requireActiveSubscription, handler)`. Resource routers (shifts, rosters, scheduler, availabilities, templates, bids) now gate with `requireActiveSubscription` after `requireAuth`.
- Example (M3): `router.post('/policies', requireAuth, requireActiveSubscription, requirePlan('pro'), requireRole(Role.Admin), handler)`.
- The webhook route (`POST /billing/webhook`) takes the **raw body** and no auth — its raw body is captured via the `express.json()` `verify` hook on that path so Stripe signature verification works.

```mermaid
flowchart LR
    R([Request]) --> HELMET[helmet<br/>security headers]
    HELMET --> LOG[pino-http<br/>assigns x-request-id]
    LOG --> CORS[cors<br/>origin=CORS_ORIGIN]
    CORS --> JSON[express.json<br/>verify hook on /billing/webhook]
    JSON --> CP[cookieParser]
    CP --> SO[enforceSameOrigin<br/>mutations only]
    SO --> HEALTH["/health + /readyz<br/>no auth"]
    HEALTH --> ROUTES[/Route mounts/]
    ROUTES --> DUAL[Dual mount<br/>/x and /api/x]
    DUAL --> NF[notFoundHandler<br/>JSON 404]
    NF --> EH[errorHandler<br/>logs + envelope, no stack]
    EH --> END{VERCEL?}
    END -->|no| LISTEN[app.listen 3080]
    END -->|yes| EXPORT[export app<br/>legacy guard]

    subgraph Per-route middleware chain
        AUTH[requireAuth<br/>→ req.user] --> SUB[requireActiveSubscription<br/>(M1, built; resource routes only)]
        SUB --> PLAN[requirePlan 'pro'<br/>(M3, HR routes only)]
        PLAN --> ROLE[requireRole<br/>manager/admin]
        ROLE --> HANDLER[route handler]
    end
```

---

## 6. Billing architecture (M1 — built)

Stripe subscriptions per company. 14-day trial, no card up front; $29 Small / $69 Pro (AUD/mo). **There is no Premium tier on any surface** — it was removed in #90 because the Monitor feature it is built on is blocked pending Privacy Act / Surveillance Devices Act sign-off. `companies.plan` still accepts `premium` at the schema level so the constraint need not change when it returns. Source: `ROADMAP.md` M1 and the code in the paths below.

### Components

- `server/src/services/stripe.service.ts` — `createCheckoutSession`, `createPortalSession`, `getCompanySubscription`, `isPlanActive`, `handleStripeEvent`.
- `server/src/controllers/billing.controller.ts` + `server/src/routes/billing.routes.ts` — `POST /billing/checkout` (requireAuth + admin), `POST /billing/portal` (requireAuth + admin), `GET /billing/subscription` (any authed user), `POST /billing/webhook` (**no auth**, raw body, signature verified).
- `server/src/middleware/subscription.middleware.ts` — `requireActiveSubscription`: reads the company row via `req.user.company_id`; passes if `plan` is NULL (grandfathered/active), `plan='trial' AND trial_ends_at > now()`, or `plan IN ('small','pro') AND subscription_status='active'`; else `402` with `{ redirect: '/billing' }`. When `STRIPE_SECRET_KEY` is unset the gate short-circuits to active (no DB hit) so dev/test pass. Blocked states: `canceled` / `unpaid` / `incomplete`.
- `shared/types/billing.types.ts` — `Plan`, `SubscriptionStatus`, `CheckoutRequest`, `SubscriptionInfo`, etc. (no `any`).
- Trial creation: in `AuthService.register`, the `companyName` branch sets `plan='trial'`, `trial_ends_at = now() + interval '14 days'`, `subscription_status='trialing'`. Invite-code joiners inherit the company's plan — no change needed.
- Client: `client/src/api/billing.api.ts`, `client/src/pages/Billing.tsx`, `client/src/components/TrialBanner.tsx`, a 402 axios interceptor in `client/src/config.ts` → redirect to `/billing`, and a `/billing` route + admin sidebar entry.
- Tests: `server/tests/unit/middleware/subscription.middleware.test.ts`, `server/tests/unit/services/billing.webhook.test.ts`.
- The raw webhook body is captured via an `express.json()` `verify` hook on the `/billing/webhook` path.

### Env vars (`.env.example`)

`STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_SMALL_PRICE_ID`, `STRIPE_PRO_PRICE_ID`, `STRIPE_PREMIUM_PRICE_ID`, `APP_URL` (checkout `success_url` / `cancel_url`). Also: `DATABASE_URL` (or `POSTGRES_USER/PASSWORD/HOST/PORT/DB`), `REDIS_URL`, `JWT_SECRET`, `PORT`, `NODE_ENV`, `CORS_ORIGIN`, `SCHEDULER_URL`, `REACT_APP_BACKEND_URL`. There are **no** `SUPABASE_URL` or `SUPABASE_SERVICE_ROLE_KEY` vars.

```mermaid
sequenceDiagram
    participant FE as Client /billing
    participant API as Express /billing
    participant ST as Stripe
    participant DB as Postgres companies
    participant WH as Stripe webhook

    Note over FE,API: Trial signup
    FE->>API: POST /auth/register {companyName}
    API->>DB: insert companies {plan:'trial', trial_ends_at:now+14d}
    API-->>FE: session (plan=trial, gate passes)

    Note over FE,ST: Checkout
    FE->>API: POST /billing/checkout {priceId}
    API->>ST: Checkout.Session.create(success_url=APP_URL/billing)
    ST-->>API: session.url
    API-->>FE: redirect to session.url
    FE->>ST: pay (test card 4242...)
    ST->>WH: checkout.session.completed
    WH->>API: POST /billing/webhook (raw body, signed)
    API->>API: verify signature; idempotent insert subscription_events(event_id)
    API->>DB: update companies set plan='small'|'pro', subscription_status='active', stripe_customer_id
    API-->>WH: 200
    FE->>API: GET /billing (now plan=small/pro; gate passes)

    Note over FE,ST: Portal + cancel
    FE->>API: POST /billing/portal
    API->>ST: BillingPortal.Session.create
    ST-->>FE: portal URL
    FE->>ST: cancel subscription
    ST->>WH: customer.subscription.deleted
    WH->>API: POST /billing/webhook
    API->>DB: update companies set plan='canceled', subscription_status='canceled'
    Note over API: subsequent resource routes return 402
```

---

## 7. Monitor architecture (M4 — planned)

Consent-first, shift-bounded activity monitoring for remote staff. Source: [`docs/MONITOR_MODULE.md`](./MONITOR_MODULE.md). **Consent + notification + retention are blocking** (Privacy Act 1988, state Surveillance Devices Acts).

### Agent auth (separate from sessions)

The desktop agent (`minishift-agent`, Tauri) authenticates with an **agent token** issued by `monitor-auth.service.ts` and bound to a `monitor_consents` row. Ingest endpoints (`/api/monitor/ingest/*`) accept **only** the agent token — never the user's session JWT. Tokens are hashed at rest; rotation is tied to consent revocation.

### Shift-aware capture

The agent queries the backend (via `ShiftService`) for the employee's active shift window. **Off-shift = no capture** by default (no screenshots, no URL/window events). This is the key fairness + compliance lever and pairs with `services/timecard.service.ts` so activity is correlated to scheduled shifts, not 24/7 surveillance.

### Ingest pipeline

`monitor-ingest.service.ts`: agent-token-auth'd, rate-limited, consent-gated ingestion of `activity_events`, `screenshots` (storage layer TBD — planned; candidate: local FS / S3 / a hosted object store, `retention_until` set), and `flagged_sites` (matched against `blocklists` either client-side pre-upload or server-side).

### Retention

`retention.service.ts` runs a scheduled purge of `activity_events` older than the company's retention window and `screenshots` past `retention_until`; also handles employee data-export + deletion (right of access).

```mermaid
sequenceDiagram
    participant A as minishift-agent (Tauri)
    participant API as Express /api/monitor
    participant SH as ShiftService
    participant DB as Postgres
    participant ST as Storage (TBD)
    participant DASH as Manager dashboard

    Note over A,API: Consent (one-time)
    A->>API: POST /monitor/consent {policy_version}
    API->>DB: insert monitor_consents {consented_at, agent_id}
    API->>A: agent_token (hashed at rest)

    Note over A,API: Shift-aware capture
    A->>API: GET /monitor/active-shift (agent_token)
    API->>SH: getActiveShift(profile_id)
    SH-->>API: shift or null
    API-->>A: shift window or "off-shift"
    alt on-shift
        A->>A: screenshot + active window/URL
        A->>API: POST /monitor/ingest/events (agent_token, rate-limited)
        API->>DB: insert activity_events
        A->>API: POST /monitor/ingest/screenshot (agent_token)
        API->>ST: put private bucket, retention_until
        API->>DB: insert screenshots {storage_path, retention_until}
        A->>API: POST /monitor/ingest/flag (matched blocklist)
        API->>DB: insert flagged_sites
    else off-shift
        A-->>A: idle, no capture
    end

    Note over DASH,DB: Dashboard
    DASH->>API: GET /monitor/dashboard (requireAuth + Pro/Premium + manager)
    API->>DB: select activity_events, flagged_sites, screenshots, productivity_scores
    API-->>DASH: timeline + gallery (time-boxed to shifts)

    Note over DB,ST: Retention cron
    API->>DB: delete activity_events where ts < now() - retention
    API->>ST: delete screenshots where retention_until < now()
```

---

## 8. Deploy topology

The app is **containerised via Docker** (`docker-compose.yml` runs postgres + redis + backend + scheduler + client locally) with **CI/CD publishing images to GHCR** (per the recent commit "dockerise, CI/CD to GHCR, health endpoints"). So production = container hosting (host choice is still **to be confirmed** — candidates: Render / Railway / Fly). `app.ts` still has the `if (!process.env.VERCEL) app.listen` guard but the real path is containers; `render.yaml` is kept as a backup/declarative config.

- **Containers (GHCR):** backend, client, and scheduler images publish on push to `main` and on `v*` tags (`docker-compose.yml` for local, `docker-compose.prod.yml` for prod). Multi-arch `linux/amd64` + `linux/arm64`. Pull commands: `ghcr.io/fishydanny/minishift-backend:latest`, `...-client:latest`, `...-scheduler:latest`.
- **Postgres + Redis:** self-hosted in Docker (`docker-compose.yml`); in production, a managed Postgres/Redis is fine too. Schema is auto-loaded from `db/init.sql` on first postgres boot, plus idempotent `db/migrations/*.sql` for existing volumes. **Auth is self-hosted** (bcrypt + JWT + Redis sessions).
- **Python scheduler:** its own container, reached via `SCHEDULER_URL`. Env: `PORT=3081`, `PYTHONUNBUFFERED=1`.
- **Stripe** hosts billing; the webhook endpoint is the app's `/billing/webhook` (or `/api/billing/webhook`) URL registered in the Stripe dashboard with `STRIPE_WEBHOOK_SECRET`.
- **`minishift-agent`** runs on distributed employee desktops (Tauri, M4).
- **`render.yaml`** is kept as a backup deploy config (Render web services). Production host is **(to be confirmed)**.

```mermaid
flowchart TB
    subgraph GV[User browser]
        U([User])
    end
    subgraph CTN[Containers — host to be confirmed]
        VAPP[Backend + Client images<br/>from GHCR]
        VSITE[Landing image<br/>Vite marketing site]
        PY[Python scheduler<br/>FastAPI :3081]
    end
    subgraph DATA[Self-hosted data]
        DB[(Postgres<br/>db/init.sql + migrations)]
        RS[(Redis<br/>sessions)]
    end
    subgraph SP[Stripe]
        STB[Billing + webhooks]
    end
    subgraph DT[Desktop]
        AGENT[minishift-agent<br/>Tauri]
    end

    U --> VSITE
    U --> VAPP
    VAPP -->|pg.Pool, app-enforced company_id| DB
    VAPP -->|ioredis sessions| RS
    VAPP -->|SCHEDULER_URL /api/scheduler/*| PY
    VAPP -->|Checkout/Portal/Webhook| STB
    STB -->|signed webhook /billing/webhook| VAPP
    AGENT -->|agent token /api/monitor/*| VAPP
```

---

## 9. Security & compliance

- **No service-role key.** `server/src/utils/database.ts` constructs a `pg.Pool` from `DATABASE_URL` (or `POSTGRES_*` vars) and an `ioredis` client from `REDIS_URL`. There is no Supabase client and no key to ship; the client never sees DB credentials. int8 → number via `pg.types.setTypeParser`.
- **HttpOnly cookies.** Login sets `sb-access-token` as an HttpOnly cookie (sameSite=lax, 24h, secure in production); `requireAuth` prefers the cookie and falls back to `Authorization: Bearer`. This limits token theft via XSS.
- **JWT + Redis sessions.** `server/src/utils/auth.ts` signs/verifies JWTs with `JWT_SECRET`; sessions are recorded in Redis by `jti` (`createSession`/`sessionExists`/`destroySession`).
- **CORS origin pin.** `cors({ origin: CORS_ORIGIN || 'http://localhost:3000', credentials: true })` — production must set `CORS_ORIGIN` to the app origin.
- **Stripe webhook signature.** `POST /billing/webhook` verifies the Stripe signature against `STRIPE_WEBHOOK_SECRET` on the **raw body** (captured via the `express.json()` `verify` hook on that path). `subscription_events.event_id` unique provides idempotent replay.
- **Tenant isolation.** App-enforced `company_id` scoping on every query (see §4). No RLS. Future hardening: per-user RLS policies as defence-in-depth.
- **Agent-token hashing (M4).** Monitor agent tokens are hashed at rest; rotation tied to consent revocation; ingest endpoints reject unauthenticated/non-consented agents (401/403) and are rate-limited.
- **Monitor consent + retention (M4).** No capture before a `monitor_consents` row exists; capture bounded to scheduled shifts; retention purge cron; employee data-export + deletion. **Lawyer review required** — Australian Privacy Act 1988 (APPs 3, 5, 11, 13), state Surveillance Devices Acts (NSW, Vic, etc.), and Fair Work considerations. Flagged in `docs/MONITOR_MODULE.md` as blocking.
- **Data residency.** Select the Postgres/Redis host region for AU data residency (Sydney region) to keep personal/employee data in Australia.
- **Security headers (#78, built).** `helmet()` runs first in the pipeline: HSTS, `nosniff`, `SAMEORIGIN` framing, a `default-src 'self'` CSP, and `x-powered-by` stripped. `crossOriginResourcePolicy` is widened to `cross-origin` on purpose — helmet's `same-origin` default stops the separately-hosted SPA using responses it fetched. `/api-docs` gets a path-scoped CSP allowing `cdn.jsdelivr.net` plus inline styles, because Swagger UI loads its bundle from that CDN; without the override the docs page renders blank, and with a global override every data route would inherit the relaxation.
- **Auth rate limiting (#78, built).** `express-rate-limit` on `/auth/login` and `/auth/register`, default 10 attempts per 10 minutes per address, configurable via `AUTH_RATE_LIMIT_MAX` / `AUTH_RATE_LIMIT_WINDOW_MS`. One limiter instance backs both the `/auth` and `/api/auth` mounts, so the budget is per address, not per path. Skipped when `NODE_ENV=test`; the Cypress workflow raises the ceiling instead, because it runs against a server that is not in test mode.
- **General API rate limiting (built, from CodeQL `js/missing-rate-limiting`).** A second `express-rate-limit` instance is mounted in `app.ts` after `/health` and before every other route, including `/readyz`: default 600 requests a minute per address, configurable via `API_RATE_LIMIT_MAX` / `API_RATE_LIMIT_WINDOW_MS`. It is generous on purpose (a venue's staff can share one address) and exists to stop floods, not to shape normal use. Same `NODE_ENV=test` skip and the same dependence on `TRUST_PROXY`.
- **`trust proxy` is a hop count, not a boolean (#78).** `TRUST_PROXY` (default `0`) feeds `app.set('trust proxy', …)`. Rate limiting keys on `req.ip`, so this value has to match the deployed topology exactly. Left at `0` behind a proxy, every request presents the proxy's address and a single attacker exhausts the shared budget for all users. Set to `true`, any client can forge `X-Forwarded-For` and present a fresh address per request, removing the limit altogether. A malformed value falls back to `0` rather than to `true`. **#72 must set this to the real hop count when it chooses a host.**
- **CSRF stance: same-origin enforcement, no token (#78, decided).** The session cookie is HttpOnly and `SameSite=Lax`, so browsers already refuse to attach it to a cross-site POST — that blocks the classic attack unaided. `enforceSameOrigin` is the second layer: any `POST`/`PUT`/`PATCH`/`DELETE` carrying an `Origin` outside `CORS_ORIGIN` is refused with `403`. Requests with **no** `Origin` pass, because browsers set it on every cross-origin request and on same-origin mutations; an absent header means a non-browser caller (Stripe's webhook, a health probe, `curl`), none of which can be induced to replay a user's cookie. Rejecting those would break the webhook without closing an attack path. A double-submit token was considered and rejected: it needs a fetch, client-side storage and a rotation story, for a threat the cookie policy already covers. Revisit if a same-site subdomain ever becomes untrusted.
- **OWASP notes.** Input validation via `middleware/validation.middleware.ts`; password strength enforced in `auth.service.ts`; `403` on role mismatch; `402` on expired plan (M1, built). Logging and error handling are built (#80, see §10); the one leftover is the ad-hoc `console.error` calls still in `server/src/controllers/`, which should move to the logger.

---

## 10. Observability & testing

### Testing

- **Server unit + integration:** Jest. Run `cd server && npm test`. Existing suites: `tests/unit/services/shift.service.test.ts`, `bid.service.test.ts`, `trades.service.test.ts`, `tests/unit/services/availability/*`, `tests/unit/utils/compliance.utils.test.ts`; integration `tests/integration/shift.routes.test.ts`, `bids.routes.test.ts`, `trades.routes.test.ts`, `availability.routes.test.ts`.
- **Client:** Vitest in jsdom (`npm --prefix client test`), Testing Library and jest-dom matchers; mocks reset before each test, as under CRA.
- **Python scheduler:** `python3 test_scheduler.py` — covers timezone offset, availability constraints, hour limits, rest periods, role hierarchy, overlapping shifts, month boundaries, complex scenarios.
- **e2e:** Cypress (`npm run test:e2e`). Planned: onboarding + policy ack flow (M3), consent → capture → dashboard flow with agent mocked (M4).
- **Billing tests:** `server/tests/unit/middleware/subscription.middleware.test.ts` and `server/tests/unit/services/billing.webhook.test.ts` cover the gate and webhook handler. Existing Jest/Cypress suites hit resource routes with an admin profile; the gate short-circuits to active when `STRIPE_SECRET_KEY` is unset, so dev/test pass without seeding a plan.

### Logging & error handling (#80, built)

- **`server/src/utils/logger.ts`** — `pino`, JSON one line per event, `service: minishift-backend` on every line. Level is `LOG_LEVEL`, else `info` in production and `debug` elsewhere. Disabled under `NODE_ENV=test`. Redacts and **removes** `authorization`, `cookie`, `x-agent-token`, `stripe-signature`, `set-cookie` and password fields — a log aggregator is a copy of production data, so those must never reach it.
- **Request ids** — `pino-http` mints a UUID per request, or reuses an inbound `x-request-id` so one trace survives a proxy hop. The id goes back on **every** response header and into the body of any error the central handler produces, so a customer can quote it. `/health` and `/readyz` are excluded from access logging; container probes would otherwise be most of the volume.
- **`server/src/middleware/error.middleware.ts`** — `errorHandler` is mounted last, after every route mount including the `/api/*` duplicates. It logs `{ err, requestId, method, url, status, companyId }` and answers `{ success: false, error, requestId, details? }`. **The stack is never in the response body, in any environment.** In production the message is withheld for anything that is not a deliberately raised `AppError`, because an unplanned throw is as likely to be a driver message naming a column as it is to be useful. Outside production the message passes through, where it is the whole point.
- **`AppError`** (`server/src/utils/errors.ts`) with `badRequest` / `unauthorised` / `forbidden` / `notFound` / `conflict` helpers. Status < 500 is exposed to the caller; 500 is not.
- **`asyncHandler`** — Express 4 does **not** route a rejected promise to error middleware: the request hangs and nothing is logged. Every async route handler must be wrapped. It is generic over the request type so controllers taking `AuthRequest` wrap without widening their signature.
- **`notFoundHandler`** — JSON 404 with a request id for an unrouted path, replacing Express's HTML default.
- **Existing response shapes are unchanged.** Three controllers emit `{ success, data }` / `{ success, error }` and the rest emit bare `{ error }`; the client's `unwrap` helpers depend on both. The central handler is a safety net for what previously reached Express's default handler, not a migration. `settings.controller.ts` + `settings.routes.ts` are converted as the worked example; the remaining controllers still use their own `try`/`catch` and their own `console.error`. Converting the other ~35 call sites is a separate mechanical pass.
- Health endpoints **exist**: `GET /health` (basic liveness) and `GET /readyz` (checks `pool.query('SELECT 1')` + `redis.ping()`), mounted in `app.ts` before auth. Remaining gap: no metrics — add before GA.

---

## 11. Decisions & trade-offs

- **CRA vs Vite for the product SPA.** First decided as "keep CRA, revisit post-M2". Revisited in October 2026 (MS-7): `react-scripts` 5 carried 64 high advisories in its build tooling and pinned TypeScript 4, so the client moved to Vite and Vitest. The `REACT_APP_` variable names, the `client/build/` output and port 3000 were kept so no deploy config had to change.
- **App-enforced tenancy vs per-user RLS.** The backend scopes every query by `company_id` from `req.user` (no Supabase, no service-role key, no RLS). Trade-off: simpler backend (no per-user JWT forwarding to Postgres, no policy authorship overhead) vs weaker defence-in-depth (a missing `company_id` filter leaks cross-tenant data). Mitigation: enforce scoping in the data-access layer + cross-tenant integration tests. Future: per-user RLS as defence-in-depth.
- **Per-route vs global subscription gate.** `requireActiveSubscription` is applied per-resource-route, not globally, so `/auth` and `/billing` stay reachable when a subscription lapses — expired users can still log in and pay. It short-circuits to active when `STRIPE_SECRET_KEY` is unset so dev/test pass. Trade-off: must remember to add the gate to every new resource router.
- **Tauri vs Electron for `minishift-agent`.** Tauri chosen (planned): smaller binary, Rust core, lower memory/CPU overhead on employee laptops, smaller attack surface. Trade-off: smaller ecosystem than Electron; native OS integrations require Rust/TypeScript bridge work.
- **Containers vs Vercel serverless for the Express API.** The app now ships as Docker images to GHCR and runs as long-running containers. `app.ts` still exports the Express app and skips `listen` under `VERCEL`, but that path is legacy; the containerised long-running form is the real deploy target. Trade-off: no cold starts and no function timeout, at the cost of running your own process (or a managed container host). `render.yaml` is kept as a backup declarative config.
- **Scheduler as a separate service vs in-process.** Keeps the OR-Tools CP-SAT solver (CPU-heavy, Python) out of the Node event loop and lets it scale independently. Trade-off: an extra deploy target + `SCHEDULER_URL` wiring.

---

## 12. Related docs

- [`docs/README.md`](./README.md) — index of the docs set; start here.
- [`docs/PRODUCT_OVERVIEW.md`](./PRODUCT_OVERVIEW.md) — vision, ICP, personas, pricing, the AU$500/mo math.
- [`docs/FEATURES.md`](./FEATURES.md) — canonical feature catalogue (status + tracking issues).
- [`docs/USER_FLOWS.md`](./USER_FLOWS.md) — end-to-end persona journeys + per-feature sequence diagrams.
- [`docs/GTM.md`](./GTM.md) — go-to-market plan: channels, funnel targets, retention, competitive.
- [`docs/PRICING.md`](./PRICING.md) — tier definitions, Stripe wiring, trial logic, tax, pricing experiments.
- [`README.md`](../README.md) — project front door: what Minishift is, quick start, run tests, repo layout.
- [`ROADMAP.md`](../ROADMAP.md) — milestones M1–M4, pricing model, sequencing rationale, IP/legal boundaries.
- [`docs/HR_MODULE.md`](./HR_MODULE.md) — HR module spec (M3): data model, API surface, services, frontend, acceptance criteria.
- [`docs/MONITOR_MODULE.md`](./MONITOR_MODULE.md) — Monitor module spec (M4): compliance-first design, data model, agent, backend, frontend.
- [`db/init.sql`](../db/init.sql) — core schema (tables, indexes). Plus [`db/migrations/`](../db/migrations/) for idempotent migrations (`002_subscriptions.sql`, …).
- [`.env.example`](../.env.example) — current env vars (no `SUPABASE_*`; includes `DATABASE_URL`/`REDIS_URL`/`JWT_SECRET` + Stripe + `APP_URL`).
- [`render.yaml`](../render.yaml) — backup deploy config (Render).
- `~/.claude/plans/ethereal-doodling-valley.md` — the M1 ship plan (Stripe setup, billing stack, deploy, distribution).
