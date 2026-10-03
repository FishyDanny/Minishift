# Minishift Roadmap

> From rostering SaaS → full workforce management platform (rostering + HR + monitoring).
> Live issues are tracked in GitHub (milestones + labels). This file is the human-readable summary.

## Vision

Minishift starts as a **paid roster/shift-management SaaS** for AU small businesses (cafés, retail, gyms, clinics, hospo), then expands into HR and workforce monitoring — the two capabilities Danny's employer builds internally (Duo HR, Duo Trax), re-implemented here as clean-room Minishift-native modules.

**Revenue target:** AU$500/month. At $29/mo Small ≈ 17 customers; at $69/mo Pro ≈ 8 customers; with the Monitor add-on, fewer still.

## Milestones

### M1 — Ship Paid SaaS MVP _(✅ built)_

Billing, trial, paywall, marketing site, deploy. The revenue gate — start selling before building modules.

- Stripe subscriptions per company ($29 Small / $69 Pro, 14-day trial, no card). Built and run end to end in test mode; switched off in production by free early access (`EARLY_ACCESS`, since 1 October 2026), so no prices are shown
- `requireActiveSubscription` gate on resource routes
- Separate Vite marketing site (`minishift-site/`), offering free early access rather than a pricing table since 1 October 2026
- Deploy: containerized (Docker; images published to GHCR) · Postgres + Redis self-hosted (Docker) · Python scheduler as its own service via `SCHEDULER_URL` · production host: the owner's self-hosted server (a Raspberry Pi), serving https://minishift.campsitestudios.net through a Cloudflare tunnel
- Tests updated so the new gate doesn't break existing Jest/Cypress suites

### M2 — Distribution & Launch

The work that actually earns the $500. **Full plan: [`docs/GTM.md`](docs/GTM.md).** Distribution is the bottleneck, not the product — M2 runs in parallel with M3.

**Channels**

- Cold outreach to AU small businesses (hospo/retail/clinics) — 20–30 targeted touches/week, ICP-filtered
- Google Business Profile + local SEO + content (roster templates, AU labour-cap calculators)
- Partnerships: bookkeepers/accountants serving hospo/retail; POS-adjacent referrals
- AU small-business community presence (not Product Hunt — wrong audience for SMB operators)
- Referral: one month free for a referred paid customer

**Targets (the funnel)**

- 20 trials/quarter by end of M2 → re-assess pricing/positioning at 20 trials (see [`docs/PRICING.md`](docs/PRICING.md) §7)
- Trial → paid conversion ≥ 10% (the §2 $500/mo math assumes this)
- Acceptable CAC: ≤ 3 months MRR (i.e. ≤ ~$90 for Small, ≤ ~$210 for Pro)
- Payback target: ≤ 90 days

**Competitive wedge**

- vs Deputy / RosterElf / Tanda / Humanforce / FoundU — see [`docs/GTM.md`](docs/GTM.md) §3. The wedge is the **compliance-enforcing auto-scheduler** (10h rest / 12h daily / 152h monthly) at self-serve SMB price with no procurement. Incumbents are either enterprise-priced or spreadsheet-replacements without compliance enforcement.

**Instrumentation**

- Trial→paid conversion tracking, trial drop-off point, churn/downgrade events (see [`docs/PRICING.md`](docs/PRICING.md) §7)
- In-product guided first-week experience (signup → first roster → publish → invite staff) — the leak M2 closes

### M3 — HR Module _(Duo HR equivalent — ✅ built)_

Extends existing `profiles` + invite-code join. Natural, lower-effort upsell; unlocks the Pro tier's HR story.

- Policies (versioned) + acknowledgements
- Onboarding pipeline (tasks, doc collection, policy ack) tied to invite-code join
- Offboarding pipeline (exit checklist, access revocation, final pay)
- Enriched employee profiles (documents, certifications, emergency contact, history)
- Policy-violation flagging (consumes flags from Monitor + existing shift-compliance engine)
- Screenings tracking (background/reference check status)
- Manager HR dashboard + employee self-service onboarding portal
- **Gate:** Pro plan

### M4 — Monitor Module _(Duo Trax equivalent — ✅ backend+UI built; 🚫 desktop agent legally-blocked)_

Heaviest build (desktop agent + surveillance compliance). Premium differentiator. The backend, consent model, agent-token auth, ingest endpoints, blocklist/flagging, dashboard data API, manager dashboard, retention, and employee transparency/export/delete are **all built and tested**. The Tauri desktop agent (live capture client) is **legally-blocked and out-of-scope** — it needs Privacy Act / Surveillance Devices Act sign-off before any live capture ships.

- **Compliance-first (blocking):** consent, notification, data retention, employee data export/delete — ✅ built
- Desktop agent (Tauri): consent flow, screenshots, active-window/URL tracking, encrypted upload — 🚫 legally-blocked / out-of-scope for this build (repo stub only)
- Backend ingest (agent-token auth'd, rate-limited, consent-gated) + blocklist/flagging rules + dashboard data API — ✅ built
- Manager monitoring dashboard (screenshots, activity timeline, flagged sites, productivity) — ✅ built (screenshot storage layer TBD; metadata only)
- Activity correlated to scheduled shifts via existing timecard service — ✅ built (off-shift ingest → 409)
- **Gate:** Pro add-on or new Premium tier (~$129/mo)

## Sequencing rationale

1. **M1 first** — without billing there's no business; ship and start learning from real trials.
2. **M2 in parallel with M3** — distribution is the bottleneck; build HR while outreach runs.
3. **M3 before M4** — HR extends existing data models and is a faster, less risky upsell.
4. **M4 last** — highest effort + legal sensitivity; do it once cash flow validates demand.

## IP & legal boundaries

- **IP:** Duo Trax / Duo HR are employer-internal. Minishift modules are clean-room equivalents from the functional description — no copied code, schemas, or proprietary rules.
- **Monitor legal:** Employee screenshot + URL monitoring is regulated in Australia (Privacy Act 1988; state Surveillance Devices Acts). Consent, notification, and data retention are blocking requirements, tracked as first-class issues in M4.

## Pre-GA hardening

Before accepting real customer data, work through the items in [`docs/HARDENING.md`](docs/HARDENING.md): `helmet` security headers, a real structured logger + central error handler, auth rate limiting, per-user RLS as defence-in-depth, a dependency audit, backups, GST/tax handling, and a `LICENSE`. The M3/M4 schemas are already scaffolded in `db/migrations/003_hr.sql` and `db/migrations/004_monitor.sql`; the build order and gating for each module are in `docs/HARDENING.md` §5–6.

## Pricing model

> **1 October 2026:** Minishift is offered as a free early access build with no billing set up. The table below is the earlier plan, kept for reference; see [`docs/PRICING.md`](docs/PRICING.md).

| Tier  | Price (AUD/mo)         | Includes                                     |
| ----- | ---------------------- | -------------------------------------------- |
| Trial | Free, 14 days, no card | Full Small feature set                       |
| Small | $29                    | Rostering, ≤25 staff                         |
| Pro   | $69                    | Rostering + HR module, ≤100 staff, reporting |

No Premium tier is offered. It was removed from every pricing surface in #90 —
the Monitor module is built, but selling a tier whose core feature is blocked
pending surveillance-law sign-off is not something to do for anchoring value.
The $500/mo target is therefore reached on Small and Pro alone.

See [`docs/PRICING.md`](docs/PRICING.md) (tiers, Stripe wiring, trial logic, GST, pricing experiments) and the Stripe products in M1 issue #1.
