# Minishift — Architecture

> Comprehensive technical reference for engineers working on the Minishift workforce-management platform (FishyDanny/Minishift).
> Source of truth: the code in this repo. Where this doc describes something that does not yet exist, it is labelled **(planned)** with the milestone that delivers it (see [`ROADMAP.md`](../ROADMAP.md)).

Minishift is a B2B SaaS for AU small businesses with shift workers. It starts as a roster/shift-management product (auto-scheduling, trading, bidding, compliance, RBAC, multi-tenancy) and grows into a full workforce platform via two clean-room modules: **HR** (onboarding/offboarding + policy management) and **Monitor** (consent-based activity monitoring for remote staff). The product is multi-tenant by `company_id`, backed by Supabase (Postgres + Auth + Storage), with an Express API, a React 19 SPA, a Python OR-Tools scheduler, a Vite marketing site, and a planned Tauri desktop agent.

```mermaid
graph TB
    subgraph Browser
        C[Client SPA<br/>React 19 + MUI v7 + CRA/craco]
    end
    subgraph Vercel
        L[minishift-site<br/>Vite marketing site]
        V[Client static build<br/>+ Vercel serverless /api<br/>from server/src/app.ts]
    end
    subgraph Railway
        P[Python Auto-Scheduler<br/>FastAPI + OR-Tools CP-SAT<br/>port 3081]
    end
    subgraph Supabase
        DB[(Postgres<br/>RLS, migrations 001–004)]
        AUTH[Supabase Auth<br/>JWT, admin.createUser]
        ST[Supabase Storage<br/>docs + screenshots]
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
    V -->|service-role key| DB
    V -->|admin / getUser| AUTH
    V -->|Storage SDK| ST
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
- **Tech:** React 19.2, TypeScript 4.9, MUI v7 (`@mui/material` 7.3.4 + `@mui/icons-material`), `@emotion/react`, React Router 6.30, Axios 1.12, `date-fns` 4.1, CRA + `@craco/craco` 7.1 (scripts: `craco start`/`craco build`/`craco test`), `@minishift/shared` (file dep on `../shared`).
- **Auth on the client:** session token persisted by `AuthContext` and sent via axios headers; backend also accepts the `sb-access-token` HttpOnly cookie. `402` will be intercepted to redirect to `/billing` (M1).
- **Status:** Rostering built. Billing page + trial banner (M1), HR pages (M3), Monitor pages (M4) pending.

### 1.2 Server (Express API)

- **Responsibility:** REST API; business logic; Supabase data access via the service-role key; multi-tenant scoping; RBAC; compliance enforcement; Stripe billing (M1); HR + monitor services (M3/M4); proxy to the Python scheduler.
- **Key paths:** `server/src/app.ts` (Express entry; see §6), `server/src/routes/*` (auth, shifts, rosters, user, users, scheduler, availabilities, templates, bids; planned billing, hr, monitor), `server/src/controllers/*`, `server/src/services/*` (auth, shift, roster, bid, availability, compliance, notification, reporting, template, timecard, user; planned stripe, hr*, monitor*), `server/src/data-access/*` (repositories), `server/src/middleware/` (`auth.middleware.ts`, `rbac.middleware.ts`, `error.middleware.ts`, `validation.middleware.ts`; planned `subscription.middleware.ts`), `server/src/utils/database.ts` (Supabase client), `server/src/utils/logger.ts`, `server/src/types/auth-request.ts`.
- **Tech:** Node.js + Express 5 (TypeScript), `@supabase/supabase-js`, `cookie-parser`, `cors`, `dotenv`. Tests via Jest (unit + integration); Cypress for e2e.
- **Serverless-ready:** `app.ts` exports the Express app and skips `app.listen` when `process.env.VERCEL` is set, so the same code runs as a long-running process (Render/Railway) or a Vercel serverless function.
- **Status:** Rostering built. Billing stack + `requireActiveSubscription` (M1), HR routes (M3), monitor routes (M4) pending.

### 1.3 Shared (TS types)

- **Responsibility:** Single source of typed contracts imported by both `client` and `server` (avoids drift). Consumed by the client via the `@minishift/shared` file dependency.
- **Key paths:** `shared/types/` — `index.ts`, `user.types.ts` (defines `Role` enum: `employee | team_leader | manager | admin`, `EmploymentType`, `Employee` interface), `shift.types.ts`, `roster.types.ts`, `availability.types.ts`, `bid.types.ts`, `template.types.ts`. Planned: `billing.types.ts` (M1), HR/monitor types (M3/M4).
- **Tech:** TypeScript only, no runtime.
- **Status:** Rostering types present. Billing/HR/Monitor types pending.
- **Rule:** Per the global TS rule, no `any` type declarations here — only interfaces and enums.

### 1.4 Python auto-scheduler

- **Responsibility:** Constraint-based shift assignment using Google OR-Tools CP-SAT. Enforces 12h daily cap, 152h monthly cap, 10h rest between consecutive-day shifts, role eligibility, availability matching, no overlapping assignments, month-boundary constraints.
- **Key paths:** `server/microservices/python-autoscheduler/main.py` (FastAPI app, port 3081), `scheduler.py` (OR-Tools solver logic), `scheduler_api.py` (router, mounted under `/api/scheduler`), `constraints.py`, `test_scheduler.py`, `requirements.txt`, `Dockerfile`.
- **Tech:** Python 3.11, FastAPI 0.104, uvicorn 0.24, `ortools` 9.14, `pydantic` 2.12, `python-dotenv`.
- **Transport:** The Express server proxies requests to it via `SCHEDULER_URL` (set in Render/Railway env); the client never calls it directly. The scheduler's router prefix is `/api/scheduler`, so its `generate-schedule` endpoint is reached at `${SCHEDULER_URL}/api/scheduler/generate-schedule`.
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

All core tables are `company_id`-scoped and have RLS enabled with a `Service role full access` policy (the backend uses the Supabase **service-role key**, which bypasses RLS; tenant isolation is enforced in app code, see §5). Source: `supabase/migrations/001_initial_schema.sql`.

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
        uuid id PK "FK auth.users"
        text first_name
        text last_name
        text email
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

A trigger `on_auth_user_created` auto-inserts a bare `profiles` row when Supabase Auth creates a user; `auth.service.ts` then updates that row with name/role/company during register.

### Migrations 002–004 (planned)

These extend the core schema. They are not yet in the repo; see [`ROADMAP.md`](../ROADMAP.md) and the module specs.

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

- **002 subscriptions** (M1, `002_subscriptions.sql`): adds `stripe_customer_id`, `plan`, `trial_ends_at`, `subscription_status` to `companies`; new `subscription_events` table (Stripe webhook idempotency log, `event_id` unique).
- **003 HR** (M3, `003_hr.sql`): `policies`, `policy_acknowledgements`, `employee_documents`, `onboarding_tasks`, `offboarding_tasks`, `screenings`, plus `profile_extensions` (emergency contact, certifications JSONB, employment history JSONB, start/end dates).
- **004 monitor** (M4, `004_monitor.sql`): `monitor_consents`, `blocklists`, `activity_events`, `flagged_sites`, `screenshots`, `productivity_scores`, `monitor_retention_settings`.

---

## 3. Auth & sessions

Supabase Auth owns identity (email/password). The server uses the **service-role key** (`supabase.auth.admin.createUser`, `supabase.auth.signInWithPassword`, `supabase.auth.getUser`) — it does **not** use the browser anon key or Supabase's realtime auth state.

### Register flow

`POST /auth/register` → `AuthService.register` (`server/src/services/auth.service.ts`):

1. Validate password (≥8 chars, uppercase + lowercase + digit).
2. Branch on input:
   - **`companyName` provided** → insert a `companies` row → `role = 'admin'`. (M1 will also set `plan = 'trial'`, `trial_ends_at = now() + 14 days` here.)
   - **`inviteCode` provided** → look up `codes` row, validate `is_valid` + `expires_at` + `role` → `companyId = codeRow.company_id`, `role = codeRow.role`.
   - Neither → `Error('Must provide companyName or inviteCode')`.
3. `supabase.auth.admin.createUser({ email, password, email_confirm: true })`.
4. Update the auto-created `profiles` row (`on_auth_user_created` trigger) with `first_name`, `last_name`, `role`, `company_id`.
5. If invite code, mark `codes.is_valid = false`, set `used_by` + `used_at`.

### Login flow

`POST /auth/login` → `AuthService.login` → `supabase.auth.signInWithPassword` → returns `{ user, session }`. The client stores the session (cookie + `AuthContext`) and sends the access token on subsequent requests.

### Request auth (`requireAuth` — `server/src/middleware/auth.middleware.ts`)

- Token resolution order: **HttpOnly cookie `sb-access-token`** first, then **`Authorization: Bearer <token>`** fallback.
- `supabase.auth.getUser(token)` validates the JWT and returns the auth user.
- Then fetches the full `profiles` row and attaches it to `req.user` (typed `Employee`).
- 401 on missing/invalid token or missing profile.

```mermaid
sequenceDiagram
    participant FE as Client
    participant API as Express /auth
    participant Svc as AuthService
    participant SB as Supabase Auth
    participant DB as Supabase Postgres

    Note over FE,API: Register
    FE->>API: POST /auth/register {email,password,firstName,lastName,companyName}
    API->>Svc: register(...)
    alt companyName
        Svc->>DB: insert companies {name}
        Svc->>Svc: role='admin'
    else inviteCode
        Svc->>DB: select codes where code=?
        Svc->>Svc: role=codeRow.role
    end
    Svc->>SB: auth.admin.createUser(email,password,email_confirm:true)
    SB-->>Svc: user.id
    Svc->>DB: update profiles set name,role,company_id where id=user.id
    alt inviteCode
        Svc->>DB: update codes set is_valid=false, used_by, used_at
    end
    Svc-->>API: {userId, companyId, role}
    API-->>FE: 200 + session

    Note over FE,API: Login
    FE->>API: POST /auth/login {email,password}
    API->>Svc: login(...)
    Svc->>SB: auth.signInWithPassword(email,password)
    SB-->>Svc: {user, session}
    Svc-->>API: {user, session}
    API-->>FE: 200 + session (HttpOnly cookie sb-access-token)

    Note over FE,API: Authenticated request
    FE->>API: GET /shifts/my-shifts (cookie or Bearer)
    API->>API: requireAuth: supabase.auth.getUser(token)
    API->>DB: select profiles where id=auth.user.id
    API->>API: req.user = profile
    API->>API: route handler (company_id-scoped query)
    API-->>FE: 200 + data
```

---

## 4. Multi-tenancy & RBAC

### Tenant isolation

- Every resource row carries a `company_id` column (`shifts`, `rosters`, `availabilities`, `trades`, `shift_bids`, `templates`, `codes`; planned HR + monitor tables likewise).
- Every service query filters by `company_id` derived from `req.user.company_id` (set by `requireAuth`). A user in company A can never read or write company B's rows through the API.
- **RLS is enabled** on all core tables, but the policies are `Service role full access` (`USING (true) WITH CHECK (true)`). The backend uses the **service-role key**, which bypasses RLS entirely. So isolation is **enforced in application code, not by Postgres row-level policies per user**.
- **Limits of this guarantee:** if a service handler forgets to scope by `company_id`, the service-role client will return cross-tenant data — RLS will not save you. Mitigations: keep scoping in the data-access layer (`server/src/data-access/*.repository.ts`), enforce `company_id` in every repository method, and add integration tests that assert cross-tenant 403/empty results. Per-user RLS is a future hardening item (see §12).

### RBAC

- Roles: `employee`, `team_leader`, `manager`, `admin` (`shared/types/user.types.ts` `Role` enum; matches the `profiles.role` CHECK constraint).
- `requireRole(...allowed: Role[])` (`server/src/middleware/rbac.middleware.ts`) — returns 403 `Forbidden` if `req.user.role` is not in `allowed`; otherwise `next()`. Used per-route, e.g. `router.post('/create', requireAuth, requireRole(Role.Manager, Role.Admin), handler)`.
- Role semantics (from README): employee = personal shifts + availability; team_leader = team schedules; manager = department schedules, rosters, assignments, auto-scheduler; admin = full system access + invite code generation + user management.
- `shifts.role_tag` (same enum) constrains which employees can be assigned to a shift (role-or-below).
- Invite codes carry the role the joiner will receive (`codes.role`); only admins generate codes (`AuthService.generateInviteCode` enforces `profile.role === 'admin'`).

---

## 5. Request pipeline

`server/src/app.ts` constructs the Express app and mounts middleware + routes in this order:

1. `cors({ origin: process.env.CORS_ORIGIN || 'http://localhost:3000', credentials: true })`
2. `express.json()`
3. `cookieParser()`
4. `GET /` health route
5. Route mounts (each router applies its own `requireAuth` / `requireRole` per-route):
   - `/auth`, `/shifts`, `/rosters`, `/user`, `/scheduler`, `/availabilities`, `/templates`, `/bids`
6. **Dual mount:** every router above is also mounted under `/api/*` (`/api/auth`, `/api/shifts`, …). This lets the same Express app serve both a long-running process (paths used by the CRA dev client) and Vercel serverless functions (`/api/*` rewrites).
7. `if (!process.env.VERCEL) app.listen(port)` — only bind a port when not on Vercel. `port` defaults to `3080`.
8. `export default app` — imported by the Vercel serverless handler.

### Where subscription / plan gates slot in (M1, M3)

- `requireActiveSubscription` (M1) and `requirePlan('pro')` (M3) are **per-route**, applied **after** `requireAuth` (and after `requireRole` where relevant), **never globally** — so `/auth/*` and `/billing/*` stay reachable for expired/canceled users (they must be able to log in and pay).
- Example (M1): `router.get('/my-shifts', requireAuth, requireActiveSubscription, handler)`.
- Example (M3): `router.post('/policies', requireAuth, requireActiveSubscription, requirePlan('pro'), requireRole(Role.Admin), handler)`.
- The webhook route (`POST /billing/webhook`) takes the **raw body** and no auth — it must be registered **before** `express.json()` (or use `express.raw({ type: 'application/json' })` on that path) so Stripe signature verification works.

```mermaid
flowchart LR
    R([Request]) --> CORS[cors<br/>origin=CORS_ORIGIN]
    CORS --> JSON[express.json]
    JSON --> CP[cookieParser]
    CP --> RW["raw body webhook<br/>(M1, before json on /billing/webhook)"]
    CP --> ROUTES[/Route mounts/]
    ROUTES --> DUAL[Dual mount<br/>/x and /api/x]
    DUAL --> END{VERCEL?}
    END -->|no| LISTEN[app.listen 3080]
    END -->|yes| EXPORT[export app<br/>serverless handler]

    subgraph Per-route middleware chain
        AUTH[requireAuth<br/>→ req.user] --> SUB[requireActiveSubscription<br/>(M1, resource routes only)]
        SUB --> PLAN[requirePlan 'pro'<br/>(M3, HR routes only)]
        PLAN --> ROLE[requireRole<br/>manager/admin]
        ROLE --> HANDLER[route handler]
    end
```

---

## 6. Billing architecture (M1 — planned)

Stripe subscriptions per company. 14-day trial, no card up front; $29 Small / $69 Pro (AUD/mo). Source: `ROADMAP.md` M1 and the plan in `~/.claude/plans/ethereal-doodling-valley.md`.

### Components

- `server/src/services/stripe.service.ts` — `createCheckoutSession(companyId, priceId)`, `createPortalSession(companyId)`, `handleWebhook(event)`, `getCompanySubscription(companyId)`.
- `server/src/controllers/billing.controller.ts` + `server/src/routes/billing.routes.ts` — `POST /billing/checkout` (requireAuth + admin), `POST /billing/portal` (requireAuth + admin), `POST /billing/webhook` (raw body, **no auth**, Stripe signature verified).
- `server/src/middleware/subscription.middleware.ts` — `requireActiveSubscription`: reads the company row via `req.user.company_id`; passes if `plan='trial' AND trial_ends_at > now()` OR `plan IN ('small','pro') AND subscription_status='active'`; else `402` with `{ redirect: '/billing' }`.
- `shared/types/billing.types.ts` — `Plan`, `SubscriptionStatus`, `CheckoutRequest`, etc. (no `any`).
- Trial creation: in `auth.service.ts` register, the `if (companyName)` branch sets `plan='trial'` and `trial_ends_at = now() + interval '14 days'`. Invite-code joiners inherit the company's plan — no change needed.
- Client: `client/src/api/billing.api.ts`, `client/src/pages/Billing.tsx`, `client/src/components/TrialBanner.tsx`, axios `402` interceptor → redirect to `/billing`.

### Env vars (`.env.example`)

`STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_SMALL_PRICE_ID`, `STRIPE_PRO_PRICE_ID`, `APP_URL` (checkout `success_url` / `cancel_url`). Existing: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `PORT`, `NODE_ENV`, `CORS_ORIGIN`, `SCHEDULER_URL`, `REACT_APP_BACKEND_URL`.

```mermaid
sequenceDiagram
    participant FE as Client /billing
    participant API as Express /billing
    participant ST as Stripe
    participant DB as Supabase companies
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

`monitor-ingest.service.ts`: agent-token-auth'd, rate-limited, consent-gated ingestion of `activity_events`, `screenshots` (Supabase Storage private bucket, `retention_until` set), and `flagged_sites` (matched against `blocklists` either client-side pre-upload or server-side).

### Retention

`retention.service.ts` runs a scheduled purge of `activity_events` older than the company's retention window and `screenshots` past `retention_until`; also handles employee data-export + deletion (right of access).

```mermaid
sequenceDiagram
    participant A as minishift-agent (Tauri)
    participant API as Express /api/monitor
    participant SH as ShiftService
    participant DB as Supabase
    participant ST as Supabase Storage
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

- **Vercel** hosts two projects:
  1. **App project** — the CRA client static build (`client/build`) plus serverless functions from `server/` via `vercel.json` rewrites (`/api/:path*` → the Express handler in `app.ts`, which already exports default and skips `listen` under `VERCEL`). Env: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_SMALL_PRICE_ID`, `STRIPE_PRO_PRICE_ID`, `CORS_ORIGIN`, `APP_URL`, `SCHEDULER_URL`, `VERCEL=1`.
  2. **Landing project** — the Vite marketing site (`minishift-site`). Env: `VITE_APP_URL`.
- **Railway** hosts the Python scheduler (`server/microservices/python-autoscheduler`, existing Dockerfile). Env: `PORT=3081`, `PYTHONUNBUFFERED=1`. The app backend reaches it via `SCHEDULER_URL`.
- **Supabase** hosts Postgres (run migrations 001–004 in order), Auth (email provider, site URL + redirect = app domain), and Storage (private buckets for HR documents and monitor screenshots).
- **Stripe** hosts billing; the webhook endpoint is the app's `/api/billing/webhook` URL registered in the Stripe dashboard with `STRIPE_WEBHOOK_SECRET`.
- **`minishift-agent`** runs on distributed employee desktops (Tauri, M4).
- **`render.yaml`** is kept as a backup deploy config (Render static site + Docker web services). Its free tier sleeps, which is unsuitable for B2B; Vercel + Railway is the primary path.

```mermaid
flowchart TB
    subgraph GV[User browser]
        U([User])
    end
    subgraph VX[Vercel]
        VAPP[App project<br/>CRA static + serverless /api<br/>vercel.json rewrites]
        VSITE[Landing project<br/>Vite marketing site]
    end
    subgraph RW[Railway]
        PY[Python scheduler<br/>FastAPI :3081]
    end
    subgraph SB[Supabase]
        DB[(Postgres 001–004)]
        AUTH[Auth]
        ST[Storage]
    end
    subgraph SP[Stripe]
        STB[Billing + webhooks]
    end
    subgraph DT[Desktop]
        AGENT[minishift-agent<br/>Tauri]
    end

    U --> VSITE
    U --> VAPP
    VAPP -->|service-role| DB
    VAPP -->|admin/getUser| AUTH
    VAPP -->|Storage SDK| ST
    VAPP -->|SCHEDULER_URL /api/scheduler/*| PY
    VAPP -->|Checkout/Portal/Webhook| STB
    STB -->|signed webhook /api/billing/webhook| VAPP
    AGENT -->|agent token /api/monitor/*| VAPP
    VAPP -->|Storage| ST
```

---

## 9. Security & compliance

- **Service-role key server-side only.** `server/src/utils/database.ts` constructs the Supabase client with `SUPABASE_SERVICE_ROLE_KEY` (falls back to `SUPABASE_SERVICE_KEY`), `autoRefreshToken: false`, `persistSession: false`. The key is never shipped to the client; the client uses the Supabase anon key only for Auth session state.
- **HttpOnly cookies.** Login sets `sb-access-token` as an HttpOnly cookie; `requireAuth` prefers the cookie and falls back to `Authorization: Bearer`. This limits token theft via XSS.
- **CORS origin pin.** `cors({ origin: CORS_ORIGIN || 'http://localhost:3000', credentials: true })` — production must set `CORS_ORIGIN` to the app origin.
- **Stripe webhook signature.** `POST /billing/webhook` verifies the Stripe signature against `STRIPE_WEBHOOK_SECRET` on the **raw body** (registered before `express.json()`). `subscription_events.event_id` unique provides idempotent replay.
- **RLS.** Enabled on all tables with `Service role full access` policies; tenant isolation is server-enforced (see §4). Future hardening: per-user RLS policies.
- **Agent-token hashing (M4).** Monitor agent tokens are hashed at rest; rotation tied to consent revocation; ingest endpoints reject unauthenticated/non-consented agents (401/403) and are rate-limited.
- **Monitor consent + retention (M4).** No capture before a `monitor_consents` row exists; capture bounded to scheduled shifts; retention purge cron; employee data-export + deletion. **Lawyer review required** — Australian Privacy Act 1988 (APPs 3, 5, 11, 13), state Surveillance Devices Acts (NSW, Vic, etc.), and Fair Work considerations. Flagged in `docs/MONITOR_MODULE.md` as blocking.
- **Data residency.** Supabase project region should be selected for AU data residency (Sydney region) to keep personal/employee data in Australia.
- **OWASP notes.** Input validation via `middleware/validation.middleware.ts`; password strength enforced in `auth.service.ts`; `email_confirm: true` on admin-created users; `403` on role mismatch; `402` on expired plan (M1). Gaps: no centralized rate limiting on auth endpoints, no CSRF token (cookie auth + SameSite should be configured), `logger.ts` and `error.middleware.ts` are stubs (see §10), no helmet/security headers middleware — add before GA.

---

## 10. Observability & testing

### Testing

- **Server unit + integration:** Jest. Run `cd server && npm test`. Existing suites: `tests/unit/services/shift.service.test.ts`, `bid.service.test.ts`, `trades.service.test.ts`, `tests/unit/services/availability/*`, `tests/unit/utils/compliance.utils.test.ts`; integration `tests/integration/shift.routes.test.ts`, `bids.routes.test.ts`, `trades.routes.test.ts`, `availability.routes.test.ts`.
- **Client:** CRA test runner (`craco test`, Testing Library + Jest).
- **Python scheduler:** `python3 test_scheduler.py` — covers timezone offset, availability constraints, hour limits, rest periods, role hierarchy, overlapping shifts, month boundaries, complex scenarios.
- **e2e:** Cypress (`npm run test:e2e`). Planned: onboarding + policy ack flow (M3), consent → capture → dashboard flow with agent mocked (M4).
- **Billing test seeding:** existing Jest/Cypress suites hit resource routes with an admin profile; once `requireActiveSubscription` is added, test factories (`server/tests/helpers/factories.ts` / `mockDatabase.ts`) must seed an active plan/trial so they don't `402`.

### Observability gaps to fill

- `server/src/utils/logger.ts` — **stub** (file exists, effectively empty). Need a real structured logger (pino or winston) with request IDs.
- `server/src/middleware/error.middleware.ts` — **stub**. Need a central error handler that normalizes the `{ success, error, details }` envelope, logs with the request ID, and avoids leaking internals in production.
- No request tracing, no metrics, no uptime/healthcheck beyond `GET /` returning `Hello world!`. Add `/health` with DB + scheduler reachability checks before GA.

---

## 11. Decisions & trade-offs

- **CRA vs Vite for the product SPA.** CRA is deprecated/dated but already wired with `craco`, MUI v7, React 19, and the full test setup — migrating to Vite is churn with no near-term revenue impact. Decision: keep CRA for the product; use Vite for the new marketing site (`minishift-site`) where there's no migration cost. Revisit a Vite migration post-M2.
- **Supabase service-role vs per-user RLS.** The backend uses the service-role key with `Service role full access` policies, so isolation lives in app code. Trade-off: simpler backend (no per-user JWT forwarding to Postgres, no policy Author:ship overhead) vs weaker defence-in-depth (a missing `company_id` filter leaks cross-tenant data). Mitigation: enforce scoping in the data-access layer + cross-tenant integration tests. Future: per-user RLS as defence-in-depth.
- **Per-route vs global subscription gate.** `requireActiveSubscription` is applied per-resource-route, not globally, so `/auth` and `/billing` stay reachable when a subscription lapses — expired users can still log in and pay. Trade-off: must remember to add the gate to every new resource router.
- **Tauri vs Electron for `minishift-agent`.** Tauri chosen (planned): smaller binary, Rust core, lower memory/CPU overhead on employee laptops, smaller attack surface. Trade-off: smaller ecosystem than Electron; native OS integrations require Rust/TypeScript bridge work.
- **Vercel serverless for the Express API vs a long-running process.** `app.ts` is already structured to export the app and skip `listen` under `VERCEL`, so the same code deploys as serverless functions via `vercel.json` rewrites. Trade-off: cold starts on `/api/*` and a 10s/60s function timeout (Vercel plan-dependent) — the scheduler proxy call must stay under the limit. The long-running form is retained via `render.yaml` as a backup.
- **Scheduler as a separate service vs in-process.** Keeps the OR-Tools CP-SAT solver (CPU-heavy, Python) out of the Node event loop and lets it scale independently. Trade-off: an extra deploy target + `SCHEDULER_URL` wiring.

---

## 12. Related docs

- [`README.md`](../README.md) — product overview, features, project structure, API reference, test catalog.
- [`ROADMAP.md`](../ROADMAP.md) — milestones M1–M4, pricing model, sequencing rationale, IP/legal boundaries.
- [`docs/HR_MODULE.md`](./HR_MODULE.md) — HR module spec (M3): data model, services, frontend, integration points, acceptance criteria.
- [`docs/MONITOR_MODULE.md`](./MONITOR_MODULE.md) — Monitor module spec (M4): compliance-first design, data model, agent, backend, frontend.
- [`supabase/migrations/001_initial_schema.sql`](../supabase/migrations/001_initial_schema.sql) — core schema (tables, indexes, RLS, `handle_new_user` trigger).
- [`.env.example`](../.env.example) — current env vars (Stripe + `APP_URL` to be added in M1).
- [`render.yaml`](../render.yaml) — backup deploy config (Render).
- `~/.claude/plans/ethereal-doodling-valley.md` — the M1 ship plan (Stripe setup, billing stack, deploy, distribution).