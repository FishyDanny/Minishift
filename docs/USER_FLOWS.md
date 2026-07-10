# Minishift — User Flows

> End-to-end user journeys per persona, plus per-feature flow diagrams for the core
> capabilities of the Minishift workforce platform (rostering, HR, monitoring, billing).
>
> Audience: product, engineering, and QA — to anchor design, testing, and onboarding
> work against a shared, accurate picture of how each user type moves through the
> product.

## How to read this doc

- **Persona journeys** (Section 2) describe the _happy path_ for each user type as a
  numbered step list plus a `flowchart TD` diagram. They cover the end-to-end journey
  from first contact to a meaningful outcome.
- **Per-feature flows** (Section 3) zoom into a single capability with a
  `sequenceDiagram` (or `flowchart` where a sequence is overkill) and a short step
  list. These are the contracts engineering and QA test against.
- **Error & edge paths** (Section 4) call out the failure branches that matter for
  correctness, compliance, or revenue.
- **Cross-cutting notes** (Section 5) cover RBAC gates, plan gates, and notification
  touchpoints that apply across journeys.

### Status legend

| Tag      | Meaning                                                                             |
| -------- | ----------------------------------------------------------------------------------- |
| ✅ Built | Ships in the current codebase (`main`).                                             |
| ✅ M1    | Built in Milestone 1 — billing, trial, paywall (marketing site still planned).      |
| 📋 M3    | Planned for Milestone 3 — HR module (policies, onboarding/offboarding, violations). |
| 📋 M4    | Planned for Milestone 4 — Monitor module (consent-based activity monitoring).       |

Milestone definitions live in [`ROADMAP.md`](../ROADMAP.md). Module specs live in
[`HR_MODULE.md`](./HR_MODULE.md) and [`MONITOR_MODULE.md`](./MONITOR_MODULE.md).

---

## 1. Persona end-to-end journeys

Personas, used verbatim throughout:

- **Owner/Admin** — the company owner who signs up and configures the org.
- **Manager** — runs rosters, approves trades/bids, views HR + monitoring dashboards.
- **Team Leader** — shift lead; approves trades within their team.
- **Employee (on-site shift worker)** — receives invite, onboards, works shifts.
- **Remote Employee** — Employee + installs the minishift-agent for shift-aware monitoring.
- **Prospect/Visitor** — visits the marketing site, starts a trial.
- **Billing Admin** — handles Stripe subscription (usually same person as Owner/Admin).

### 1.1 Prospect/Visitor → Owner/Admin

1. Land on the marketing site (separate Vite app, 🚧 M1).
2. Read the pricing section ($29 Small / $69 Pro, 14-day trial, no card).
3. Click **Start 14-day trial** → redirected to the app signup page.
4. Fill signup: email, password (uppercase + lowercase + number, ≥8 chars), first/last
   name, **company name**.
5. Backend `AuthService.register` takes the `companyName` branch: inserts a `companies`
   row, assigns the user `role = admin`, and (✅ M1) sets `plan = 'trial'`,
   `trial_ends_at = now() + 14 days`, `subscription_status = 'trialing'`.
6. The `profiles` row is created directly (bcrypt-hashed password); a self-signed JWT is
   issued and a Redis session recorded; the user is logged in.
7. The prospect is now an **Owner/Admin** and lands in the product shell.

```mermaid
flowchart TD
    A[Prospect lands on marketing site] --> B[Reads pricing]
    B --> C[Clicks Start 14-day trial]
    C --> D[App signup page<br/>email + password + name + company]
    D --> E{AuthService.register}
    E -->|companyName branch| F[Insert companies row<br/>plan=trial, trial_ends_at=+14d]
    F --> G[Insert profiles row<br/>bcrypt hash + email + role=admin]
    G --> H[Issue JWT + create Redis session<br/>set sb-access-token cookie]
    H --> I[Logged in as Owner/Admin]
```

### 1.2 Owner/Admin — sign up, configure org, invite staff, upgrade

1. Complete signup (see §1.1) — now `role = admin` on the new `companies` row.
2. Configure the org: company name (set at signup), staff list (`/users/get-employees`),
   role assignments via `/users/:id/change-role` (admin-only).
3. Generate invite codes via `/auth/generate-code` — admin-only, returns an 8-char
   hex code, **valid for 24 hours**, scoped to a chosen role
   (`employee` / `team_leader` / `manager` / `admin`). Codes land in the `codes` table.
4. Distribute codes out-of-band (email/Slack/SMS) to staff.
5. (Optional) Upgrade to Pro — open `/billing` (✅ M1), click **Upgrade**, complete
   Stripe Checkout → webhook flips `companies.plan` from `trial` to `small` or `pro`.
6. Manage the subscription anytime via **Manage subscription** → Stripe customer
   portal (cancel, change plan, update card).

```mermaid
flowchart TD
    A[Owner/Admin logged in] --> B[Configure org<br/>assign roles]
    B --> C[Generate invite codes<br/>/auth/generate-code]
    C --> D[Codes expire in 24h<br/>role-scoped]
    D --> E[Distribute codes to staff]
    E --> F{Optional: upgrade?}
    F -->|Yes| G[Open /billing<br/>M1]
    G --> H[Stripe Checkout]
    H --> I[Webhook flips plan]
    F -->|No| J[Stay on trial<br/>14 days]
    I --> K[Manage via Stripe portal]
    J --> K
```

### 1.3 Manager — roster, approve, HR + monitoring dashboards

1. Log in (self-hosted auth: bcrypt verify → self-signed JWT → Redis session → HttpOnly `sb-access-token` cookie, validated by `requireAuth`).
2. Create a roster (`/rosters/my-roster`) or run the **auto-scheduler**
   (`/scheduler/generate-schedule` → Python OR-Tools CP-SAT microservice on port 3081).
3. Auto-scheduler enforces: 12h daily cap, 152h monthly cap, 10h rest between
   consecutive-day shifts, availability matching, role-eligible assignment, no
   overlapping shifts.
4. Review the generated assignments, manually adjust via `/shifts/assignShift` /
   `/shifts/bulk-assign`, then **publish** the roster.
5. Approve incoming **trade offers** (`/shifts/manager-action`) and assign **bid
   winners** (`/bids/shift/:shiftId/bidders`).
6. View the **HR dashboard** (📋 M3): onboarding/offboarding pipelines, policy
   management, employee profiles, violation feed.
7. View the **monitoring dashboard** (📋 M4): activity timeline, flagged sites,
   screenshots, productivity — for consented remote staff during shifts.
8. Handle **violations** (📋 M3): shift-compliance breaches and monitor flags surface
   in a unified violation feed; manager reviews and resolves.

```mermaid
flowchart TD
    A[Manager logs in] --> B[Create roster OR run auto-scheduler]
    B --> C[OR-Tools CP-SAT<br/>compliance constraints]
    C --> D[Review + manually adjust]
    D --> E[Publish roster]
    E --> F[Approve trade offers<br/>/shifts/manager-action]
    F --> G[Assign bid winners]
    G --> H{HR dashboard<br/>M3}
    H --> I[Onboarding/offboarding pipelines]
    I --> J[Policy management]
    J --> K[Violation feed]
    K --> L{Monitoring dashboard<br/>M4}
    L --> M[Activity + flagged sites + screenshots]
    M --> N[Resolve violations]
```

### 1.4 Team Leader — view team schedule, approve team trades

1. Log in.
2. View the team schedule (calendar 1/3/7/30-day views; TL sees team shifts, not
   just own).
3. Receive trade requests involving team members.
4. Approve or reject trade offers for shifts within their team
   (`/shifts/manager-action` is gated to `manager, admin`; TL approval is a
   team-scoped workflow on top of the same trade lifecycle).
5. Escalate edge cases (compliance breach, cross-team trade) to a Manager.

> **RBAC note:** the four roles defined in `shared/types/user.types.ts` are
> `employee`, `team_leader`, `manager`, `admin`. Shift-assignment and trade-approval
> endpoints currently gate on `manager`/`admin` via `requireRole`. The Team Leader
> journey assumes a team-scoped approval surface layered on the same trade state
> machine — flagged as a future enhancement, not yet wired in `rbac.middleware.ts`.

```mermaid
flowchart TD
    A[Team Leader logs in] --> B[View team schedule<br/>calendar views]
    B --> C[Receive trade requests<br/>team-scoped]
    C --> D{Approve?}
    D -->|Yes| E[Trade enters manager review]
    D -->|No| F[Reject with reason]
    E --> G{Compliance validates?}
    G -->|Yes| H[Swap executed]
    G -->|No| I[Escalate to Manager]
    F --> J[Notify employee]
    I --> J
```

### 1.5 Employee (on-site) — onboard, work, trade, bid, acknowledge policies

1. Receive an **invite code** from an admin (24h validity, role-scoped).
2. Register via `/auth/register` with the `inviteCode` branch — `AuthService.register`
   looks up the `codes` row, validates `is_valid` + `expires_at`, assigns the role
   encoded on the code, then invalidates the code (`is_valid = false`, `used_by`,
   `used_at`).
3. Complete **onboarding** (📋 M3): task checklist (policy ack, doc upload, profile
   complete). Cannot work a shift until required tasks + policy acks are complete
   (configurable per company).
4. Set **availability** (`/availabilities/`) — single, or repeating
   daily/weekly/fortnightly/monthly/weekday/weekend.
5. View **assigned shifts** (`/shifts/my-shifts`) on the calendar.
6. **Bid for open shifts** on the bidboard (`/bids/available`, `/bids/`, `/bids/bulk`).
   Compliance + role eligibility enforced server-side.
7. **Propose trades** (`/shifts/post-shift`, `/shifts/offer-trade`) and **accept
   incoming trade offers** (`/shifts/owner-respond-offer`). Manager approval +
   compliance validation gate the actual swap.
8. **Acknowledge new policy versions** (📋 M3): when a manager publishes a new
   `policies` version, employees see an "acknowledge" prompt on next login; the
   `policy_acknowledgements` row is recorded.

```mermaid
flowchart TD
    A[Receive invite code] --> B[Register via /auth/register<br/>inviteCode branch]
    B --> C{Code valid?}
    C -->|Yes| D[Assign role from code<br/>Invalidate code]
    C -->|No| CZ[Error: invalid/expired code]
    D --> E[Onboarding checklist<br/>M3]
    E --> F[Policy ack + doc upload + profile]
    F --> G[Set availability]
    G --> H[View assigned shifts]
    H --> I[Bid for open shifts]
    H --> J[Propose/accept trades]
    I --> K[Manager assigns bid winner]
    J --> L[Owner + Manager approve<br/>compliance validates]
    L --> M[Swap executed]
    F --> N[Ack new policy versions<br/>M3]
```

### 1.6 Remote Employee — same as Employee + minishift-agent

1. Complete the entire Employee journey (§1.5).
2. Install the **minishift-agent** desktop app (Electron/Tauri, new repo, 📋 M4).
3. First-run **consent flow**: agent shows exactly what is collected (periodic
   screenshots, active-window title + URL, idle detection), employee explicitly
   agrees → a `monitor_consents` row is written.
4. Agent runs **shift-aware capture**: queries the backend for the employee's active
   shift and only captures during that window. Off-shift = no capture, no
   screenshots.
5. Blocklist sync from backend; matched URLs are flagged locally before encrypted
   upload to ingest endpoints (agent-token auth, not the user session).
6. **Self-view** collected data: employee opens the agent UI (or
   `EmployeeMonitorView.tsx`) to see what was captured, and pause within policy
   limits.
7. **Revoke consent** (if company policy allows): writes `revoked_at` on
   `monitor_consents`; agent stops capturing.

```mermaid
flowchart TD
    A[Remote Employee<br/>completed Employee journey] --> B[Install minishift-agent<br/>M4]
    B --> C[First-run consent flow]
    C --> D{Employee agrees?}
    D -->|No| E[Agent does not capture]
    D -->|Yes| F[Write monitor_consents row]
    F --> G[Agent runs shift-aware capture]
    G --> H{Within scheduled shift?}
    H -->|Yes| I[Capture screenshots + active URL]
    H -->|No| J[Idle, no capture]
    I --> K[Blocklist match → flag locally]
    K --> L[Encrypted upload to ingest<br/>agent-token auth]
    L --> M[Self-view collected data]
    M --> N{Revoke consent?}
    N -->|Yes| O[Write revoked_at<br/>agent stops]
    N -->|No| P[Continue]
```

### 1.7 Billing Admin — trial expiry, upgrade, manage, cancel

1. Receive a **trial-expiry notice** (in-app banner, ✅ M1; email planned) as the 14-day
   trial approaches its end.
2. Open `/billing` — see current plan, days remaining, and upgrade options.
3. Click **Upgrade** → `POST /billing/checkout` (admin-only) → Stripe Checkout
   session for Small ($29) or Pro ($69).
4. Complete payment in Stripe → Stripe sends `checkout.session.completed` webhook →
   `stripe.service.handleWebhook` flips `companies.plan` to `small`/`pro` and
   `subscription_status = 'active'` (idempotent via `subscription_events.event_id`).
5. **Manage subscription** → `POST /billing/portal` (admin-only) → Stripe customer
   portal: change plan, update card, cancel.
6. Cancel/downgrade → webhook → `plan = 'canceled'`; resource routes start returning
   `402` with `{ redirect: '/billing' }`.

```mermaid
flowchart TD
    A[Trial-expiry notice<br/>M1] --> B[Open /billing]
    B --> C[Choose Small or Pro]
    C --> D[POST /billing/checkout]
    D --> E[Stripe Checkout]
    E --> F[Payment success]
    F --> G[Webhook: checkout.session.completed]
    G --> H[Plan flips to small/pro<br/>status=active<br/>idempotent]
    H --> I[Resource routes ungated]
    I --> J{Manage later?}
    J -->|Yes| K[POST /billing/portal]
    K --> L[Stripe customer portal]
    L --> M[Cancel / downgrade / update card]
    M --> N[Webhook → plan=canceled]
    N --> O[Resource routes return 402]
```

---

## 2. Per-feature flows

### 2.1 Signup & company creation (with invite-code join alternative)

The `auth.service.ts` `register` function has two mutually exclusive branches:
`companyName` (create a new company, become admin) or `inviteCode` (join an existing
company, take the role encoded on the code). One of the two is required.

```mermaid
sequenceDiagram
    participant U as User
    participant API as Auth API
    participant Auth as AuthService
    participant DB as Postgres
    participant Redis as Redis
    U->>API: POST /auth/register {email, password, name, companyName | inviteCode}
    API->>Auth: register(...)
    alt companyName branch
        Auth->>DB: INSERT companies (name, plan=trial, trial_ends_at=+14d)
        Auth->>Auth: role = admin
    else inviteCode branch
        Auth->>DB: SELECT codes WHERE code = ?
        Auth->>DB: validate is_valid + expires_at + role
        Auth->>Auth: role = codeRow.role
    end
    Auth->>Auth: bcrypt.hash(password)
    Auth->>DB: INSERT profiles (email, password_hash, name, role, company_id)
    Auth->>DB: (if inviteCode) UPDATE codes SET is_valid=false, used_by, used_at
    Auth->>Redis: createSession(jti)
    Auth-->>API: { userId, companyId, role } + JWT
    API-->>U: 200 + HttpOnly cookie sb-access-token
```

Steps:

1. User submits the register form with one of `companyName` or `inviteCode`.
2. Password is validated (`^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$`).
3. Branch selection (above).
4. The password is bcrypt-hashed and the `profiles` row is inserted directly (email,
   password_hash, first/last name, role, company_id). There is no Supabase
   `admin.createUser` and no `on_auth_user_created` trigger.
5. A self-signed JWT (with `jti`) is issued and a Redis session recorded; the
   `sb-access-token` HttpOnly cookie is set.
6. For the invite-code branch, the code is invalidated and the `used_by` / `used_at`
   audit fields are written.

### 2.2 Auto-roster generation

```mermaid
sequenceDiagram
    participant M as Manager
    participant API as Scheduler API
    participant Node as Node backend
    participant Py as Python scheduler (3081)
    participant DB as Postgres
    M->>API: POST /scheduler/generate-schedule
    API->>Node: requireAuth + requireRole(manager, admin)
    Node->>DB: load unassigned shifts + availabilities + existing shifts
    Node->>Py: POST /generate-schedule
    Py->>Py: OR-Tools CP-SAT solve<br/>12h/day, 152h/month, 10h rest,<br/>availability + role + overlap
    Py-->>Node: assigned shifts
    Node->>DB: /shifts/bulk-assign
    Node-->>M: roster generated (draft)
    M->>M: review + manual adjust
    M->>API: PATCH /shifts/assignShift (overrides)
    M->>API: publish roster
```

Steps:

1. Manager triggers auto-schedule (Manager/Admin gate via `requireRole`).
2. Node backend loads unassigned shifts, employee availabilities, and existing
   shifts for the target window.
3. Python microservice runs OR-Tools CP-SAT with the compliance constraints.
4. Bulk-assign results returned to the manager as a draft.
5. Manager reviews, manually adjusts, and publishes.

### 2.3 Shift trade

```mermaid
sequenceDiagram
    participant E1 as Employee (owner)
    participant E2 as Employee (offerer)
    participant API as Shifts API
    participant M as Manager
    participant C as Compliance service
    E1->>API: POST /shifts/post-shift (mark is_trading=true)
    E2->>API: POST /shifts/offer-trade {postedShiftId, offeredShiftId}
    API->>C: validate trade (rest gap, hour caps, role eligibility)
    API->>API: trade row created (owner_review_status=pending)
    E1->>API: POST /shifts/owner-respond-offer (accept/reject)
    API->>API: owner_review_status=accepted
    API->>M: notify manager (pending review)
    M->>API: POST /shifts/manager-action (approve/reject)
    API->>C: re-validate compliance
    alt approved + compliant
        API->>API: manager_review_status=approved
        API->>API: swap shift assignments
    else rejected
        API->>API: manager_review_status=rejected + reason
    end
```

Steps:

1. Owner posts their shift for trade (`is_trading = true`).
2. Another employee offers one of their shifts in exchange.
3. Compliance service validates the offer (rest period, daily/monthly caps, role
   eligibility, company match).
4. Owner accepts or rejects the offer.
5. Manager reviews and approves/rejects (`/shifts/manager-action`, Manager/Admin
   gate). Compliance is re-validated before the swap is applied.
6. On approval, shift assignments are swapped and `previous_shift_owner` is recorded
   for audit.

### 2.4 Shift bid

```mermaid
sequenceDiagram
    participant E as Employee
    participant API as Bids API
    participant C as Compliance service
    participant M as Manager
    E->>API: GET /bids/available
    API-->>E: open shifts (bid counts, hasBid, role-eligible)
    E->>API: POST /bids/ {shiftId} (or /bids/bulk)
    API->>C: compliance + role check
    API->>API: INSERT shift_bids (UNIQUE shift_id+bidder_id → idempotent)
    M->>API: GET /bids/shift/:shiftId/bidders
    M->>API: PATCH /shifts/assignShift (assign winner)
    API->>API: shift assigned; other bids → derivedStatus=lost
```

Steps:

1. Employee browses the bidboard (open/unassigned shifts).
2. Employee places a single bid or bulk bid (`/bids/bulk`).
3. Server enforces compliance + role eligibility; duplicate bids are idempotent.
4. Manager reviews bidders and assigns the winner via `/shifts/assignShift`.
5. Other bids for that shift transition to `derivedStatus = lost`.

### 2.5 Onboarding (M3)

```mermaid
flowchart TD
    A[Invite-code join<br/>auth.service register] --> B[Generate onboarding_tasks]
    B --> C[Employee self-service portal]
    C --> D{Task checklist}
    D --> E[Policy acknowledgement]
    D --> F[Doc upload<br/>employee_documents]
    D --> G[Profile complete<br/>emergency contact, certs]
    D --> H[Screenings status<br/>background/reference/working rights]
    E --> I{All required tasks done?}
    F --> I
    G --> I
    I -->|No| J[Cannot work shifts]
    I -->|Yes| K[Eligible to work shifts]
    H --> L[Manager HR dashboard tracks status]
```

Steps:

1. Invite-code join in `auth.service.ts` triggers onboarding-task generation
   (`onboarding.service.ts`, 📋 M3).
2. Employee completes tasks in the self-service `OnboardingPortal.tsx`.
3. Policy acks recorded in `policy_acknowledgements`; docs in `employee_documents`
   (storage layer TBD — planned; candidate: local FS / S3 / a hosted object store).
4. Until required tasks + policy acks are complete (per-company config), the
   employee is blocked from working shifts.
5. Manager HR dashboard tracks each new hire's progress.

### 2.6 Offboarding (M3)

```mermaid
flowchart TD
    A[Manager initiates offboarding] --> B[Generate offboarding_tasks checklist]
    B --> C[Exit interview]
    B --> D[Revoke access<br/>tracked, integration point]
    B --> E[Final pay]
    B --> F[Return equipment]
    C --> G{All tasks complete?}
    D --> G
    E --> G
    F --> G
    G -->|No| H[Open checklist]
    G -->|Yes| I[Mark offboarding complete<br/>profiles.end_date set]
    I --> J[Revoke invite codes + agent consent<br/>if remote]
```

Steps:

1. Manager initiates offboarding from the HR dashboard (📋 M3).
2. `offboarding.service.ts` generates the checklist (`exit_interview`,
   `revoke_access`, `final_pay`, `return_equipment`, ...).
3. Access revocation is an _integration point_ — actual revoke happens in the
   company's systems; Minishift records completion.
4. Final-pay tracked to completion.
5. On full completion, `profiles.end_date` is set and any active invite codes /
   monitor consent are revoked.

### 2.7 Policy publish + acknowledgement (M3)

```mermaid
sequenceDiagram
    participant M as Manager
    participant API as HR API (/hr)
    participant DB as Postgres
    participant E as Employee
    M->>API: POST /hr/policies (draft)
    API->>DB: INSERT policies (version=1, status=draft)
    M->>API: POST /hr/policies/:id/publish
    API->>DB: supersede prior version; set published_at
    API->>DB: pending ack rows implied (per profile, per version)
    E->>API: GET /hr/policies/pending-ack (next login)
    API-->>E: "Acknowledge" prompt
    E->>API: POST /hr/policies/:id/acknowledge
    API->>DB: INSERT policy_acknowledgements (UNIQUE policy+profile+version)
```

Steps:

1. Manager authors a policy (`PolicyManager.tsx`, 📋 M3).
2. Manager publishes — prior version is superseded, new `version` is active.
3. On next login, employees see a pending-acknowledgement prompt.
4. Employee acknowledges; the `policy_acknowledgements` row is unique per
   (policy, profile, version), so re-acks on the same version are idempotent.

### 2.8 Policy violation feed (M3, M4)

```mermaid
flowchart TD
    A1[Shift compliance breach<br/>compliance.service.ts] --> V[violation.service.ts]
    A2[Monitor flag<br/>flagged_sites / consent breach<br/>M4] --> V
    V --> F[Unified violation feed]
    F --> M[Manager HR dashboard]
    M --> R[Review + resolve]
    R --> T[Audit trail]
```

Steps:

1. `violation.service.ts` aggregates flags from two sources:
   - **Shift compliance engine** (`compliance.service.ts`, ✅ Built) — 12h/152h/rest
     breaches on trades, bids, and assignments.
   - **Monitor module** (📋 M4) — `flagged_sites` (blocklist match) and consent-breach
     events.
2. The unified feed renders in the manager HR dashboard.
3. Manager reviews and resolves; every action is audit-logged.

### 2.9 Billing: trial → checkout → webhook → plan flip (M1)

```mermaid
sequenceDiagram
    participant A as Admin
    participant API as Billing API
    participant S as Stripe
    participant DB as Postgres
    participant WH as Webhook handler
    A->>API: POST /billing/checkout {priceId}
    API->>S: createCheckoutSession (success/cancel URL)
    API-->>A: redirect to Stripe Checkout
    A->>S: pay
    S->>WH: POST /billing/webhook (raw body, signature)
    WH->>WH: verify signature + idempotency (subscription_events.event_id)
    WH->>DB: UPDATE companies SET plan, subscription_status
    WH-->>S: 200
    A->>API: GET /billing/subscription
    API-->>A: plan=small|pro, status=active
```

Steps:

1. Admin triggers checkout (`/billing/checkout`, Admin gate via `requireRole`).
2. Backend creates a Stripe Checkout session and redirects.
3. Admin pays in Stripe.
4. Stripe sends `checkout.session.completed` to the webhook endpoint (raw body,
   signature verified, **no** auth middleware).
5. Webhook handler is idempotent via `subscription_events.event_id` unique
   constraint — replays are safe.
6. `companies.plan` flips to `small` / `pro`; `subscription_status = 'active'`.

### 2.10 Billing: portal manage / cancel (M1)

```mermaid
sequenceDiagram
    participant A as Admin
    participant API as Billing API
    participant S as Stripe
    participant WH as Webhook handler
    participant DB as Postgres
    A->>API: POST /billing/portal
    API->>S: createPortalSession
    API-->>A: redirect to Stripe portal
    A->>S: cancel / downgrade / update card
    S->>WH: customer.subscription.* events
    WH->>DB: UPDATE companies SET plan, subscription_status
    WH-->>S: 200
    Note over DB: plan=canceled → resource routes return 402
```

Steps:

1. Admin opens the customer portal (`/billing/portal`, Admin gate).
2. Admin cancels, downgrades, or updates their card in Stripe.
3. Stripe fires `customer.subscription.*` events; the webhook handler updates
   `companies.plan` / `subscription_status` idempotently.
4. If canceled, the `requireActiveSubscription` middleware starts returning `402`
   with `{ redirect: '/billing' }` on resource routes.

### 2.11 Monitor: consent → agent install → capture → ingest → dashboard → retention (M4)

```mermaid
sequenceDiagram
    participant E as Remote Employee
    participant Agent as minishift-agent
    participant API as Monitor API
    participant DB as Postgres
    participant M as Manager
    E->>Agent: install + first run
    Agent->>E: consent flow (lists collected data)
    E->>Agent: agree
    Agent->>API: write monitor_consents
    Agent->>API: query active shift (shift-aware)
    Agent->>Agent: capture screenshots + active URL during shift only
    Agent->>Agent: blocklist match → flag locally
    Agent->>API: POST /monitor/ingest (agent-token auth, rate-limited)
    API->>DB: INSERT activity_events, screenshots, flagged_sites
    M->>API: GET /monitor/dashboard
    API->>DB: activity timeline, flagged sites, screenshots, productivity
    API-->>M: dashboard data (consented staff, shift-bounded)
    API->>API: retention.service purge expired rows (e.g. 90 days)
    E->>API: GET /monitor/self (own data)
    E->>API: revoke consent (if policy allows)
```

Steps:

1. Employee installs the agent and completes the consent flow (blocking — no
   capture without a `monitor_consents` row).
2. Agent is **shift-aware**: only captures during the employee's scheduled shift
   (queries backend for active shift).
3. Blocklist is synced from backend; matched URLs flagged locally before encrypted
   upload.
4. Ingest endpoints authenticate via agent token (not the user session) and are
   rate-limited; non-consented agents are rejected (401/403).
5. Manager dashboard surfaces activity, flagged sites, screenshots, and
   productivity — only for consented staff, only during shifts.
6. `retention.service.ts` purges expired `activity_events` / `screenshots`
   (default 90 days).
7. Employee can self-view captured data and request export / deletion (right of
   access).

### 2.12 Trial expiry / paywall (M1)

```mermaid
flowchart TD
    A[Expired trial<br/>trial_ends_at <= now] --> B[User calls resource route]
    B --> C{requireActiveSubscription}
    C -->|plan=trial AND expired| D[Return 402 + redirect:/billing]
    C -->|plan=small/pro AND active| E[Allow]
    D --> F[Axios interceptor catches 402]
    F --> G[Redirect to /billing]
    G --> H[User upgrades via Stripe Checkout]
    H --> I[Plan flips → routes ungated]
```

Steps:

1. The `requireActiveSubscription` middleware (✅ M1, built) reads the company row via
   `req.user.company_id` (set by `requireAuth`).
2. It allows the request if `plan = 'trial' AND trial_ends_at > now`, or
   `plan IN ('small','pro') AND status = 'active'`; otherwise returns `402` with
   `{ redirect: '/billing' }`.
3. The middleware is mounted **after** `requireAuth`/`requireRole` on resource
   routers only (`/shifts`, `/rosters`, `/scheduler`, `/availabilities`,
   `/templates`, `/bids`) — **not** on `/auth` or `/billing`, so expired users
   can still log in and pay.
4. The frontend axios interceptor catches `402` and routes to `/billing`.

---

## 3. Error & edge paths

- **Invalid or expired invite code**
  - `auth.service.register` invite-code branch: code lookup fails, `is_valid = false`,
    or `expires_at` passed → throws `"Invalid or expired code"`. The `codes` row is
    not invalidated. HTTP 400 surfaced to the signup form.

- **Compliance violation blocks a trade**
  - At `/shifts/offer-trade`, the compliance service rejects the offer (rest period,
    daily/monthly cap, role ineligibility, or company mismatch). Trade row is not
    created; the offerer sees a rejection reason. If the breach is caught at
    manager-approval time, `manager_review_status = 'rejected'` with a
    `rejection_reason`.

- **Non-consented agent blocked at ingest (M4)**
  - Ingest endpoints authenticate with an agent token tied to a `monitor_consents`
    row. No consent row, revoked consent, or wrong agent → `401`/`403`. Rate-limit
    violations → `429`. No data is written.

- **Off-shift capture refusal (M4, 409)**
  - The agent queries the backend for the active shift before capturing. If the
    current time is outside any scheduled shift, the agent refuses to capture
    (locally) and the ingest endpoint refuses off-shift uploads with `409
Conflict`. This is the key fairness + compliance lever — no 24/7 surveillance.

- **Webhook replay (idempotent)**
  - Stripe webhook events are deduplicated by `subscription_events.event_id`
    (unique constraint). Replayed events insert-or-ignore; the `companies` plan /
    status update is applied at most once per event.

- **Stripe payment failure**
  - `invoice.payment_failed` webhook updates `subscription_status` to
    `past_due`/`unpaid`. The `requireActiveSubscription` middleware treats
    non-`active` statuses (and non-`trial` plans) as gated → resource routes
    return `402`. The Billing Admin sees the failure in `/billing` and is routed
    to the Stripe portal to update their card.

---

## 4. Cross-cutting notes

### Notification points

| Journey         | Notification trigger                   | Channel (current / planned)                                        |
| --------------- | -------------------------------------- | ------------------------------------------------------------------ |
| Owner/Admin     | Trial-expiry notice (M1)               | In-app `TrialBanner` + email                                       |
| Manager         | New trade offer / bid placed           | In-app (no real-time push yet — manual check; W18ADATE-30 planned) |
| Manager         | New monitor flag / violation (M3/M4)   | In-app violation feed                                              |
| Employee        | Trade accepted/rejected, bid won/lost  | In-app (manual check; notifications planned)                       |
| Employee        | New policy version pending ack (M3)    | Login prompt                                                       |
| Remote Employee | Consent about to expire / revoked (M4) | Agent UI + email                                                   |
| Billing Admin   | Payment failure (M1)                   | Email + in-app                                                     |

Real-time push notifications are not yet implemented (W18ADATE-30, future work).
Until then, employees and managers check the relevant dashboard manually.

### RBAC gates

Roles are defined in `shared/types/user.types.ts`:
`employee | team_leader | manager | admin`. Enforcement runs through
`server/src/middleware/rbac.middleware.ts` `requireRole(...allowed: Role[])`,
which returns `403 Forbidden` when `req.user.role` is missing or not in the
allow-list.

| Route family                                                                                                       | Gate                             | Notes                                                  |
| ------------------------------------------------------------------------------------------------------------------ | -------------------------------- | ------------------------------------------------------ |
| `/auth/generate-code`                                                                                              | admin                            | Only admins generate invite codes (`auth.service.ts`). |
| `/users/:id/change-role`                                                                                           | admin                            | Role reassignment.                                     |
| `/users/get-employees`                                                                                             | admin, manager                   | Company-scoped staff list.                             |
| `/shifts/department`, `/shifts/search`, `/shifts/employee/:id`                                                     | manager, admin                   | Department-wide visibility.                            |
| `/shifts/create`, `/shifts/assignShift`, `/shifts/bulk-assign`, `/shifts/manager-action`, `/shifts/trade-requests` | manager, admin                   | Roster authoring + trade approval.                     |
| `/rosters/my-roster` (write)                                                                                       | manager, admin                   | Roster CRUD.                                           |
| `/scheduler/generate-schedule`                                                                                     | manager, admin                   | Auto-scheduler trigger.                                |
| `/templates/*`                                                                                                     | manager, admin                   | Template management.                                   |
| `/shifts/post-shift`, `/shifts/offer-trade`, `/shifts/owner-respond-offer`                                         | (auth only)                      | Employee trade lifecycle.                              |
| `/bids/*`                                                                                                          | (auth only)                      | Employee bidding.                                      |
| `/availabilities/*`                                                                                                | (auth only)                      | Employee availability.                                 |
| `/billing/checkout`, `/billing/portal`                                                                             | admin                            | Subscription management.                               |
| `/hr/*` (M3)                                                                                                       | manager, admin (some admin-only) | Pro plan required.                                     |
| `/monitor/dashboard`, `/monitor/blocklist` (M4)                                                                    | manager, admin                   | Pro/Premium plan required.                             |
| `/monitor/ingest/*` (M4)                                                                                           | agent token (no session)         | Non-consented → 401/403.                               |

### Plan gates

The `requireActiveSubscription` middleware (✅ M1, built) is the revenue gate. It runs
**after** `requireAuth` and `requireRole` on resource routers only. When
`STRIPE_SECRET_KEY` is unset the gate short-circuits to active so dev/test pass.

| Plan                                            | Allows                                | Blocks                             |
| ----------------------------------------------- | ------------------------------------- | ---------------------------------- |
| `trial` (≤14 days, `trial_ends_at > now`)       | Full Small feature set                | HR (M3), Monitor (M4)              |
| `small` ($29, status=active)                    | Rostering, ≤25 staff                  | HR (M3), Monitor (M4)              |
| `pro` ($69, status=active)                      | Rostering + HR, ≤100 staff, reporting | Monitor (M4) unless Premium add-on |
| `premium` (~$129, status=active) (M4, planned)  | Pro + Monitor add-on                  | —                                  |
| `canceled` / expired trial / `status != active` | `/auth`, `/billing` only              | All resource routes return `402`   |

Plan checks are extended in M3 (Pro required for HR) and M4 (Pro/Premium required
for Monitor) by adding a feature-scope check to `requireActiveSubscription`.

### Auth token model

- Identity is self-hosted. `profiles` is the single identity table (bcrypt-hashed
  password + UNIQUE NOT NULL email). `server/src/utils/auth.ts` issues/verifies a
  self-signed JWT (jsonwebtoken, `JWT_SECRET`) with a `jti`; sessions are recorded in
  Redis (`createSession`/`sessionExists`/`destroySession`). Login sets the HttpOnly
  cookie `sb-access-token` (sameSite=lax, 24h, secure in production).
  `requireAuth` (`server/src/middleware/auth.middleware.ts`) reads the cookie, with
  an `Authorization: Bearer <token>` fallback, verifies the JWT via
  `verifyAccessToken`, checks `sessionExists(jti)` in Redis, then loads the full
  `profiles` row onto `req.user` as an `Employee`.
- The minishift-agent (M4) does **not** use the user session. It authenticates to
  `/monitor/ingest/*` with a separate agent token tied to a `monitor_consents`
  row, issued and rotated by `monitor-auth.service.ts`.

---

## 5. Related docs

- [`./README.md`](./README.md) — index of the docs set; start here.
- [`../README.md`](../README.md) — project front door: what Minishift is, quick start, tests.
- [`../ROADMAP.md`](../ROADMAP.md) — M1–M4 milestones, pricing model, sequencing rationale.
- [`./PRODUCT_OVERVIEW.md`](./PRODUCT_OVERVIEW.md) — vision, ICP, personas, pricing, the AU$500/mo math.
- [`./FEATURES.md`](./FEATURES.md) — canonical feature catalogue (status + tracking issues).
- [`./ARCHITECTURE.md`](./ARCHITECTURE.md) — system architecture, data model, auth, deploy, security.
- [`./GTM.md`](./GTM.md) — go-to-market plan (channels, funnel, retention, competitive).
- [`./PRICING.md`](./PRICING.md) — tier definitions, Stripe wiring, trial logic, pricing experiments.
- [`./HR_MODULE.md`](./HR_MODULE.md) — HR module spec (policies, onboarding, offboarding, violations).
- [`./MONITOR_MODULE.md`](./MONITOR_MODULE.md) — Monitor module spec (consent, agent, ingest, retention, dashboard).
