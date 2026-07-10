# Minishift — Product Overview

> A B2B SaaS that turns roster/shift management into a full workforce platform for Australian small businesses with shift workers.
> Audience: engineers, sales, and onboarding. Read this first, then dive into the linked module docs.

Minishift starts as a **paid roster/shift-management SaaS** and grows into a full **workforce management platform** by adding HR (onboarding/offboarding + policies) and consent-based activity monitoring for remote staff. The rostering core is built and production-shaped; billing is built (M1); HR and Monitor are planned modules that widen the market and lift pricing.

- **Repo:** [FishyDanny/Minishift](https://github.com/FishyDanny/Minishift)
- **Revenue goal:** AU$500/month (see [Pricing & packaging](#5-pricing--packaging) for the math)
- **Status:** Rostering built · Billing/SaaS built (M1) · HR planned (M3) · Monitor planned (M4)

---

## 1. Vision

Minishift is a **B2B SaaS for Australian small businesses with shift workers** — cafés, restaurants, retail, gyms, clinics, and hospo. It enters the market as a rostering tool (auto-scheduling, shift trading, bidding, compliance) and expands into a full workforce platform across three pillars:

1. **Rostering** — assign the right person to the right shift, compliantly, with a self-service trading/bidding marketplace.
2. **HR** — onboard/offboard staff, manage versioned policies with acknowledgement, and surface compliance violations in one feed.
3. **Monitoring** — consent-first, shift-bounded activity monitoring for remote staff, with screenshots and URL flagging tied to scheduled shifts.

The platform thesis: shift-work operators currently stitch together spreadsheets, group chats, and paper policies. Minishift replaces that with one system of record that starts at the roster (the thing every shift business already needs) and expands into HR and monitoring once trust and data are established.

**Revenue target: AU$500/month.** This is a side-business target, not a venture-scale outcome. The pricing is sized so that roughly 17 Small customers, 8 Pro customers, or a smaller mix including Premium achieve the goal — see [Pricing & packaging](#5-pricing--packaging).

```mermaid
graph LR
  A[Rostering<br/>built] --> B[Billing/SaaS<br/>M1 — built]
  B --> C[HR Module<br/>M3 — planned]
  C D[Monitor Module<br/>M4 — planned]
  B -. distribution .-> S[Sell to AU small businesses<br/>M2]
  S -->|upsell| C
  S -->|upsell| D
  style A fill:#dcfce7,stroke:#16a34a
  style B fill:#fef9c3,stroke:#ca8a04
  style C fill:#e0e7ff,stroke:#4f46e5
  style D fill:#e0e7ff,stroke:#4f46e5
```

### Why now

- AU small businesses with shift workers run on spreadsheets and group chats — slow, error-prone, and a compliance risk under AU labour rules (12-hour daily cap, 152-hour monthly cap, 10-hour rest between shifts).
- 80% of workers show greater loyalty given flexible scheduling ([FlexJobs, 2019](https://www.flexjobs.com/blog/post/survey-flexible-work-job-choices)). Rostering is a retention lever, not just an ops tool.
- Remote/WFH shift work (support, dispatch, remote admin) is growing — and so is employer demand for _fair, compliant_ visibility into what staff actually do during shifts.

---

## 2. Target market & ICP

### Primary market

**Australian small businesses with shift workers**, starting in **Sydney/NSW** and expanding across AU. Verticals, in priority order:

| Vertical                              | Why Minishift fits                                                | Typical shift pattern    |
| ------------------------------------- | ----------------------------------------------------------------- | ------------------------ |
| Cafés & coffee shops                  | 5–15 casual staff, daily opening/closing shifts, high turnover    | Daily AM/PM, weekends    |
| Restaurants & hospo                   | Large casual pools, split shifts, award/agreement compliance pain | Lunch + dinner, weekends |
| Retail (boutique, specialty)          | Weekend + holiday peaks, part-time + casual mix                   | Trading-hours shifts     |
| Gyms & studios                        | Class instructors, front-desk, irregular hours                    | Class + open-hours       |
| Clinics (allied health, dental, skin) | Reception + practitioner rosters, part-time heavy                 | Appt-block shifts        |
| Remote/WFH shift roles                | Support, dispatch, admin — monitoring-relevant                    | Fixed or rotating        |

### Ideal customer profile (ICP)

- **Geography:** AU, Sydney/NSW first.
- **Size:** 5–100 staff on the roster. Below 5 there's not enough pain; above 100 enters mid-market with different sales motion and enterprise compliance needs.
- **Pain signals:**
  - Scheduling in spreadsheets or a paper wall roster.
  - Manual swap requests via group chat / SMS that managers mediate by hand.
  - Compliance anxiety — rest periods, daily/monthly hour caps, junior/award rules.
  - Onboarding is ad-hoc; policies live in a shared drive nobody acknowledges.
  - Remote staff productivity is opaque (only relevant for Monitor upsell).
- **Buyer:** The owner-operator or GM (also the person who signs up and pays). For larger accounts, an office/operations manager champions internally.
- **Champion:** The manager who currently spends hours a week building rosters and chasing swaps.

### Size bands tied to pricing

| Staff on roster                                 | Recommended tier               | Price (AUD/mo) |
| ----------------------------------------------- | ------------------------------ | -------------- |
| 1–25                                            | Small                          | $29            |
| 26–100                                          | Pro (adds HR + reporting)      | $69            |
| Any Pro account needing remote-staff visibility | Premium (Pro + Monitor add-on) | ~$129          |

See [Pricing & packaging](#5-pricing--packaging) for feature breakdown and the AU$500/mo math.

### Why them (and not others)

- **Shift workers, not knowledge workers:** the roster is the system of record; Minishift owns it. Knowledge-worker tools (Notion, Asana) don't model shifts, compliance, or trades.
- **Compliance pain is real and regulated:** AU labour rules create non-negotiable scheduling constraints — a spreadsheet can't enforce a 10-hour rest period. This is a wedge.
- **Spreadsheet fatigue:** the moment a manager spends a Friday night rebuilding next week's roster by hand, they're buyable.
- **Not enterprise:** no procurement cycles, no SSO requirements, no custom MSA. Self-serve trial → card-on-file → done.

---

## 3. Personas

Minishift is multi-tenant with four RBAC roles (`employee`, `team_leader`, `manager`, `admin`) defined in `shared/types/user.types.ts` and the `profiles` table. Personas map onto those roles plus a few commercial personas (prospect, billing admin). The matrix at the end of this section shows the full mapping.

### Owner / Admin

- **Role in the business:** The owner-operator or GM who signed up the company, owns billing, and sets policy.
- **Goals:** Get the business onto Minishift; invite staff with the right roles; control what managers can do; see that the business is compliant.
- **Pains:** Generic tools don't isolate companies or enforce roles; onboarding new staff is manual; paying for software without oversight of who can access what.
- **What they need from Minishift:** Company signup with a 14-day trial, invite-code onboarding, role assignment, full read/write across the tenant, billing management via Stripe portal.
- **Modules they touch:** Rostering (full access), Billing/SaaS (owner), HR (policies, screenings — M3), Monitor (consent roster, retention settings — M4).
- **RBAC role:** `admin`.

### Manager

- **Role in the business:** The person who builds rosters, runs the auto-scheduler, and approves trades/bids.
- **Goals:** Build compliant rosters fast; fill open shifts with the right people; approve swaps without compliance risk; track staffing and violations.
- **Pains:** Spending hours on manual assignment; chasing swap requests in group chat; worrying about breaching labour caps; no visibility into why the auto-scheduler picked someone.
- **What they need from Minishift:** Auto-scheduler with OR-Tools, trade/bid approval workflows, compliance enforcement baked into every operation, calendar with department-wide view, templates, reporting dashboard (M3+), HR dashboard (M3), Monitor dashboard (M4).
- **Modules they touch:** Rostering (primary power user), HR (manager dashboard — M3), Monitor (manager dashboard — M4).
- **RBAC role:** `manager`.

### Team Leader

- **Role in the business:** A shift lead — supervises a shift but doesn't run rosters for the whole venue.
- **Goals:** See who's on their shift; cover gaps; approve last-minute swaps within their team.
- **Pains:** Doesn't need full manager power; shouldn't see other departments' schedules; needs just enough authority to keep the shift running.
- **What they need from Minishift:** Team schedule view, approve trades for their shift, view (not edit) rosters.
- **Modules they touch:** Rostering (limited supervisory), HR (read — M3).
- **RBAC role:** `team_leader`.

### Employee — on-site shift worker (the core end user)

- **Role in the business:** Casual, part-time, or full-time shift worker. The reason Minishift exists.
- **Goals:** Know when they're working; pick up extra shifts; swap shifts they can't work; declare availability; get onboarded and acknowledge policies.
- **Pains:** Group-chat rosters they miss; no way to bid on extra shifts; swap requests vanish; no visibility into why someone else got the better shift; paperwork on day one.
- **What they need from Minishift:** Personal shift calendar, availability declaration (with repeat patterns), bid board for open shifts (single + bulk), trade marketplace, onboarding portal with policy ack (M3).
- **Modules they touch:** Rostering (primary), HR (self-service onboarding — M3).
- **RBAC role:** `employee`.

### Remote Employee

- **Role in the business:** An employee who works scheduled shifts from home/WFH (support, dispatch, admin). Superset of Employee.
- **Goals:** Same as Employee, plus: work without feeling surveilled 24/7; see exactly what the agent captures; trust that capture stops outside shifts.
- **Pains:** Employers want visibility; employees fear always-on monitoring and opaque screenshot tools.
- **What they need from Minishift:** Everything an Employee gets, plus: a consented desktop agent that captures **only during scheduled shifts**, a transparency view of their own captured data, the ability to pause within policy limits, and data export/deletion on request.
- **Modules they touch:** Rostering (as employee), Monitor (consented agent + self-view — M4).
- **RBAC role:** `employee` (+ a `monitor_consents` row + agent token).

### Prospect / Visitor

- **Role:** Not yet a customer. Lands on the marketing site, evaluates, signs up for a trial.
- **Goals:** Quickly understand whether Minishift fits their business; try it free without a card.
- **Pains:** Most SaaS pricing pages are opaque; most trials need a card; most roster tools look like spreadsheets.
- **What they need from Minishift:** A clear marketing site (separate Vite app) with pricing, a 14-day free trial with no card, and a guided first-week experience.
- **Modules they touch:** Marketing site → Trial signup → Rostering trial experience.
- **RBAC role:** none (pre-signup) → `admin` of a new trial company on signup.

### Billing Admin

- **Role:** Usually the Owner/Admin. The person who manages the Stripe subscription.
- **Goals:** Upgrade, downgrade, cancel, update card, view invoices without emailing support.
- **Pains:** "I have to email to cancel" is a churn accelerant and a support burden.
- **What they need from Minishift:** Self-serve Stripe customer portal, trial banner with days remaining, 402 paywall that routes to `/billing`.
- **Modules they touch:** Billing/SaaS.
- **RBAC role:** `admin` (the only role that can hit `/billing/checkout` and `/billing/portal`).

### Persona → role → modules matrix

| Persona            | RBAC role            |              Rostering              |   Billing/SaaS    |       HR (M3)        |        Monitor (M4)         |
| ------------------ | -------------------- | :---------------------------------: | :---------------: | :------------------: | :-------------------------: |
| Owner / Admin      | `admin`              |                Full                 |       Owner       | Policies, screenings |  Consent roster, retention  |
| Manager            | `manager`            |                Full                 |         —         |  Manager dashboard   |      Manager dashboard      |
| Team Leader        | `team_leader`        | Limited (approve trades, view team) |         —         |         Read         |              —              |
| Employee (on-site) | `employee`           |            Self-service             |         —         |  Onboarding portal   |              —              |
| Remote Employee    | `employee` + consent |            Self-service             |         —         |  Onboarding portal   | Consented agent + self-view |
| Prospect / Visitor | — (trial → `admin`)  |                Trial                |   Trial signup    |          —           |              —              |
| Billing Admin      | `admin`              |                  —                  | Self-serve portal |          —           |              —              |

```mermaid
graph LR
  subgraph Personas
    P1[Owner/Admin]
    P2[Manager]
    P3[Team Leader]
    P4[Employee]
    P5[Remote Employee]
    P6[Prospect]
    P7[Billing Admin]
  end
  subgraph Modules
    M1[Rostering]
    M2[Billing/SaaS]
    M3[HR]
    M4[Monitor]
  end
  P1 --> M1
  P1 --> M2
  P1 --> M3
  P1 --> M4
  P2 --> M1
  P2 --> M3
  P2 --> M4
  P3 --> M1
  P4 --> M1
  P4 --> M3
  P5 --> M1
  P5 --> M3
  P5 --> M4
  P6 --> M2
  P7 --> M2
```

---

## 4. Module map

Minishift is built as four modules on a shared multi-tenant core (`companies` + `profiles` + invite codes + self-hosted auth: bcrypt + JWT + Redis sessions). Every resource is `company_id`-scoped. Modules are gated by subscription plan via a `requireActiveSubscription` middleware.

```mermaid
graph TD
  subgraph Core[Multi-tenant core — built]
    C1[companies]
    C2[profiles + RBAC]
    C3[codes — invite codes]
    C4[Self-hosted Auth<br/>bcrypt + JWT + Redis]
  end
  R[Rostering module — built] --> Core
  B[Billing/SaaS module — M1 built] --> Core
  H[HR module — M3 planned] --> Core
  M[Monitor module — M4 planned] --> Core
  B -->|gates| R
  B -->|gates| H
  B -->|gates| M
  style R fill:#dcfce7,stroke:#16a34a
  style B fill:#fef9c3,stroke:#ca8a04
  style H fill:#e0e7ff,stroke:#4f46e5
  style M fill:#e0e7ff,stroke:#4f46e5
```

### Rostering — built

The shift/roster management core. Auto-scheduling via a Python OR-Tools CP-SAT microservice, shift trading marketplace, shift bidding (single + bulk), availability with repeat patterns, roster/shift templates, a calendar (1/3/7/30-day views), and a compliance engine that enforces 12-hour daily caps, 152-hour monthly caps, 10-hour rest periods, and no overlapping assignments. RBAC across `employee` / `team_leader` / `manager` / `admin`. **Primarily for:** Managers (build rosters) and Employees (consume/swap shifts). **Status:** Built. **Milestone:** (shipped pre-M1).

### Billing / SaaS — M1 (built)

Stripe subscriptions per company, 14-day free trial with no card, a `requireActiveSubscription` gate on resource routes (`/shifts`, `/rosters`, `/scheduler`, `/availabilities`, `/templates`, `/bids`), a separate Vite marketing + pricing site (planned), and deploy via Docker/GHCR containers (host **to be confirmed**). Adds `companies.plan`, `trial_ends_at`, `subscription_status`, and a `subscription_events` webhook log. Premium (~$129) is M4, not purchasable in M1 (UI shows "Coming soon (M4)"). **Primarily for:** Owner/Admin (billing) and Prospect (trial). **Status:** Built. **Milestone:** M1.

### HR — M3 (planned)

Onboarding/offboarding pipelines, versioned policies with acknowledgement tracking, enriched employee profiles (documents, certifications, emergency contact, history), screenings status, and a unified violation feed that aggregates flags from the existing shift-compliance engine and the Monitor module. Reuses the existing `profiles` table and invite-code join flow — onboarding task checklists are generated automatically when a new hire joins via invite code. **Primarily for:** Managers (HR dashboard) and Employees (self-service onboarding portal). **Status:** Planned. **Milestone:** M3. **Plan gate:** Pro. See [`docs/HR_MODULE.md`](./HR_MODULE.md).

### Monitor — M4 (planned)

Consent-first, shift-bounded activity monitoring for remote/WFH staff. A desktop agent (Tauri preferred) runs a first-run consent flow, then captures periodic screenshots, active-window/URL tracking, and idle detection **only during the employee's scheduled shifts** — off-shift means no capture, by design. Backend ingest is auth'd by an agent token (not the user session) and rate-limited; a blocklist engine flags company-defined inappropriate sites; a retention service auto-purges expired data and supports employee data export/deletion. **Primarily for:** Managers (monitoring dashboard) and Remote Employees (consented agent + transparency view). **Status:** Planned. **Milestone:** M4. **Plan gate:** Premium / Pro add-on. **Legal basis:** Privacy Act 1988 + state Surveillance Devices Acts. See [`docs/MONITOR_MODULE.md`](./MONITOR_MODULE.md).

---

## 5. Pricing & packaging

Pricing is in AUD, billed monthly per company (not per seat), sized for AU small businesses. A 14-day free trial requires no card and unlocks the full Small feature set.

| Tier                    |           Price (AUD/mo) | Staff cap | Rostering | HR module | Reporting |  Monitor  | Target customer                      |
| ----------------------- | -----------------------: | --------: | :-------: | :-------: | :-------: | :-------: | ------------------------------------ |
| **Trial**               | Free · 14 days · no card |         — |  ✅ Full  |     —     |     —     |     —     | Anyone evaluating                    |
| **Small**               |                      $29 |      ≤ 25 |  ✅ Full  |     —     |     —     |     —     | Cafés, small clinics, boutiques      |
| **Pro**                 |                      $69 |     ≤ 100 |  ✅ Full  |    ✅     |    ✅     |     —     | Restaurants, gyms, multi-role retail |
| **Premium** _(planned)_ |                    ~$129 |     ≤ 100 |  ✅ Full  |    ✅     |    ✅     | ✅ Add-on | Pro accounts with remote staff       |

### Feature → tier mapping

| Feature                                   | Trial | Small | Pro | Premium |
| ----------------------------------------- | :---: | :---: | :-: | :-----: |
| Auto-scheduler (OR-Tools)                 |  ✅   |  ✅   | ✅  |   ✅    |
| Shift trading marketplace                 |  ✅   |  ✅   | ✅  |   ✅    |
| Shift bidding (single + bulk)             |  ✅   |  ✅   | ✅  |   ✅    |
| Availability + repeat patterns            |  ✅   |  ✅   | ✅  |   ✅    |
| Roster/shift templates                    |  ✅   |  ✅   | ✅  |   ✅    |
| Compliance engine (12h / 152h / 10h rest) |  ✅   |  ✅   | ✅  |   ✅    |
| Calendar (1/3/7/30 day)                   |  ✅   |  ✅   | ✅  |   ✅    |
| Invite-code onboarding                    |  ✅   |  ✅   | ✅  |   ✅    |
| HR — policies + acknowledgements          |   —   |   —   | ✅  |   ✅    |
| HR — onboarding/offboarding pipelines     |   —   |   —   | ✅  |   ✅    |
| HR — enriched profiles + screenings       |   —   |   —   | ✅  |   ✅    |
| Reporting dashboard                       |   —   |   —   | ✅  |   ✅    |
| Monitor — consented agent + dashboard     |   —   |   —   |  —  |   ✅    |
| Monitor — blocklist + flagging            |   —   |   —   |  —  |   ✅    |
| Stripe self-serve portal                  |   —   |  ✅   | ✅  |   ✅    |

### AU$500/month math

The revenue goal is AU$500/mo. The plan in [`ROADMAP.md`](../ROADMAP.md) and the M1 plan sizes the tiers so the target is reachable with a modest customer count:

| Mix                      | Customers |                                     MRR |
| ------------------------ | --------- | --------------------------------------: |
| All Small @ $29          | ~17       |                                    $493 |
| All Pro @ $69            | ~8        |                                    $552 |
| 6 Small + 4 Pro          | 10        | $438 → mix toward Premium to clear $500 |
| 5 Pro + 1 Premium @ $129 | 6         |         $474 → 6 Pro + 1 Premium = $549 |

The operating assumption: distribution (M2) is the bottleneck, not pricing. Re-assess pricing/positioning after 20 trials. The Monitor add-on (Premium) exists specifically to reduce the customer count needed to hit the goal.

---

## 6. Glossary

| Term             | Definition                                                                                                                                                                                                                                  |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Roster**       | A dated grouping of shifts for a company (`rosters` table). Created by a manager/admin; shifts attach to it.                                                                                                                                |
| **Shift**        | A timed work slot (`shifts` table) with `time_start` / `time_end`, `role_tag`, `status` (scheduled/active/completed/cancelled), and an optional `employee_id`. Can be overnight.                                                            |
| **Trade**        | A shift-swap request between two employees (`trades` table). Posted shift → offered shift → owner review → manager review. Full lifecycle tracked with audit trail.                                                                         |
| **Bid**          | An employee's request to take an open (unassigned) shift (`shift_bids` table). Manager selects the winner. Supports bulk bidding.                                                                                                           |
| **Availability** | An employee-declared window they're available to work (`availabilities` table). Supports repeat patterns (daily/weekly/fortnightly/monthly/weekday/weekend). Drives auto-scheduler assignment.                                              |
| **Compliance**   | Enforcement of AU labour rules: 12-hour daily cap, 152-hour monthly cap, 10-hour minimum rest between consecutive-day shifts, no overlapping assignments. Validated on every shift/trade/bid operation by `services/compliance.service.ts`. |
| **Invite code**  | A one-time, 24-hour, role-scoped code (`codes` table) generated by an admin. New staff use it at registration to join the company with a specific role.                                                                                     |
| **Company**      | The multi-tenant boundary (`companies` table). Every resource is `company_id`-scoped; isolation is app-enforced (no RLS).                                                                                                                   |
| **Profile**      | A user's company-scoped record (`profiles` table) — the single identity table (bcrypt-hashed password + email). Carries `role`, `employment_type` (casual/part-time/full-time), and `company_id`.                                           |
| **Consent**      | An employee's explicit agreement to be monitored (`monitor_consents` table, M4). The desktop agent must not capture before a consent row exists. Revocable.                                                                                 |
| **Retention**    | The bounded lifetime of captured monitor data (`retention_until` on `screenshots`, retention window on `activity_events`). A scheduled service auto-purges expired data.                                                                    |
| **Timecard**     | Clock in/out records for shift attendance (`services/timecard.service.ts`). Drives shift-aware Monitor capture windows and payroll integration.                                                                                             |
| **Blocklist**    | A company-defined list of inappropriate URL patterns (`blocklists` table, M4) with category + severity. Matched locally by the agent; matches become `flagged_sites`.                                                                       |
| **Agent token**  | An auth credential issued to a consented desktop agent (`monitor-auth.service.ts`, M4), distinct from the user's session JWT. Used to authenticate ingest endpoints; rotatable.                                                             |

---

## 7. Related docs

- [`docs/README.md`](./README.md) — index of the docs set; start here.
- [`ROADMAP.md`](../ROADMAP.md) — phased plan, milestones M1–M4, sequencing rationale, pricing model.
- [`FEATURES.md`](./FEATURES.md) — canonical feature catalogue across all modules, with status + tracking issues.
- [`ARCHITECTURE.md`](./ARCHITECTURE.md) — system architecture, data model, auth, deploy topology, security.
- [`USER_FLOWS.md`](./USER_FLOWS.md) — end-to-end flows per persona + per-feature sequence diagrams.
- [`GTM.md`](./GTM.md) — go-to-market plan: ICP, competitive positioning, channels, funnel targets, retention.
- [`PRICING.md`](./PRICING.md) — tier definitions, Stripe wiring, trial logic, tax, the AU$500/mo math, pricing experiments.
- [`HR_MODULE.md`](./HR_MODULE.md) — HR module spec (M3): data model, API surface, services, frontend, acceptance criteria.
- [`MONITOR_MODULE.md`](./MONITOR_MODULE.md) — Monitor module spec (M4): compliance-first design, agent, ingest, dashboard, out-of-scope.
- [`README.md`](../README.md) — project front door: what Minishift is, quick start, run tests, repo layout.

---

### Quick orientation (for new engineers)

- **Stack:** client React 19 + CRA/craco + MUI v7 + react-router; server Express 4.21.2 + Postgres (`pg.Pool`) + Redis (`ioredis`); shared TS types; python-autoscheduler (OR-Tools CP-SAT); `db/init.sql` + `db/migrations/*.sql`.
- **Auth:** self-hosted (bcryptjs + self-signed JWT via `jsonwebtoken` + Redis sessions); HttpOnly cookie `sb-access-token`. No Supabase.
- **Multi-tenancy:** `companies` table; `profiles` (single identity table; role: `employee`/`team_leader`/`manager`/`admin`; `employment_type`; `company_id`); `codes` = invite codes; every resource `company_id`-scoped (app-enforced, no RLS).
- **Deploy:** Docker containers published to GHCR (host **to be confirmed**); Python scheduler as its own container (`SCHEDULER_URL`); Postgres + Redis self-hosted or managed.
- **Monitor guardrails:** consent-first, shift-bounded (capture only during scheduled shifts); legal refs Privacy Act 1988 + state Surveillance Devices Acts; out-of-scope: keystrokes, OCR, webcam, 24/7 off-shift.

### Quick orientation (for new sales hires)

- **What we sell:** a rostering SaaS that grows into HR + monitoring. The wedge is the roster; the upsell is HR (Pro) and Monitor (Premium).
- **Who we sell to:** AU small businesses with 5–100 shift workers, Sydney/NSW first — cafés, restaurants, retail, gyms, clinics, hospo.
- **How they buy:** 14-day free trial, no card → self-serve Stripe checkout → $29 Small / $69 Pro / ~$129 Premium.
- **The pitch:** "Stop rebuilding the roster by hand. Minishift auto-schedules compliantly, lets staff swap and bid on shifts, and grows into onboarding and remote-staff monitoring as you need it."
- **The math:** ~17 Small, ~8 Pro, or a smaller Premium mix = AU$500/mo target.
