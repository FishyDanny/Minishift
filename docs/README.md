# Minishift — Documentation

> Start here. This index maps the Minishift doc set and tells you which doc to read for what.
> The project front door is [`../README.md`](../README.md) (what it is, quick start, run tests). This folder is the deeper reference for product, engineering, sales, and onboarding.

Minishift is a B2B SaaS for Australian small businesses with shift workers. It starts as a **roster/shift-management** product and grows into a full **workforce platform** via two modules: **HR** (onboarding/offboarding + policies) and **Monitor** (consent-based activity monitoring for remote staff). Revenue target: AU$500/mo (a side-business, not venture-scale).

## The doc set at a glance

| Doc                                            | What it answers                                                                      | Audience                                |
| ---------------------------------------------- | ------------------------------------------------------------------------------------ | --------------------------------------- |
| [`PRODUCT_OVERVIEW.md`](./PRODUCT_OVERVIEW.md) | What is Minishift, who's it for, what does it cost, why now?                         | Everyone — read first                   |
| [`ROADMAP.md`](../ROADMAP.md)                  | What gets built, in what order, and why (M1–M4)?                                     | Product, engineering, founder           |
| [`FEATURES.md`](./FEATURES.md)                 | Every feature, what it does, who it's for, build status, tracking issue?             | Product, engineering, sales             |
| [`ARCHITECTURE.md`](./ARCHITECTURE.md)         | How is it built — components, data model, auth, deploy, security?                    | Engineering                             |
| [`USER_FLOWS.md`](./USER_FLOWS.md)             | How does each persona move through the product, end to end?                          | Product, engineering, QA                |
| [`GTM.md`](./GTM.md)                           | How do we reach customers, convert them, and keep them?                              | Founder, sales, support                 |
| [`PRICING.md`](./PRICING.md)                   | What are the tiers, how is Stripe wired, how do trials/tax work, is the price right? | Engineering (billing), product, finance |
| [`HR_MODULE.md`](./HR_MODULE.md)               | What exactly does the HR module (M3) build?                                          | Engineering                             |
| [`MONITOR_MODULE.md`](./MONITOR_MODULE.md)     | What exactly does the Monitor module (M4) build?                                     | Engineering                             |
| [`HARDENING.md`](./HARDENING.md)               | What to harden before GA + M3/M4 build order & gating                                | Engineering, founder                    |
| [`ALERTS.md`](./ALERTS.md)                     | Which alerts to set up (readiness, error rate, Stripe webhooks), draft definitions   | Engineering, founder                    |

## Reading paths

**"I'm new — what is this?"**
→ [`PRODUCT_OVERVIEW.md`](./PRODUCT_OVERVIEW.md), then [`ROADMAP.md`](../ROADMAP.md).

**"I'm an engineer joining the team."**
→ [`ARCHITECTURE.md`](./ARCHITECTURE.md) → [`FEATURES.md`](./FEATURES.md) → [`USER_FLOWS.md`](./USER_FLOWS.md). Then the module you're working on ([`HR_MODULE.md`](./HR_MODULE.md) or [`MONITOR_MODULE.md`](./MONITOR_MODULE.md)). Setup/commands are in [`../README.md`](../README.md) and [`../CONTRIBUTING.md`](../CONTRIBUTING.md).

**"I'm building M1 (billing)."**
→ [`ROADMAP.md`](../ROADMAP.md) M1 → [`ARCHITECTURE.md`](./ARCHITECTURE.md) §6 (billing) → [`PRICING.md`](./PRICING.md) §3–§5 (Stripe setup + wiring) → [`USER_FLOWS.md`](./USER_FLOWS.md) §2.9–2.10 (checkout/portal flows).

**"I'm doing sales / marketing / GTM."**
→ [`PRODUCT_OVERVIEW.md`](./PRODUCT_OVERVIEW.md) §2 (ICP) + §5 (pricing math) → [`GTM.md`](./GTM.md) → [`PRICING.md`](./PRICING.md) §7 (experiments) → [`FEATURES.md`](./FEATURES.md) (what to sell).

**"I'm planning the next module."**
→ [`ROADMAP.md`](../ROADMAP.md) (sequencing) → the module spec ([`HR_MODULE.md`](./HR_MODULE.md) / [`MONITOR_MODULE.md`](./MONITOR_MODULE.md)) → [`HARDENING.md`](./HARDENING.md) §5–§6 (build order & gating) → [`ARCHITECTURE.md`](./ARCHITECTURE.md) §2 (data model) + §7 (monitor arch).

**"I'm preparing for general availability."**
→ [`HARDENING.md`](./HARDENING.md) (security, tax, ops, observability) → [`ARCHITECTURE.md`](./ARCHITECTURE.md) §9 (security) → [`PRICING.md`](./PRICING.md) (GST/tax).

## Status legend (used across docs)

| Symbol | Meaning                                                                             |
| ------ | ----------------------------------------------------------------------------------- |
| ✅     | Built — shipped and in use today                                                    |
| ✅ M1  | Billing/SaaS MVP — built                                                            |
| ✅ M3  | HR module — built                                                                   |
| ✅ M4  | Monitor module — built (backend + UI; consent-first, shift-bounded)                 |
| 🚫 M4  | Monitor desktop agent / live capture — legally-blocked, out-of-scope for this build |

Module milestones are defined in [`ROADMAP.md`](../ROADMAP.md).

## Related (repo root)

- [`../README.md`](../README.md) — project front door, quick start, run tests, repo layout.
- [`../CONTRIBUTING.md`](../CONTRIBUTING.md) — dev setup, `make` commands, branch/PR conventions, where issues live.
- [`../db/init.sql`](../db/init.sql) + [`../db/migrations/`](../db/migrations/) — DB schema (core: `db/init.sql`; `002_subscriptions.sql`, `003_hr.sql`, `004_monitor.sql` all built).
- [`../.env.example`](../.env.example) — current env vars (`DATABASE_URL`/`REDIS_URL`/`JWT_SECRET` + Stripe + `APP_URL`; no `SUPABASE_*` vars).

_Keep this index current when docs are added or restructured. The "Related docs" sections in each doc link back here._
