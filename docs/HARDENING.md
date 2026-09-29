# Minishift — Pre-GA Hardening & Recommendations

> Concrete recommendations to close before/around general availability, plus
> M3/M4 sequencing notes. M1 (billing) is built; M2 is distribution;
> M3 (HR) and M4 (Monitor) are planned. See [`ROADMAP.md`](../ROADMAP.md) for
> milestone context and [`ARCHITECTURE.md`](./ARCHITECTURE.md) §9 for the
> security section this extends.

## 1. Security hardening (do before accepting real customer data)

- **Security headers — add `helmet`.** No security-headers middleware exists today. Add `helmet()` near the top of `server/src/app.ts` (after `cors`). Low effort, high value.
- **Centralized error handler.** `server/src/middleware/error.middleware.ts` is a stub. Add a real handler that normalizes the `{ success, error, details }` envelope, logs with a request id, and strips internals in production. Add a tiny `asyncHandler` wrapper so controller `throw`s reach it instead of Express's default 500.
- **Structured logger.** `server/src/utils/logger.ts` is a stub. Add `pino` (low overhead, JSON) with a request-id middleware. Replace ad-hoc `console.error` in controllers with the logger.
- **Rate limiting on auth.** No rate limit on `/auth/login` or `/auth/register` today — brute-force and signup-abuse exposure. Add `express-rate-limit` on those two routes (e.g. 10 login attempts / 10 min / IP).
- **CSRF.** Auth is via HttpOnly cookie (`sb-access-token`, `sameSite=lax`). `sameSite=lax` mitigates most CSRF, but state-changing endpoints should also reject non-`Content-Type: application/json`/same-origin requests, or add a double-submit CSRF token. Decide and document.
- **Per-user RLS as defence-in-depth.** Today tenancy is enforced in app SQL (no RLS). This is correct but a missing `company_id` filter leaks cross-tenant data. Mitigations in place (scoping in the data-access layer + cross-tenant integration tests). Recommendation: before GA, add Postgres RLS policies keyed to a session role that carries `company_id`, as defence-in-depth on top of app scoping — not a replacement for it. Track as a hardening issue.
- **Dependency audit (done, #91).** `npm audit fix` (no `--force`) was run in `server/`, the root and `client/` on 30 September 2026; only lockfiles changed. CI's `audit` job now fails on a high or critical advisory in the production dependencies of `server/`, the root and `shared/`, which all report none.
  - **Recorded exception, client:** the 14 remaining highs in `client/` all sit inside `react-scripts` 5 (svgo, nth-check, css-select, postcss 7, workbox, rollup-plugin-terser, serialize-javascript, and underscore via bfj/jsonpath). They are build tooling: none of it ships in the JavaScript browsers download. The only fix npm offers is a breaking change of `react-scripts`. The client step therefore fails on critical only (there are none today). Lift it to `high` when the client moves off Create React App (for example to Vite).
- **Backups.** Postgres data lives in a Docker named volume locally; production must have automated backups (pg_dump or managed-DB snapshots) with tested restore. Add a backup runbook before onboarding real companies.

## 2. Billing / tax

- **GST.** Prices in `docs/PRICING.md` are AUD. Determine whether GST (10%) applies to AU customers and whether to show tax-inclusive or tax-exclusive prices. Stripe Tax can automate; configure the tax behaviour in the Stripe dashboard and set `automatic_tax` on Checkout sessions if used. Document the decision in `docs/PRICING.md`.
- **Invoice/receipt URLs.** The Stripe Billing Portal surfaces invoices; verify the portal configuration exposes them to the admin. No additional work if the portal is enabled.
- **Dunning.** Stripe handles `past_due` retries; our gate treats `past_due` as active (grace) and only blocks on `canceled`/`unpaid`/`incomplete`. Confirm the Stripe dunning settings (retry count, grace) match how long we want to keep a lapsed customer's access.

## 3. Operations / compliance

- **SSL/TLS.** Production must terminate HTTPS (the container host / reverse proxy). The cookie is marked `secure` only when `NODE_ENV === 'production'`; ensure production runs with `NODE_ENV=production` and TLS in front.
- **Data residency.** For AU customers, run Postgres + Redis in an AU region (Sydney). If using a managed Postgres/Redis, select the Sydney region.
- **Secrets.** `JWT_SECRET` and Stripe keys must be injected via the host secret store, not committed. Rotate `JWT_SECRET` on a schedule (rotation invalidates sessions — acceptable, document it).
- **License.** Choose and add a `LICENSE` file (the repo currently has none noted). For a closed-source commercial SaaS, an "All rights reserved" / proprietary notice is typical; pick an explicit stance and add it. _(Legal/contract topics deferred per the user.)_

## 4. Observability (before GA)

- `/health` and `/readyz` already exist. Add a `/healthz`-style uptime monitor in the host and alert on `readyz` returning 503.
- Add request logging + an error-rate alert.
- Add Stripe webhook failure alerting (any non-200 response from `/billing/webhook` over time).

## 5. M3 (HR) sequencing

M3 extends existing `profiles` + invite-code join and is the lower-risk upsell. The schema is scaffolded in `db/migrations/003_hr.sql`. Recommended build order:

1. Apply `003_hr.sql`; add `profile_extensions` population on register/invite-accept.
2. Policies CRUD (versioned) + `policy_acknowledgements` — the foundation everything else references.
3. Onboarding pipeline: `onboarding_tasks` seeded from a company template on invite-accept; doc upload (`employee_documents`, needs the storage layer from §6).
4. Offboarding pipeline + access revocation (deactivate profile, invalidate Redis session).
5. Screenings tracking (status only — provider integration is out of scope for M3).
6. Manager HR dashboard + employee onboarding portal (client pages).
7. Gate all HR routes with `requireActiveSubscription` + `requirePlan('pro')` + `requireRole(Role.Admin)` (policies) / appropriate roles.

**Gate:** Pro plan. Add a `requirePlan('pro')` middleware alongside `requireActiveSubscription`.

## 6. M4 (Monitor) sequencing + blocking compliance

M4 is the heaviest build and the Premium differentiator. The schema is scaffolded in `db/migrations/004_monitor.sql`. **Do not start capture work until the legal review is complete** — see `docs/MONITOR_MODULE.md` and `ROADMAP.md` IP & legal boundaries.

1. Legal review (blocking): consent wording, notification, retention limits, data export/delete — Privacy Act 1988 (APPs 3, 5, 11, 13) + state Surveillance Devices Acts.
2. `monitor_consents` + agent-token issuance (`monitor-auth.service.ts`, tokens hashed at rest, rotation tied to consent revocation).
3. Backend ingest endpoints (`/api/monitor/ingest/*`, agent-token only, rate-limited, consent-gated) + blocklist/flag matching.
4. Storage layer (TBD — local FS / S3 / hosted object store) for screenshots with `retention_until`.
5. Shift-aware capture contract: agent queries `ShiftService.getActiveShift`; off-shift = no capture.
6. Retention purge cron (`retention.service.ts`) + employee data export/delete.
7. Manager dashboard (time-boxed to shifts) + productivity rollups.
8. Desktop agent (`minishift-agent`, separate repo, Tauri) — consent UI, capture, encrypted upload.

**Gate:** Premium tier (~$129/mo) or a Pro add-on.

## 7. Open recommendation: storage layer

There is no storage layer today (no Supabase Storage). Both M3 (employee documents) and M4 (screenshots) need one. Recommendation: add a thin storage abstraction in `server/src/services/storage.service.ts` with two adapters — local filesystem (dev) and S3 (prod) — behind a common interface (`putObject`, `getObject`, `deleteObject`, `presignUpload`). Decide before M3 doc upload lands.
