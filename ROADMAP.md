# Minishift Roadmap

> From rostering SaaS → full workforce management platform (rostering + HR + monitoring).
> Live issues are tracked in GitHub (milestones + labels). This file is the human-readable summary.

## Vision

Minishift starts as a **paid roster/shift-management SaaS** for AU small businesses (cafés, retail, gyms, clinics, hospo), then expands into HR and workforce monitoring — the two capabilities Danny's employer builds internally (Duo HR, Duo Trax), re-implemented here as clean-room Minishift-native modules.

**Revenue target:** AU$500/month. At $29/mo Small ≈ 17 customers; at $69/mo Pro ≈ 8 customers; with the Monitor add-on, fewer still.

## Milestones

### M1 — Ship Paid SaaS MVP  *(next)*
Billing, trial, paywall, marketing site, deploy. The revenue gate — start selling before building modules.
- Stripe subscriptions per company ($29 Small / $69 Pro, 14-day trial, no card)
- `requireActiveSubscription` gate on resource routes
- Separate Vite marketing + pricing site
- Deploy: Vercel (app + landing + serverless API) · Railway (Python scheduler) · Supabase (DB + Auth)
- Tests updated so the new gate doesn't break existing Jest/Cypress suites

### M2 — Distribution & Launch
The work that actually earns the $500.
- Cold outreach to AU small businesses (hospo/retail/clinics)
- Google Business Profile + local SEO
- Product Hunt + AU startup community launch
- Trial → paid conversion tracking

### M3 — HR Module *(Duo HR equivalent)*
Extends existing `profiles` + invite-code join. Natural, lower-effort upsell; unlocks the Pro tier's HR story.
- Policies (versioned) + acknowledgements
- Onboarding pipeline (tasks, doc collection, policy ack) tied to invite-code join
- Offboarding pipeline (exit checklist, access revocation, final pay)
- Enriched employee profiles (documents, certifications, emergency contact, history)
- Policy-violation flagging (consumes flags from Monitor + existing shift-compliance engine)
- Screenings tracking (background/reference check status)
- Manager HR dashboard + employee self-service onboarding portal
- **Gate:** Pro plan

### M4 — Monitor Module *(Duo Trax equivalent)*
Heaviest build (desktop agent + surveillance compliance). Premium differentiator.
- **Compliance-first (blocking):** consent, notification, data retention, employee data export/delete
- Desktop agent (Electron/Tauri): consent flow, screenshots, active-window/URL tracking, encrypted upload
- Backend ingest (auth'd, rate-limited) + blocklist/flagging rules + dashboard data API
- Manager monitoring dashboard (screenshots, activity timeline, flagged sites, productivity)
- Activity correlated to scheduled shifts via existing timecard service
- **Gate:** Pro add-on or new Premium tier (~$129/mo)

## Sequencing rationale

1. **M1 first** — without billing there's no business; ship and start learning from real trials.
2. **M2 in parallel with M3** — distribution is the bottleneck; build HR while outreach runs.
3. **M3 before M4** — HR extends existing data models and is a faster, less risky upsell.
4. **M4 last** — highest effort + legal sensitivity; do it once cash flow validates demand.

## IP & legal boundaries

- **IP:** Duo Trax / Duo HR are employer-internal. Minishift modules are clean-room equivalents from the functional description — no copied code, schemas, or proprietary rules.
- **Monitor legal:** Employee screenshot + URL monitoring is regulated in Australia (Privacy Act 1988; state Surveillance Devices Acts). Consent, notification, and data retention are blocking requirements, tracked as first-class issues in M4.

## Pricing model

| Tier | Price (AUD/mo) | Includes |
|------|----------------|----------|
| Trial | Free, 14 days, no card | Full Small feature set |
| Small | $29 | Rostering, ≤25 staff |
| Pro | $69 | Rostering + HR module, ≤100 staff, reporting |
| Premium *(planned)* | ~$129 | Pro + Monitor add-on |

See `docs/PRICING.md` *(to be created)* and the Stripe products in M1 issue #1.