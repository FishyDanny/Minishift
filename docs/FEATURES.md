# Minishift Feature Catalog

> The canonical catalog of every Minishift feature, across all modules: what each one does, who it's for, current build status, and the tracking issue it lives behind. Minishift is a B2B SaaS for AU small businesses with shift workers — it starts as a rostering tool and grows into a full workforce platform (HR + consent-based monitoring). For the phased plan see [`../ROADMAP.md`](../ROADMAP.md); for module deep-dives see [`HR_MODULE.md`](HR_MODULE.md) and [`MONITOR_MODULE.md`](MONITOR_MODULE.md).

## Status legend

| Symbol | Meaning                                                                             |
| ------ | ----------------------------------------------------------------------------------- |
| ✅     | Built — shipped and in use today                                                    |
| ✅ M1  | Billing/SaaS MVP — built                                                            |
| ✅ M3  | HR module — built                                                                   |
| ✅ M4  | Monitor module — built (backend + UI; consent-first, shift-bounded)                 |
| 🚫 M4  | Monitor desktop agent / live capture — legally-blocked, out-of-scope for this build |
| 📋     | Planned — not built yet                                                             |

Personas used below: **Owner/Admin**, **Manager**, **Team Leader**, **Employee (on-site)**, **Remote Employee**, **Prospect/Visitor**, **Billing Admin**.

---

## 1. Rostering Module (✅ Built)

The core product. Shift scheduling, compliance, trading, and templates for businesses with hourly staff.

### Feature summary

| Feature                   | What (≤10 words)                                | Who                  | Status | Issue # |
| ------------------------- | ----------------------------------------------- | -------------------- | ------ | ------- |
| Roster management         | Create/edit/publish weekly rosters per company  | Manager, Team Leader | ✅     | —       |
| Smart auto-rostering      | OR-Tools CP-SAT fills shifts, compliance-aware  | Manager              | ✅     | —       |
| Shift calendar            | Day/3-day/week/month views of shifts            | Manager, Employee    | ✅     | —       |
| Shift trading marketplace | Post/offer/approve shift swaps between staff    | Employee, Manager    | ✅     | —       |
| Shift bidding             | Open shifts accept bids; managers assign        | Employee, Manager    | ✅     | —       |
| Availability management   | Staff submit repeatable availability windows    | Employee, Manager    | ✅     | —       |
| Roster templates          | Save reusable roster skeletons, apply later     | Manager, Admin       | ✅     | —       |
| Compliance engine         | Enforces 12h daily / 152h monthly / 10h rest    | Manager, Admin       | ✅     | —       |
| RBAC                      | Admin/manager/team_leader/employee role gates   | Admin                | ✅     | —       |
| Notifications             | Shift/trade/bid/compliance state change alerts  | All                  | 📋     | —       |
| Installable app           | Add Minishift to a phone or desktop             | All                  | ✅     | —       |
| Calendar feed (iCal)      | Your published shifts in your own calendar app  | All                  | ✅     | —       |
| Audit trail               | Who changed which shift, trade or bid, and when | Manager, Admin       | ✅     | —       |
| Analytics                 | Hours, cover, compliance and activity charts    | Manager, Admin       | ✅     | —       |
| Timecards                 | Clock in and out, approval, payroll CSV         | All, Manager         | ✅     | —       |

### Roster management — ✅

- **What it does:** Create dated rosters per company, add/edit/assign shifts (start/end, location, role tag), and publish them to staff. Shifts are stored against `rosters` + `shifts` tables and surfaced to assigned employees on their calendar.
- **Who it's for:** Manager (primary), Team Leader (delegated scheduling).
- **Value / why:** Replaces the spreadsheet-and-text-message ritual that causes double-assignments and missed shifts.
- **Status:** ✅ Built · Rostering module · no tracking issue (pre-issue work).
- **Key interactions:** `POST /rosters`, drag-to-create shift, assign employee by role, publish roster; `Shift` / `Roster` types in `shared/types/`.
- **Gating:** Manager or Admin role.

### Smart auto-rostering — ✅

- **What it does:** An OR-Tools CP-SAT solver fills open shifts automatically, honouring each employee's availability, role eligibility, and the compliance engine's hard constraints (12h daily / 152h monthly / 10h rest). Managers review and tweak the proposed roster before publishing.
- **Who it's for:** Manager (primary).
- **Value / why:** Turns hours of manual slot-filling into a one-click proposal that's already compliant.
- **Status:** ✅ Built · Rostering module.
- **Key interactions:** Trigger "auto-roster" on a date range; solver queries `getAssignableUsers(role, company, start, end)`; manager approves/edits result.
- **Gating:** Manager or Admin role.

### Shift calendar — ✅

- **What it does:** Calendar UI with Day / 3-day / Week / Month views (`ViewMode` enum) showing each employee's scheduled shifts, overnight flags, and trade state. The default landing surface for staff.
- **Who it's for:** Employee (on-site & remote), Team Leader, Manager.
- **Value / why:** Staff can finally see when they're working without asking — the original pain point.
- **Status:** ✅ Built · Rostering module.
- **Key interactions:** `ViewMode.Day|ThreeDay|Week|Month`; click shift for details; filter by employee/location.
- **Gating:** Any authenticated company member.

### Shift trading marketplace — ✅

- **What it does:** Employees post a shift they can't work; coworkers offer one of their own shifts in return (or claim it). The shift owner accepts/rejects the offer, then a manager approves, rejects, or cancels the trade. State is tracked in the `trades` table with `owner_review_status` and `manager_review_status`.
- **Who it's for:** Employee (posts & offers), Manager (final approval).
- **Value / why:** Formalises the informal swap-request DM flood and keeps an audit trail.
- **Status:** ✅ Built · Rostering module.
- **Key interactions:** "Post shift to trade"; browse marketplace; offer a counter-shift; owner accept; manager approve (`POST /trades`, `/trades/:id/review`).
- **Gating:** Employee+ to post/offer; Manager/Admin to give final approval.

### Shift bidding — ✅

- **What it does:** Managers post open shifts anyone eligible can bid on; `shift_bids` records each bid (unique per shift+bidder) and `shift_bid_counts` surfaces demand. Manager picks a winner from the bidder list.
- **Who it's for:** Employee (bids), Manager (posts & assigns).
- **Value / why:** Lets staff actively pick up extra hours and gives managers a fair, visible shortlist.
- **Status:** ✅ Built · Rostering module.
- **Key interactions:** `POST /shifts/:id/bid`; bid count badge on open shifts; manager "assign from bidders".
- **Gating:** Employee+ to bid; Manager/Admin to post open shifts and assign.

### Availability management — ✅

- **What it does:** Employees submit availability windows (full-day or custom hours) with repeat rules (None/Daily/Weekly/Fortnightly/Monthly/Weekday/Weekend) and optional end dates. Stored in `availabilities` with `parent_id` for repeat-series linkage. Auto-rostering and manual assignment both consume it.
- **Who it's for:** Employee (submits), Manager/Team Leader (views for planning).
- **Value / why:** Stops managers from scheduling someone on their study day or second job — and stops the arguments that follow.
- **Status:** ✅ Built · Rostering module.
- **Key interactions:** `POST /availability` with `RepeatOptions`; edit/cancel a single instance or the series; visible in scheduling UI as availability overlay.
- **Gating:** Employee+ for own availability; Manager/Admin to read company-wide.

### Roster templates — ✅

- **What it does:** Save a roster's structure as a reusable template (`templates` + `template_roster` + `template_shifts` tables, with `Draft|Published|Archived` status). Apply a template to a new date range to skip rebuilding the same weekly skeleton each time.
- **Who it's for:** Manager (builds templates), Admin (owns company-wide templates).
- **Value / why:** A café's Tuesday opening pattern shouldn't be redrawn 52 times a year.
- **Status:** ✅ Built · Rostering module.
- **Key interactions:** Save roster as template; manage templates page; apply template → generates dated shifts for review.
- **Gating:** Manager or Admin role.

### Compliance engine — ✅ _(cross-module: also feeds HR violation feed)_

- **What it does:** `ComplianceService.checkShiftCompliance` evaluates a candidate shift against an employee's existing shifts and warns on three AU labour-law thresholds: max 12 hours/day, max 152 hours/month, and min 10 hours rest between consecutive-day shifts (the defaults; each venue sets its own). A hard block, through one gate (`AssignmentComplianceService`), on every write that puts a shift on someone's roster: manual assignment and bid awards, bulk assignment (REST and the MCP `shifts_bulk_assign` tool, all or nothing with a result per item), edits that change an assigned shift's times, assignee or status, and trades both when offered and when a manager approves them. Also a hard constraint inside auto-rostering.
- **Who it's for:** Manager (sees warnings live), Admin (owns compliance posture).
- **Value / why:** Catches the overtime/rest breaches that spreadsheet scheduling silently creates — the original compliance-risk pain point.
- **Status:** ✅ Built · Rostering module · also consumed by HR violation service (M3, #20).
- **Key interactions:** `ComplianceService.checkShiftCompliance(existingShifts, newShift)` returns `{ compliant, warnings[] }`; warnings surface in roster UI; auto-rosterer treats them as hard constraints.
- **Gating:** All assignment surfaces; warnings visible to Manager/Admin.

### RBAC — ✅ _(cross-module)_

- **What it does:** Role-based access control with four roles on `profiles.role`: `admin`, `manager`, `team_leader`, `employee`. Role is set at invite-code redemption (admin-generated codes carry the target role) and enforced at every route via `requireRole` middleware. Employment type (`casual`/`part-time`/`full-time`) is tracked separately.
- **Who it's for:** Owner/Admin (defines roles & invites), all roles (constrained by it).
- **Value / why:** One consistent permission model across rostering, HR, and monitor — no per-feature auth spaghetti.
- **Status:** ✅ Built · shared across all modules.
- **Key interactions:** `AuthService.generateInviteCode(userId, role)` (admin-only); `requireRole` on routes; role drives what shifts/calls each persona can see.
- **Gating:** Admin role to generate invite codes; route-level role checks everywhere.

### Notifications — ✅

- **What it does:** A bell in the top bar with an unread count and a list of the signed-in person's own notifications, polled once a minute while the tab is visible. Made from the audit trail's events: a new, changed or removed shift once its week is published; a trade offer received, accepted (managers are told it needs approval), approved or declined; and the outcome of a bid. Critical ones (trade and bid outcomes, and changes to a published shift) are also emailed through `EmailService`.
- **Who it's for:** Every persona; each person sees only their own. The person who did something is never told about it.
- **Email:** `NOTIFICATION_EMAIL=critical` (the default) or `off`. Messages carry the recipient's own shift, trade or bid and nothing about anyone else's. Production runs the log-only transport until the Resend key is added (#73), so nothing leaves the Pi either way today.
- **Not covered:** a deleted shift (its row is gone before the listener can ask whether its week was published; cancel it instead), a new open shift for eligible staff, and per-person preferences.
- **Retention:** 90 days (`NOTIFICATION_RETENTION_DAYS`), purged daily.
- **Gating:** Any authenticated user, for their own.

### Installable app (web app manifest) — ✅

- **What it does:** A browser can offer "Install" or "Add to Home Screen" for Minishift, which then opens in its own window with the Minishift icon. The manifest is `client/public/manifest.webmanifest`; the icons are in `client/public/icons/`, drawn by `scripts/make-pwa-icons.mjs`.
- **Who it's for:** Every persona, most of all staff checking shifts on a phone.
- **Offline:** none, on purpose. There is no service worker. The app shell is served `no-cache` so a new build reaches people at once, and roster data is personal and must never be served stale from a cache. The app needs a connection, as a rostering app already does.
- **Gating:** None; the manifest is public.

### Calendar feed (iCal) — ✅

- **What it does:** Each person can make a private link (`/api/calendar/<token>.ics`) and subscribe to it in Google, Apple or Outlook Calendar. It lists their own published shifts, from a week back to about four months ahead, and follows later changes.
- **Who it's for:** Every persona, with one feed each. A feed only ever shows the person's own shifts.
- **Security:** The link is its own credential, so it is a 256-bit random token, shown once and stored only as a SHA-256 hash. Making a new link ends the old one at once, a person can end theirs from their profile, and finishing "Revoke system access" in offboarding ends a leaver's. A revoked, unknown or malformed link all answer the same 404. The token never appears in the server's logs (`server/src/utils/redact.ts`). Only shifts on a published roster are included.
- **Gating:** Any signed-in person manages their own link; reading it needs no login. It stops answering if the company's plan ends.
- **Limits:** The feed is a read-only snapshot. Calendar apps refresh it on their own schedule (Google can take many hours), so it is not a live view.

### Audit trail — ✅

- **What it does:** An append-only record of shift lifecycle events: shifts created, changed, assigned, unassigned, cancelled and deleted; trades posted, offered, answered, approved or rejected (with the manager's reason); bids placed and withdrawn; and weeks published. Each event names who did it (a person, an API key, the auto-scheduler or the system) and who it concerns. The page at `/audit` filters by date, event, person and shift number, and exports the same filters as CSV.
- **Who it's for:** Manager and Owner only. Staff do not see it.
- **Guarantees:** The database refuses to update, delete or truncate an event (a trigger, and revoked privileges for the tenant role once RLS is on). Events survive the shift they describe: there is no foreign key to `shifts`, and people's names are copied onto the row, so a leaver's profile can be removed while their name stays on the record. Only the daily retention purge removes events, after `AUDIT_RETENTION_DAYS` (default 2555, seven years).
- **Best effort:** The event is written after the shift change has committed and never blocks it. If the audit write fails, the change stands and the failure is logged at error level.
- **Scope:** Shift lifecycle only. Role changes, settings changes and sign-ins are not recorded here.

### Analytics — ✅

- **What it does:** A dashboard at `/analytics` for the last 4, 8, 13 or 26 venue weeks: scheduled hours and the share of shifts filled per week, hours by person (flagging anyone near the monthly limit), when people are on (a weekday by hour heatmap), what publishes recorded as breaches, and trade and bid activity. Charts are plain SVG with their numbers in a hidden table.
- **Who it's for:** Manager and Owner only: it shows everyone's hours.
- **No labour cost, on purpose:** the schema holds no pay rates and Minishift does not interpret awards, so a dollar figure would be invented. The page says so and shows hours; a payroll tool prices them. When timecards ship, worked hours can join scheduled hours here.
- **How it counts:** weeks start on the venue's Monday and a shift counts in the week it starts, with its elapsed hours (a shift across the daylight saving change is an hour shorter). Cancelled shifts are left out. The computation is a pure function in `server/src/services/analytics.service.ts`.

### Timecards — ✅

- **What it does:** Anyone clocks in and out at `/timecards`. The time is always the server's: the request carries none. A manager or the owner approves each card (a reason is required to approve a flagged card, and always to edit or reject), and exports approved hours as a generic payroll CSV with raw and rounded hours side by side. It does not price hours, apply awards or penalty rates, or connect to Xero or KeyPay (a later integration; the export is one function).
- **Integrity:** raw punches are never changed (a database trigger); a manager's correction keeps the before and after in an append-only history; one open card per person; an exported card is locked; deleting needs the purge flag.
- **Compliance:** a timecard never creates or edits a shift, so the roster's gate is untouched. Worked time over the daily or monthly limit, or with too little rest, is flagged with the same rules the roster uses and never refused. Worked hours do not feed the roster's monthly cap.
- **Who sees what:** staff see their own cards; managers and the owner see and approve everyone's. A manager cannot approve their own card; the owner can.
- **Rounding:** none by default (`company_settings.timecard_rounding_minutes`), applied to paid hours at export only.

---

## 2. Billing / SaaS Module (✅ M1 — built)

The revenue gate. Paid subscriptions ship before building HR or Monitor.

### Feature summary

| Feature                     | What (≤10 words)                           | Who                           | Status      | Issue # |
| --------------------------- | ------------------------------------------ | ----------------------------- | ----------- | ------- |
| 14-day free trial           | Full Small features, no card, 14 days      | Prospect/Visitor, Owner/Admin | ✅ M1       | #4      |
| Stripe subscriptions        | $29 Small / $69 Pro products, webhook      | Billing Admin, Owner/Admin    | ✅ M1       | #1, #3  |
| Customer portal             | Stripe-hosted manage/cancel/upgrade page   | Billing Admin, Owner/Admin    | ✅ M1       | #1      |
| Subscription gate / paywall | `requireActiveSubscription` blocks 402     | Owner/Admin                   | ✅ M1       | #5      |
| Trial banner                | Surfaces days-left + upgrade CTA           | Owner/Admin, Manager          | ✅ M1       | #6      |
| Marketing landing + pricing | Separate Vite site, pricing table, signup  | Prospect/Visitor              | 🚧 M1       | #7      |
| Invite-code join            | Admin invites staff by role-code at signup | Owner/Admin, Employee         | ✅ (reused) | —       |

### 14-day free trial (no card) — ✅ M1, built (#4)

- **What it does:** On new company signup, a 14-day trial starts automatically with full Small-tier features and no card required. The trial end-date is recorded against the company and surfaced in a banner; on expiry the subscription gate kicks in.
- **Who it's for:** Prospect/Visitor (starts trial), Owner/Admin (manages conversion).
- **Value / why:** Removes card friction from the first signup — the highest-dropoff step in B2B SaaS trials.
- **Status:** ✅ M1, built · #4 (start trial on company signup); schema in #2 (`db/migrations/002_subscriptions.sql`).
- **Key interactions:** `AuthService.register(companyName=...)` → trial row created; trial-banner reads days-left; expiry triggers paywall.
- **Gating:** One trial per company; Small feature set during trial.

### Stripe subscriptions ($29 Small / $69 Pro) — ✅ M1, built (#1, #3)

- **What it does:** Stripe products and prices are created for Small ($29/mo, ≤25 staff, rostering) and Pro ($69/mo, ≤100 staff, rostering + HR). A backend Stripe service creates subscriptions, handles the webhook, and records events in `subscription_events`. Pro is the gate for the HR module.
- **Who it's for:** Billing Admin (manages the Stripe account), Owner/Admin (subscribes).
- **Value / why:** The actual billing rail — without it there's no business.
- **Status:** ✅ M1, built · #1 (Stripe account, products, prices, webhook) and #3 (Stripe service `server/src/services/stripe.service.ts` + billing routes + webhook handler); schema in #2.
- **Key interactions:** Stripe Checkout / Payment Page; webhook → `subscription_events`; customer → subscription lookup; price IDs env-configured.
- **Gating:** Pro tier unlocks HR (#16–#24). Monitor has no purchasable tier — Premium was removed from every pricing surface in #90 pending surveillance-law sign-off.

### Customer portal — ✅ M1, built (#1)

- **What it does:** Stripe-hosted customer portal lets the company owner manage their card, invoices, upgrade/downgrade between Small and Pro, and cancel — without Minishift building or storing any of those flows.
- **Who it's for:** Owner/Admin (primary), Billing Admin.
- **Value / why:** Delegates PCI-surface billing management to Stripe so Minishift never touches card data.
- **Status:** ✅ M1, built · tracked under #1 (portal configuration).
- **Key interactions:** "Manage billing" link → Stripe portal session; returns to `/billing` on done.
- **Gating:** Owner/Admin role.

### Subscription gate / paywall — ✅ M1, built (#5)

- **What it does:** `requireActiveSubscription` middleware sits in front of resource routes and returns `402 Payment Required` when a company has no active subscription or trial. The frontend axios interceptor catches 402 and routes to `/billing`. The gate short-circuits to active when `STRIPE_SECRET_KEY` is unset so dev/test pass without Stripe.
- **Who it's for:** Owner/Admin (must resolve to keep using the product).
- **Value / why:** A single, clean revenue gate instead of scattered feature-level checks.
- **Status:** ✅ M1, built · #5 (middleware `server/src/middleware/subscription.middleware.ts` + route gating); tests in `server/tests/unit/middleware/subscription.middleware.test.ts`.
- **Key interactions:** Middleware on protected routes; 402 → redirect to `/billing`; trial-active counts as "subscribed".
- **Gating:** All resource routes after trial expiry.

### Trial banner — ✅ M1, built (#6)

- **What it does:** A persistent banner in the app shell showing trial days remaining with an "Upgrade" CTA. Disappears once a paid subscription is active; turns into an "expired" state with a hard paywall when the trial lapses.
- **Who it's for:** Owner/Admin (primary), Manager (sees it, can't act).
- **Value / why:** Turns passive trial users into paying ones by making the deadline visible every session.
- **Status:** ✅ M1, built · #6 (`/billing` page `client/src/pages/Billing.tsx`, trial banner `client/src/components/TrialBanner.tsx`, 402 interceptor in `client/src/config.ts`).
- **Key interactions:** Banner reads trial-end from profile/company; CTA → `/billing`; 402 interceptor wires the same flow on API rejections.
- **Gating:** Visible only during trial / expired-trial states.

### Marketing landing — ✅ M1 (#7)

- **What it does:** A separate Vite + React + Tailwind site in [`minishift-site/`](../minishift-site) with a compliance-led hero, the product flow, a free early access section, an FAQ, a privacy page and a custom 404. Since 1 October 2026 it offers **free early access** instead of a pricing table: no prices, plan tiers or trial are shown, and `/pricing/` is kept as the early access page so existing links work. Distinct from the in-app client.
- **Who it's for:** Prospect/Visitor (primary).
- **Value / why:** A real public surface to point cold-outreach and SEO traffic at — the M2 distribution work needs somewhere to land.
- **Status:** ✅ M1 · #7 · deploys to Cloudflare Pages (`s72-minishift-site.pages.dev`). On 4 October 2026 that project still served the build from the old separate `minishift-site` repo, which asks visitors to register interest; this folder's early access version replaces it on the next site deploy. Plan tiers come back here only if early access is switched off (see [`PRICING.md`](./PRICING.md)).
- **Key interactions:** Public landing `/`; early access page `/pricing/`; the main button is "Get free early access" → app signup when `VITE_BACKEND_LIVE=true`, otherwise a walkthrough request or a jump to the product section (`minishift-site/src/config.ts`).
- **Gating:** Public, no auth.

### Invite-code join — ✅ (built, reused cross-module)

- **What it does:** Admin generates a single-use, 24-hour, role-scoped code via `AuthService.generateInviteCode`; a new user redeems it at signup to join the company at the assigned role (`employee`/`team_leader`/`manager`/`admin`). The code is invalidated on use. Already built for rostering, reused unchanged by HR onboarding in M3.
- **Who it's for:** Owner/Admin (generates), Employee/Manager/Team Leader (redeems).
- **Value / why:** One join mechanism for the whole company — and the trigger point for HR onboarding task generation in M3.
- **Status:** ✅ Built · reused by HR (#17) and any future module that hooks join.
- **Key interactions:** `POST /auth/invite` (admin-only) → code; `AuthService.register(inviteCode=...)` → profile + role; M3 hooks here to spawn onboarding tasks.
- **Gating:** Admin role to generate; one code per user, 24h expiry.

---

## 3. HR Module (✅ M3 — built)

Extends the existing `profiles` table, RBAC, and invite-code join into a full HR surface. Pro-plan gated. Spec in [`HR_MODULE.md`](HR_MODULE.md).

### Feature summary

| Feature                                 | What (≤10 words)                               | Who                      | Status | Issue # |
| --------------------------------------- | ---------------------------------------------- | ------------------------ | ------ | ------- |
| Onboarding pipeline                     | Task + doc + policy-ack checklist on join      | Manager, Employee        | ✅ M3  | #17     |
| Offboarding pipeline                    | Exit checklist, access revoke, final pay       | Manager, Admin           | ✅ M3  | #18     |
| Policy management                       | Versioned policies, publish, acknowledge       | Admin, Manager, Employee | ✅ M3  | #16     |
| Policy violation flagging               | Unified feed: shift compliance + monitor flags | Manager, Admin           | ✅ M3  | #20     |
| Screenings tracking                     | Background / reference / working-rights status | Manager, Admin           | ✅ M3  | #21     |
| Enriched employee profiles              | Docs, certs, emergency contact, history        | Manager, Admin, Employee | ✅ M3  | #19     |
| Manager HR dashboard                    | Pipelines, policies, profiles, violations      | Manager, Admin           | ✅ M3  | #22     |
| Employee self-service onboarding portal | Self-serve ack/upload/profile completion       | Employee                 | ✅ M3  | #23     |

### Onboarding pipeline — ✅ M3 (#17)

- **What it does:** When a new hire redeems an invite code, `onboarding.service.ts` generates a checklist of `onboarding_tasks` (policy acknowledgements, document uploads, profile completion) based on company config. The hire cannot be rostered onto a shift until required tasks are complete (configurable per company).
- **Who it's for:** Employee (completes it), Manager (monitors progress).
- **Value / why:** New hires show up ready to work — policies acknowledged, docs collected, no first-day paper shuffle.
- **Status:** ✅ M3 · #17 (onboarding service — task checklist on invite-code join); schema in #15; e2e in #24.
- **Key interactions:** Hook into `AuthService.register(inviteCode)` branch; `GET /hr/onboarding/:profileId`; employee marks tasks complete in portal.
- **Gating:** Pro plan; Manager/Admin to configure task templates, Employee to complete.

### Offboarding pipeline — ✅ M3 (#18)

- **What it does:** `offboarding.service.ts` generates an exit checklist (`offboarding_tasks` of kind exit_interview / revoke_access / final_pay / return_equipment / ...), tracks completion, and records access-revocation as an integration point (the actual revoke happens in the company's other systems). Final-pay tracking is recorded against the profile.
- **Who it's for:** Manager (runs the offboarding), Admin (owns access revocation).
- **Value / why:** A leaving employee's access, equipment, and final pay get closed out in a defined order — no orphaned accounts.
- **Status:** ✅ M3 · #18 (offboarding service); schema in #15.
- **Key interactions:** "Offboard" action on a profile → checklist created; per-task completion; final-pay record; profile `end_date` set.
- **Gating:** Pro plan; Manager/Admin only.

### Policy management — ✅ M3 (#16)

- **What it does:** `policy.service.ts` provides CRUD for `policies` with integer versioning; publishing a new version supersedes the prior one (`superseded_by`), and only one published version is active per policy. `policy_acknowledgements` records per-profile, per-version ack timestamps. Employees see an "acknowledge" prompt on next login after a new version publishes.
- **Who it's for:** Admin (authors & publishes), Manager (views ack status), Employee (acknowledges).
- **Value / why:** Versioned policy + ack records give a defensible audit trail — and stop "I never saw that policy" disputes.
- **Status:** ✅ M3 · #16 (policy service + routes — CRUD, versioning, acknowledgement); schema in #15.
- **Key interactions:** `POST /hr/policies` (draft) → publish → `GET /hr/policies/pending` per profile → `POST /hr/policies/:id/ack`.
- **Gating:** Pro plan; Admin to publish, Employee to ack.

### Policy violation flagging — ✅ M3 (#20)

- **What it does:** `violation.service.ts` aggregates flags from two sources into one unified feed: (a) the existing shift-compliance engine (`ComplianceService` warnings promoted to flags) and (b) the Monitor module's `flagged_sites` + consent-breach events (M4). One view, two producers.
- **Who it's for:** Manager (triages), Admin (sets policy posture).
- **Value / why:** One place to see "who breached what" — whether it's a labour-law hours breach or an inappropriate-site flag — instead of two disconnected systems.
- **Status:** ✅ M3 · #20 (violation service — unified feed); depends on Monitor flags landing in M4.
- **Key interactions:** `GET /hr/violations` (filterable by source/severity/profile); reads from `compliance.service.ts` + `flagged_sites`.
- **Gating:** Pro plan; Manager/Admin.

### Screenings tracking — ✅ M3 (#21)

- **What it does:** `screening.service.ts` tracks per-profile screening records of kind `background` / `reference` / `working_rights`, with `status`, `provider_ref`, `result`, and `completed_at`. Status CRUD only — Minishift doesn't run the checks, it tracks them.
- **Who it's for:** Manager (drives screening), Admin (audits).
- **Value / why:** Working-rights and background-check status in the same profile as everything else — no separate spreadsheet.
- **Status:** ✅ M3 · #21 (screenings service); schema in #15.
- **Key interactions:** `POST /hr/screenings`; status transitions; visible on enriched profile.
- **Gating:** Pro plan; Manager/Admin.

### Enriched employee profiles — ✅ M3 (#19)

- **What it does:** `profile.service.ts` extends the existing `profiles` read with documents (`employee_documents`, storage layer TBD — planned; candidate: local FS / S3 / a hosted object store), certifications (JSONB), emergency contact, employment history (JSONB), and start/end dates. Replaces the bare `controllers/users.controller.ts` read for HR surfaces.
- **Who it's for:** Manager (views team), Admin (views company), Employee (views own).
- **Value / why:** A single employee record the business actually trusts — contracts, certs, and contacts in one place behind RLS.
- **Status:** ✅ M3 · #19 (enriched profile service); schema in #15.
- **Key interactions:** `GET /hr/profiles/:id`; document upload (storage TBD); audited document access.
- **Gating:** Pro plan; Manager/Admin for team, Employee for own.

### Manager HR dashboard — ✅ M3 (#22)

- **What it does:** `HRDashboard.tsx` is the manager's HR command surface: onboarding/offboarding pipelines in flight, policy management, employee profiles, and the unified violation feed. Aggregates the per-service views into one screen.
- **Who it's for:** Manager (primary), Admin.
- **Value / why:** Managers run HR from one screen instead of five tools.
- **Status:** ✅ M3 · #22 (manager HR dashboard); tests in #24.
- **Key interactions:** Pipeline kanbans; policy ack status matrix; violation feed widget; profile drill-down.
- **Gating:** Pro plan; Manager/Admin role.

### Employee self-service onboarding portal — ✅ M3 (#23)

- **What it does:** `OnboardingPortal.tsx` is the employee-facing surface: see their onboarding task list, acknowledge pending policies, upload documents, and complete their enriched profile. Self-service, replaces emailed PDF packs.
- **Who it's for:** Employee (primary, especially new hires).
- **Value / why:** New hires onboard themselves on their phone before day one — no manager time burned.
- **Status:** ✅ M3 · #23 (employee self-service portal); tests in #24.
- **Key interactions:** Task checklist; policy ack flow; document upload; profile completion; gated until required tasks done.
- **Gating:** Pro plan; Employee role (own data only).

---

## 4. Monitor Module (✅ M4 — built, consent-first & shift-bounded; desktop agent legally-blocked)

Activity monitoring for remote/WFH staff, bounded to scheduled shifts and gated behind explicit consent. Spec in [`MONITOR_MODULE.md`](MONITOR_MODULE.md). Premium tier (~$129/mo) or Pro add-on.

### Feature summary

| Feature                                 | What (≤10 words)                                | Who                     | Status | Issue # |
| --------------------------------------- | ----------------------------------------------- | ----------------------- | ------ | ------- |
| Consent + notification registry         | Records consent + notifies staff before capture | Admin, Remote Employee  | ✅ M4  | #25     |
| Desktop agent (Tauri)                   | Shift-aware screenshots, active-window, idle    | Remote Employee         | 🚫 M4  | #31     |
| Blocklist + inappropriate-site flagging | URL/glob patterns, severity, flagged-site feed  | Manager, Admin          | ✅ M4  | #28     |
| Activity timeline + productivity scores | Per-shift active/idle/flagged time + score      | Manager, Admin          | ✅ M4  | #29     |
| Manager monitoring dashboard            | Activity, flagged sites, screenshots per shift  | Manager, Admin          | ✅ M4  | #32     |
| Data retention + auto-purge             | Time-boxed retention, scheduled delete          | Admin                   | ✅ M4  | #30     |
| Employee data export / delete           | Self-service export + deletion of own data      | Remote Employee         | ✅ M4  | #30     |
| Employee self-view (transparency)       | See own captured data + consent status          | Remote Employee         | ✅ M4  | #32     |
| Agent-token auth + ingest endpoints     | Token-auth (not session) capture ingest         | Remote Employee (agent) | ✅ M4  | #27     |

### Consent + notification registry — ✅ M4 (#25, BLOCKING)

- **What it does:** `monitor_consents` records per-profile consent (`consented_at`, `policy_version`, `agent_id`, `revoked_at`). The desktop agent must not capture until a consent row exists. A notification registry ensures staff are told what's collected before and during capture. This is the blocking issue for the whole module — nothing captures before it ships.
- **Who it's for:** Admin (owns the consent posture), Remote Employee (gives/revokes consent).
- **Value / why:** Compliance with the Privacy Act 1988 and state Surveillance Devices Acts — and the trust foundation for the whole module.
- **Status:** ✅ M4 · #25 (BLOCKING: consent + notification + data retention design); schema in #26.
- **Key interactions:** First-run consent flow in agent; `POST /monitor/consent` + revoke; admin consent-roster view of who has/hasn't consented.
- **Gating:** Premium / Pro add-on; consent row required before any capture.

### Desktop agent (Tauri) — shift-aware capture — 🚫 M4 (#31, legally-blocked / out-of-scope for this build)

- **What it does:** A Tauri desktop app (`minishift-agent` repo) would capture periodic screenshots, active-window title + URL, and idle detection — but only during the employee's scheduled shift (queries backend for the active shift via the existing timecard service). Default off-shift behaviour is no capture. Blocklist sync from backend; flagged URLs are matched locally before encrypted upload.
- **Who it's for:** Remote Employee (installs & runs it).
- **Value / why:** Gives managers visibility into remote work activity without 24/7 surveillance — the fairness lever that makes monitoring defensible.
- **Status:** 🚫 M4 · #31 — **legally-blocked and out-of-scope for this build.** Live capture/screenshots require legal sign-off (Privacy Act 1988 + state Surveillance Devices Acts consent regime) before any agent ships. The backend ingest endpoints, agent-token auth, consent model, blocklist, retention, and transparency UI are all built and tested; only the capture client itself is gated out. The agent repo is a stub/TODO.
- **Key interactions:** First-run consent flow; shift-aware capture schedule; local blocklist match; encrypted upload via agent token; employee "pause within policy" control.
- **Gating:** Premium / Pro add-on; consented profile only; active shift only; **legal sign-off required before any live capture.**

### Blocklist + inappropriate-site flagging — ✅ M4 (#28)

- **What it does:** `blocklists` holds company-scoped URL/glob patterns with `category` and `severity`, managed by admins. The agent matches active URLs against the synced blocklist locally and writes `flagged_sites` rows for matches. Rules engine runs server-side for re-evaluation.
- **Who it's for:** Admin (defines blocklist), Manager (reviews flags).
- **Value / why:** Surfaces "they were on a gambling site during a shift" without anyone having to watch a screen.
- **Status:** ✅ M4 · #28 (blocklist + flagging-rule service).
- **Key interactions:** `BlocklistManager.tsx` CRUD; agent local match; `flagged_sites` feed into HR violation service (#20).
- **Gating:** Premium / Pro add-on; Admin to manage blocklist.

### Activity timeline + productivity scores — ✅ M4 (#29)

- **What it does:** `activity_events` (active window, URL, duration, idle ms) and `productivity_scores` (per shift: active_ms, idle_ms, flagged_count, score) are computed and served via the monitor dashboard data API. Activity is correlated to scheduled shifts via the existing timecard service — not free-floating surveillance.
- **Who it's for:** Manager (reviews), Admin (audits).
- **Value / why:** Turns raw activity into a per-shift productivity number managers can actually act on.
- **Status:** ✅ M4 · #29 (monitor dashboard data API).
- **Key interactions:** `GET /monitor/activity/:profileId?shift_id=`; `GET /monitor/productivity`; aggregates feed the dashboard widgets.
- **Gating:** Premium / Pro add-on; Manager/Admin; consented profiles only.

### Manager monitoring dashboard — ✅ M4 (#32)

- **What it does:** `MonitorDashboard.tsx` shows per-consented-employee activity timeline, flagged-site feed, productivity scores, and a time-boxed screenshot gallery — all scoped to a selected shift. `ConsentRoster.tsx` shows who has/hasn't consented and retention settings.
- **Who it's for:** Manager (primary), Admin.
- **Value / why:** One screen to review remote team activity during shifts, with consent state front-and-centre.
- **Status:** ✅ M4 · #32 (manager dashboard + blocklist + consent roster + employee self-view).
- **Key interactions:** Select employee → shift → activity/screenshots/flags; consent roster view; retention settings panel.
- **Gating:** Premium / Pro add-on; Manager/Admin; only consented staff visible.

### Data retention + auto-purge — ✅ M4 (#30)

- **What it does:** `retention.service.ts` runs a scheduled purge of expired `activity_events` (e.g. 90 days) and `screenshots` (per-row `retention_until`). Screenshots storage is TBD (planned; candidate: local FS / S3 / a hosted object store) with lifecycle purge. Retention is configurable per company and surfaced to staff.
- **Who it's for:** Admin (sets retention), Remote Employee (benefits from bounded retention).
- **Value / why:** Bounded retention is a Privacy Act requirement and the reason "we don't keep it forever" is true.
- **Status:** ✅ M4 · #30 (retention service — purge + export/delete).
- **Key interactions:** Scheduled purge job; retention settings in admin UI; `retention_until` on every screenshot row.
- **Gating:** Premium / Pro add-on; Admin to configure.

### Employee data export / delete — ✅ M4 (#30)

- **What it does:** Same retention service (#30) exposes employee self-service data export (full dump of their captured activity/screenshots/flags) and deletion. Honours the right to access and erasure under Australian privacy principles.
- **Who it's for:** Remote Employee (own data).
- **Value / why:** Closes the consent loop — staff can see what's held and have it removed.
- **Status:** ✅ M4 · #30 (shared with retention).
- **Key interactions:** "Export my data" → zip download; "Delete my data" → purge + confirmation.
- **Gating:** Premium / Pro add-on; Employee for own data only.

### Employee self-view (transparency) — ✅ M4 (#32)

- **What it does:** `EmployeeMonitorView.tsx` lets an employee see exactly what's been captured about them, their consent status, and the active shift window — the transparency requirement made into a feature.
- **Who it's for:** Remote Employee (primary).
- **Value / why:** Trust: staff can audit their own capture in real time, which is also a Fair Work transparency expectation.
- **Status:** ✅ M4 · #32 (part of the dashboard issue).
- **Key interactions:** Self-view of activity timeline/screenshots; consent status; revoke-consent path.
- **Gating:** Premium / Pro add-on; Employee for own data only.

### Agent-token auth + ingest endpoints — ✅ M4 (#27)

- **What it does:** `monitor-auth.service.ts` issues and rotates agent tokens tied to a consented profile. `monitor-ingest.service.ts` receives activity events, screenshots, and flags under agent-token auth (not the user's session) with rate-limiting. Ingest rejects unauthenticated or non-consented agents with 401/403.
- **Who it's for:** Remote Employee's agent (machine credential), not a human persona.
- **Value / why:** Decouples capture upload from the user's login session — the agent runs in the background on a separate, narrower credential that revokes with consent.
- **Status:** ✅ M4 · #27 (agent-token auth + ingest endpoints).
- **Key interactions:** `POST /monitor/agent/token` (consent-gated); `POST /monitor/ingest/*` (token-auth, rate-limited); rotation on consent revoke.
- **Gating:** Premium / Pro add-on; valid consent + agent token required.

---

## 5. Cross-Module Features

These span more than one module and are deliberately factored out so each module doesn't reinvent them.

| Feature                | What                                                     | Who                                   | Status | Notes                                                         |
| ---------------------- | -------------------------------------------------------- | ------------------------------------- | ------ | ------------------------------------------------------------- |
| Invite-code join       | Single-use role-scoped join code, hooks into onboarding  | Admin (generates), all staff (redeem) | ✅     | Auth service; reused by HR #17                                |
| RBAC                   | `admin/manager/team_leader/employee` enforced everywhere | All                                   | ✅     | `profiles.role` + `requireRole`                               |
| Compliance engine      | 12h daily / 152h monthly / 10h rest checks               | Manager, Admin                        | ✅     | Also feeds HR violation feed #20                              |
| Notifications          | In-app state-change alerts                               | All                                   | ✅     | Extended by HR (policy prompts) & Monitor (consent/retention) |
| Unified violation feed | Aggregates shift-compliance + monitor flags              | Manager, Admin                        | ✅ M3  | `violation.service.ts` #20 — bridges Rostering, HR, Monitor   |

---

## 6. Explicitly Out of Scope

The following are deliberately excluded — high legal risk, low ROI for the target market, or deferred to a later milestone:

- **Keystroke logging** — never. High legal risk, low value for shift-worker monitoring.
- **OCR / content scanning of screenshots** — never. Same legal risk; screenshots are for activity proof, not content mining.
- **Webcam capture** — never. Optical surveillance of people is the most regulated category under state Surveillance Devices Acts.
- **24/7 off-shift monitoring** — excluded by design. The desktop agent only captures during scheduled shifts; off-shift = idle, no screenshots. This is the module's core fairness + compliance lever.
- **Paid ads (M2 defer)** — paid acquisition is deferred to M2 (#11–#14 cover cold outreach, local SEO, Product Hunt, and trial→paid conversion tracking instead). M1 ships the surfaces those channels point at.

---

_Pricing tiers, migration files (`002_subscriptions`, `003_hr`, `004_monitor`), and the per-issue acceptance criteria live in [`ROADMAP.md`](../ROADMAP.md), [`HR_MODULE.md`](HR_MODULE.md), and [`MONITOR_MODULE.md`](MONITOR_MODULE.md) respectively. Issue numbers reference the `FishyDanny/Minishift` GitHub repo._
