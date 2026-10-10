# Minishift: rules for agents

Minishift is a rostering SaaS: an Express API in `server/`, a React client in `client/`, Postgres, and Redis for sessions, deployed to the Pi through a cloudflared tunnel (`docs/DEPLOY.md`). Read `docs/ARCHITECTURE.md` for the structure and `docs/HARDENING.md` for tenancy before changing data access.

## Who can do what

Read this before changing auth, a route, a query or a migration, and update it in the same change. Checked against the code at `19255fc` on 10 October 2026.

**Roles.** There are four: `employee`, `team_leader`, `manager` and `admin`, defined in `shared/types/user.types.ts`, with the hierarchy in `server/src/utils/roles.ts`. There is no owner or platform role: the "owner" is the admin who registered the company, and an admin can't be demoted.

**Identity and tenant.**

- The session token (cookie `sb-access-token`, or a Bearer token) is verified, and its `jti` must exist in Redis.
- The role and `company_id` are then loaded from `profiles`, never from the token's claims or the request.
- The tenant is `companyOf(req)` in `server/src/utils/tenant.ts`.
- A user, shift or document id in a request is a target, not an identity: it must pass `inCompany` or `allInCompany` (`server/src/data-access/tenancy.repository.ts`) before use, and a foreign id answers 404.

**Other callers.**

- API keys (`Bearer msk_...`) take their tenant from the key row. A key with no `scope_role` passes every `requireRole`, admin routes included, but is refused by session-only routers.
- The Monitor agent token works only when `MONITOR_ENABLED=true`.
- Calendar-feed address tokens can only read that feed.

| Action                                                                                                    | Employee | Team leader | Manager            | Admin |
| --------------------------------------------------------------------------------------------------------- | -------- | ----------- | ------------------ | ----- |
| Own shifts, open shifts, clock in and out, own timecards, notifications                                   | own      | own         | own                | own   |
| Offer, accept or bid on a shift or trade                                                                  | own      | own         | own                | own   |
| Roster-week read, receipts, why-unfilled                                                                  | no       | yes         | yes                | yes   |
| Create, assign and publish shifts and rosters; templates; the scheduler                                   | no       | no          | yes                | yes   |
| Approve or reject trades                                                                                  | no       | no          | yes                | yes   |
| List, edit, approve and export timecards                                                                  | no       | no          | yes, not their own | yes   |
| Reopen an approved timecard                                                                               | no       | no          | no                 | yes   |
| Staff list                                                                                                | no       | no          | yes                | yes   |
| HR profile, screenings, onboarding tasks, HR documents                                                    | own      | own         | yes                | yes   |
| Offboarding, violations, policy drafts and acknowledgement tracking                                       | no       | no          | yes                | yes   |
| Audit log read and export                                                                                 | no       | no          | yes                | yes   |
| Publish policies, org settings, change roles, invites, API keys, billing checkout and portal, sample data | no       | no          | no                 | yes   |

Gated routes also need an active subscription (402), unless billing is off or early access is on. Pay rates, leave and user deletion don't exist yet.

**Tenant isolation is app code only.** Migrations 016 to 021 define row-level security policies and the `minishift_tenant` role. The app connects as the tables' owner and never sets `app.company_id`, though, so the policies don't apply yet (`docs/HARDENING.md` has the steps to switch them on). Until then:

- every query filters on the session's `company_id`;
- every id from a request passes `inCompany` before use;
- a write checks ownership before it runs, never after.

**Known gaps found on 10 October 2026, not yet fixed:**

- Availability edit and delete check the company but not the owner or role, so any staff member can change or delete a colleague's availability (`server/src/controllers/availability.controller.ts`, `server/src/routes/availability.routes.ts`).
- `PATCH /hr/onboarding/:taskId` updates first and checks ownership afterwards, so another person's task is changed before the 403 is returned (`server/src/controllers/hr.controller.ts`).
- These are check-then-act without a transaction or constraint, so two requests at once can both succeed: invite redemption, shift assignment (no overlap constraint), trade approval, trade offers and responses, and onboarding checklist creation. Company registration's two inserts aren't in one transaction either.
- Register returns the raw database error, so a duplicate email leaks constraint text. Login answers an unknown email before bcrypt runs, so the timing differs.
- `/auth/logout` revokes only cookie sessions; a session used through a Bearer token stays live. Rate limits are per IP only.
- An API key with no `scope_role` has admin-level reach.

**Already protected:**

- clock-in, by a unique index;
- timecard decisions, by a conditional status in the update;
- bids, policy acknowledgements, notifications and calendar feeds, by constraints;
- password reset, by an atomic `GETDEL`;
- Stripe webhooks, by a unique event id, with the subscription re-fetched from Stripe each time.

**Stale docs.** `docs/ARCHITECTURE.md` and `docs/PRODUCT_OVERVIEW.md` say there is no row-level security, and the overview says team leaders approve trades (they don't). `docs/USER_FLOWS.md` uses `/users/`, but the mount is `/user`. Where they disagree, trust the code and this section.
