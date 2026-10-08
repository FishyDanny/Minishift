# Minishift — Pre-GA Hardening & Recommendations

> Concrete recommendations to close before/around general availability, plus
> M3/M4 sequencing notes. M1 (billing) is built and switched off by free
> early access; M2 is distribution; M3 (HR) is built; M4 (Monitor) is built
> on the server side, with the desktop agent legally blocked. See [`ROADMAP.md`](../ROADMAP.md) for
> milestone context and [`ARCHITECTURE.md`](./ARCHITECTURE.md) §9 for the
> security section this extends.

## 1. Security hardening (do before accepting real customer data)

- **Security headers (done, #78).** `helmet()` runs first in the pipeline (`server/src/middleware/security.middleware.ts`, mounted in `server/src/app.ts`). Details in [`ARCHITECTURE.md`](./ARCHITECTURE.md) §9.
- **Centralised error handler (done, #80).** `server/src/middleware/error.middleware.ts` has `asyncHandler`, a JSON `notFoundHandler` and an `errorHandler` that returns the `{ success, error, requestId }` envelope and hides internals in production.
- **Structured logger (done, #80).** `server/src/utils/logger.ts` is `pino` with redaction, and `pino-http` in `server/src/middleware/logging.middleware.ts` assigns a request id. Still to do: about 29 ad-hoc `console.error` calls remain in `server/src/controllers/`; move them to the logger.
- **Rate limiting on auth (done, #78).** `express-rate-limit` on `/auth/login` and `/auth/register` (`authRateLimiter`, default 10 attempts per 10 minutes per address). `TRUST_PROXY` must match the real hop count in production, or the limit keys on the proxy's address.
- **General API rate limiting (done, October 2026).** CodeQL's `js/missing-rate-limiting` found every authenticated route unlimited. `apiRateLimiter` now covers everything after `/health`, including `/readyz`: 600 requests a minute per address by default (`API_RATE_LIMIT_MAX`, `API_RATE_LIMIT_WINDOW_MS`). It depends on `TRUST_PROXY` the same way. If it ever trips for a real venue (many staff behind one address), raise `API_RATE_LIMIT_MAX` in `.env.prod`.
- **CSRF (decided, #78).** Same-origin enforcement, no token: `enforceSameOrigin` refuses a state-changing request carrying a foreign `Origin`, on top of the `SameSite=Lax` HttpOnly cookie. The reasoning is in [`ARCHITECTURE.md`](./ARCHITECTURE.md) §9.
- **RLS as defence-in-depth (policies added, not yet active, #89).** Tenancy is enforced in app SQL, so a query that forgets its `company_id` filter would leak another company's data. Migration `db/migrations/016_tenant_rls.sql` adds the same rule inside Postgres:
  - a `tenant_isolation` policy on all 28 tables that have `company_id`, plus `companies`;
  - `app_current_company_id()`, which reads the transaction-local setting `app.company_id`. Unset matches nothing, and a value that is not a uuid is an error;
  - a `NOLOGIN` role, `minishift_tenant`, with no superuser and no RLS bypass.

  **It changes nothing for the app today.** The app connects as the tables' owner, which is also the superuser on the Pi. Both bypass RLS, and `FORCE` is not set.

  **Proof.** `server/tests/db/tenant-rls.test.ts` runs against real Postgres in CI's "Tenant RLS (Postgres)" job. Under the tenant role, a query with no `company_id` filter sees only the current company, and another company's rows cannot be fetched by id, inserted, updated, deleted or moved into. It also shows the owner is unaffected, that the setting dies with its transaction on a pooled connection, and that `db/rollback/016_tenant_rls.sql` reverses the migration and the runner then reapplies it. On 4 October 2026 the migration was also applied, rolled back and reapplied on a local production-build database with data, and the click-through and axe stayed clean with it on.

  **Activation, a separate change for the owner to schedule:**
  1. Revoke what RLS cannot police. `init.sql` grants `ALL` on its tables and the schema to `PUBLIC`, which includes `TRUNCATE` (which ignores RLS), `TRIGGER`, `REFERENCES` and `CREATE`. Add a migration: `REVOKE TRUNCATE, TRIGGER, REFERENCES ON ALL TABLES IN SCHEMA public FROM PUBLIC; REVOKE CREATE ON SCHEMA public FROM PUBLIC;`. Check first that nothing else connects using those grants.
  2. If the app's database user is not a superuser, `GRANT minishift_tenant TO <app user>` so it can switch to that role.
  3. In the data layer, run each request's queries on one pooled client inside `BEGIN; SET LOCAL ROLE minishift_tenant; SELECT set_config('app.company_id', $1, true); ... COMMIT`. AsyncLocalStorage can carry the client, since services call `pool.query` directly today. Never use a session-level `SET`: pooled connections serve other companies next.
  4. Keep the deliberately cross-tenant paths on the owner role, and keep each one narrow:
     - sign-in and registration (look up `profiles` by email, redeem `codes`, create the company)
     - API-key auth (`api_keys` by hash)
     - the calendar feed's token lookup (`calendar_feed_tokens` by hash; it finds the company from the secret, and everything after it is scoped to that company)
     - the Stripe webhook (`subscription_events`, companies by customer)
     - Monitor agent-token auth
     - the retention purge (Monitor's; the shift audit trail's daily purge of `shift_audit_events`, which sets `minishift.audit_purge` in its transaction and is the only deleter the table's guard lets through; and the notifications centre's daily purge of `notifications` past `NOTIFICATION_RETENTION_DAYS`)
     - the demo seed and migrations
  5. Keep the app-level filters, since RLS is the second layer, not a replacement. Turn it on one area at a time, and re-run the tenancy integration tests and `scripts/probe-tenancy.sh`.

  **Backups once 016 is applied.** `pg_dump` output includes `GRANT ... TO minishift_tenant` (39 lines in a schema-only dump), but roles are cluster-wide and are not dumped. Restoring into a fresh cluster then reports `role "minishift_tenant" does not exist` once per line; the tables, data and policies still restore. To avoid that, run `CREATE ROLE minishift_tenant NOLOGIN NOSUPERUSER NOBYPASSRLS NOINHERIT;` before the restore (the same role 016 creates; the nightly dumps and every pre-deploy dump taken since 016 need it, as the 8 and 9 October 2026 restore rehearsals on the Pi confirmed). Or dump with `--no-acl`, then run `db/migrations/016_tenant_rls.sql` by hand after the restore; it is idempotent. The boot runner will not do it, because the dump carries the `schema_migrations` row. Keep this in mind for the MS-3 dump and the #81 restore test.

- **Dependency audit (done, #91).** `npm audit fix` (no `--force`) was run in `server/`, the root and `client/` on 30 September 2026; only lockfiles changed. CI's `audit` job now fails on a high or critical advisory in the production dependencies of `server/`, the root and `shared/`, which all report none.
  - **Client exception lifted (MS-7, October 2026).** The client step used to fail on critical only, because every high in `client/` sat inside `react-scripts` 5's build tooling. The client now builds with Vite and tests with Vitest, with all tooling in `devDependencies`, so the step fails on high like the others. `npm audit` over the whole client tree (dev included) went from 73 findings (64 high) to 2 moderate, both react-router below 7.18; see [`DEPENDENCY-PLAN.md`](./DEPENDENCY-PLAN.md).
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

Draft definitions for all three alerts below are in [`ALERTS.md`](./ALERTS.md), ready for whichever monitoring service the owner picks. None is live yet.

- `/health` and `/readyz` already exist. Add an uptime monitor and alert on `/readyz` not answering `"status":"ready"`. The site probably cannot reach it as deployed. The backend has no `/api/readyz`, and a bare `/readyz` gets the SPA's `index.html` with a 200 unless the Pi overlay (not in this repo) routes it. `ALERTS.md` gives a one-request check and the options.
- Request logging is done (#80, pino-http). Add an error-rate alert on it, which needs a log shipper on the Pi.
- Add Stripe webhook failure alerting (any non-200 from `/api/billing/webhook` over time). It stays dormant until billing is on.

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
