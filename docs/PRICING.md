# Minishift — Pricing & Billing

> **Note, 1 October 2026: free early access.** Billing is not set up, so
> Minishift is offered as a free early access build: nothing to pay, no card
> to enter, every feature included. No prices, tiers or trial appear in the
> product or on the marketing site. `EARLY_ACCESS` in
> [`shared/types/plans.ts`](../shared/types/plans.ts) lifts every
> payment-only limit; the tiers below and the Stripe wiring are kept, unused,
> as the plan for if and when payments are switched on. The rest of this
> document is that earlier plan and has not been rewritten.

> How Minishift is priced, how Stripe is wired, how trials and the paywall work, and how we learn whether the price is right.
> Audience: engineering (M1 billing build), product (pricing decisions), and finance (GST/tax).
> Source of truth for tier definitions; the build contract lives in [`ARCHITECTURE.md`](./ARCHITECTURE.md) §6 and [`USER_FLOWS.md`](./USER_FLOWS.md) §2.9–2.10.

This doc is the replacement for the `docs/PRICING.md` placeholder referenced in [`ROADMAP.md`](../ROADMAP.md) and [`PRODUCT_OVERVIEW.md`](./PRODUCT_OVERVIEW.md). Billing ships in **M1** (see [`ROADMAP.md`](../ROADMAP.md)).

---

## 1. Tiers

Pricing is in **AUD**, billed **monthly per company** (not per seat), sized for AU small businesses. A 14-day free trial requires no card and unlocks the full Small feature set.

| Tier      |           Price (AUD/mo) | Staff cap | Rostering | HR  | Reporting | Target customer                      |
| --------- | -----------------------: | --------: | :-------: | :-: | :-------: | ------------------------------------ |
| **Trial** | Free · 14 days · no card |         — |  ✅ Full  |  —  |     —     | Anyone evaluating                    |
| **Small** |                      $29 |      ≤ 25 |  ✅ Full  |  —  |     —     | Cafés, small clinics, boutiques      |
| **Pro**   |                      $69 |     ≤ 100 |  ✅ Full  | ✅  |    ✅     | Restaurants, gyms, multi-role retail |

> **There is no Premium tier and no Monitor column.** Both were removed in #90.
> The Monitor module is built, but its live-capture agent cannot ship without
> Privacy Act 1988 / Surveillance Devices Act sign-off ([`ROADMAP.md`](../ROADMAP.md) M4),
> and a tier that cannot legally ship must not appear on a price list — not even
> as "coming soon". Small and Pro are the entire commercial offer until that
> changes. The code and schema are untouched.

### Feature → tier mapping

| Feature                                   | Trial | Small | Pro |
| ----------------------------------------- | :---: | :---: | :-: |
| Auto-scheduler (OR-Tools)                 |  ✅   |  ✅   | ✅  |
| Shift trading marketplace                 |  ✅   |  ✅   | ✅  |
| Shift bidding (single + bulk)             |  ✅   |  ✅   | ✅  |
| Availability + repeat patterns            |  ✅   |  ✅   | ✅  |
| Roster/shift templates                    |  ✅   |  ✅   | ✅  |
| Compliance engine (12h / 152h / 10h rest) |  ✅   |  ✅   | ✅  |
| Calendar (1/3/7/30 day)                   |  ✅   |  ✅   | ✅  |
| Invite-code onboarding                    |  ✅   |  ✅   | ✅  |
| HR — policies + acknowledgements          |   —   |   —   | ✅  |
| HR — onboarding/offboarding pipelines     |   —   |   —   | ✅  |
| HR — enriched profiles + screenings       |   —   |   —   | ✅  |
| Reporting dashboard                       |   —   |   —   | ✅  |
| Stripe self-serve portal                  |   —   |  ✅   | ✅  |

Trial deliberately mirrors **Small**, not Pro — the upgrade story is "add HR + reporting", and we want a reason to move people to Pro. The rostering core is the whole trial experience.

### Staff caps

Caps are **soft-enforced in app code**, not at the Stripe level (Stripe prices are flat per-company, not per-seat). Enforcement:

- On `companies.plan = 'small'`, `/users/get-employees` and invite-code generation refuse when the company has ≥ 25 active profiles.
- On `companies.plan = 'pro'`, the same gate applies at 100.
- Trial has no cap (mirrors Small, ≤25 implied; a trial that exceeds 25 is a strong upgrade signal — surface it in the trial banner).

A `staff_count_cache` on the `companies` row (maintained by a profile trigger) avoids counting profiles on every request.

---

## 2. The AU$500/mo target

This is a **side-business** target, not a venture-scale outcome. The tiers are sized so the target is reachable with a modest customer count. See [`PRODUCT_OVERVIEW.md`](./PRODUCT_OVERVIEW.md) §5 for the narrative.

| Mix             | Customers |                           MRR |
| --------------- | --------- | ----------------------------: |
| All Small @ $29 | ~17       |                          $493 |
| All Pro @ $69   | ~8        |                          $552 |
| 6 Small + 4 Pro | 10        | $438 → one more Pro clears it |
| 8 Pro + 2 Small | 10        |                          $610 |

**Operating assumption:** distribution (M2) is the bottleneck, not pricing. Re-assess pricing/positioning after **20 trials** (see §7).

The mixes above used to lean on a Premium tier to reduce the customer count needed. That crutch is gone: **the $500 target has to be reached on Small and Pro alone**, which means roughly 8-10 paying customers rather than 6. Sizing the goal against a tier that cannot legally ship was flattering the plan.

---

## 3. Stripe setup (one-time, M1)

Created in the Stripe dashboard, recorded as env vars. Tracked in M1 issue #1.

| Stripe object                   | Name                       | Env var                 | Used by          |
| ------------------------------- | -------------------------- | ----------------------- | ---------------- |
| Product                         | `Minishift Small`          | —                       | container only   |
| Price (recurring, monthly, AUD) | `Small — $29/mo`           | `STRIPE_SMALL_PRICE_ID` | checkout         |
| Product                         | `Minishift Pro`            | —                       | container only   |
| Price (recurring, monthly, AUD) | `Pro — $69/mo`             | `STRIPE_PRO_PRICE_ID`   | checkout         |
| Webhook endpoint                | app `/api/billing/webhook` | `STRIPE_WEBHOOK_SECRET` | signature verify |

- **Webhook host — point Stripe at the backend directly, not at Vercel.** The
  frontend is on Vercel and proxies `/api/*` through to the self-hosted backend
  (`docs/DEPLOY.md` §2.1), which is right for the browser and wrong for Stripe.
  Signature verification hashes the **exact raw bytes** of the request body
  (`app.ts` captures `rawBody` in the `express.json` verify hook), so any
  intermediary that re-encodes or re-chunks the body invalidates the signature
  and every event fails to verify. Stripe is a server, not a browser, and has no
  cookie or origin to keep first-party — the reason the proxy exists does not
  apply to it. Use `https://<backend-host>/api/billing/webhook`.
- **`APP_URL` and the webhook host are different machines.** `APP_URL` is the
  **Vercel** origin, because it builds the checkout `success_url` and
  `cancel_url` that a customer's browser is redirected back to. The webhook URL
  is the **backend** host. Setting both to the same value is the easy mistake:
  point them at Vercel and webhooks break, point them at the backend and
  customers land on a bare API host after paying.
- **Currency:** AUD. ✅ Already correct — account `acct_1TzGjVFshiXRQtCB` is
  country **Australia** (permanent, set at creation) with default currency
  **AUD**. Prices are created in AUD.
- **Statement descriptor — the product name, not the entity name.** The business
  trades as **Campsite Studios** and that is the supplier on invoices, but
  customers buy **Minishift** and will not recognise `CAMPSITE STUDIOS` on a card
  statement. Unrecognised descriptors are a standard source of chargebacks, and a
  dispute costs the fee plus the revenue. Set the descriptor so `MINISHIFT` is
  what appears — either as the descriptor itself or as the dynamic suffix on a
  `CAMPSITE*` prefix. Decide once and record it here; it is invisible until it
  isn't. See `docs/ABN_APPLICATION.md` §4 for the naming decision.
- **Tax:** see §6. Enable Stripe Tax on the account so invoices compute AU GST once turnover approaches the AU$75k/yr GST registration threshold (decision, §6).
- **Premium (M4):** do **not** create the product or price. It is created if and when the Monitor sign-off lands; until then there is no Premium on any surface (#90).
- **Customer email:** Stripe customer email should mirror the admin's `profiles.email` for portal/receipt alignment.

### Env vars (`.env.example` additions, M1)

```
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
STRIPE_SMALL_PRICE_ID=
STRIPE_PRO_PRICE_ID=
# STRIPE_PREMIUM_PRICE_ID   # M4 only -- unset. No Premium tier is offered (#90).
APP_URL=                # checkout success_url / cancel_url origin
```

Existing (unchanged): `DATABASE_URL` (or `POSTGRES_USER/PASSWORD/HOST/PORT/DB`), `REDIS_URL`, `JWT_SECRET`, `PORT`, `NODE_ENV`, `CORS_ORIGIN`, `SCHEDULER_URL`, `REACT_APP_BACKEND_URL`. There are **no** `SUPABASE_*` vars.

---

## 4. Billing wiring

All of this is built in M1. Source: [`ARCHITECTURE.md`](./ARCHITECTURE.md) §6 and [`USER_FLOWS.md`](./USER_FLOWS.md) §2.9–2.10.

### Backend

| Path                        | File                       | Auth                                    | Purpose                                                         |
| --------------------------- | -------------------------- | --------------------------------------- | --------------------------------------------------------------- |
| `POST /billing/checkout`    | `routes/billing.routes.ts` | `requireAuth` + admin                   | Create Stripe Checkout session for Small/Pro price              |
| `POST /billing/portal`      | `routes/billing.routes.ts` | `requireAuth` + admin                   | Create Stripe Billing Portal session                            |
| `GET /billing/subscription` | `routes/billing.routes.ts` | `requireAuth`                           | Return current `plan` + `subscription_status` + trial days left |
| `POST /billing/webhook`     | `routes/billing.routes.ts` | **none** (raw body, signature verified) | Stripe → app event source                                       |

- `services/stripe.service.ts` — `createCheckoutSession`, `createPortalSession`, `getCompanySubscription`, `isPlanActive`, `handleStripeEvent`.
- `middleware/subscription.middleware.ts` — `requireActiveSubscription`: reads the `companies` row via `req.user.company_id`; passes if `plan` is NULL (grandfathered/active), `plan='trial' AND trial_ends_at > now()`, or `plan IN ('small','pro') AND subscription_status='active'`; else `402` with `{ redirect: '/billing' }`. Short-circuits to active when `STRIPE_SECRET_KEY` is unset (dev/test).
- The webhook route takes the **raw body** (captured via the `express.json()` `verify` hook on `/billing/webhook`) so the Stripe signature verifies. It has **no auth middleware**.

### Client

- `client/src/api/billing.api.ts` — axios wrappers for the four endpoints.
- `client/src/pages/Billing.tsx` — current plan, trial days remaining, Upgrade (Small/Pro), Manage (portal).
- `client/src/components/TrialBanner.tsx` — persistent banner, days-left + Upgrade CTA; hidden when paid.
- Axios **402 interceptor** → redirect to `/billing`.

### Schema (`db/migrations/002_subscriptions.sql`, M1, built)

Adds to `companies`: `stripe_customer_id text`, `plan text CHECK (plan IN ('trial','small','pro','premium','canceled'))`, `trial_ends_at timestamptz`, `subscription_status text`. New `subscription_events` table: `event_id text UNIQUE` (Stripe idempotency), `company_id uuid`, `payload jsonb`, `created_at timestamptz`.

---

## 5. Trial logic

1. On `POST /auth/register` with `companyName`, the `companies` row is created with `plan = 'trial'`, `trial_ends_at = now() + interval '14 days'`, `subscription_status = 'trialing'`.
2. Invite-code joiners inherit the company's plan — **no change** to the invite-code branch.
3. `requireActiveSubscription` treats `plan='trial' AND trial_ends_at > now()` as active (full Small feature set).
4. On trial expiry, resource routes return `402 { redirect: '/billing' }`; `/auth` and `/billing` stay reachable so the owner can log in and pay.
5. **No card up front.** Card is collected at checkout, triggered by the trial banner / 402 paywall.
6. A trial-expiry **email** is sent 3 days before expiry and on expiry (M2 instrumentation, see [`GTM.md`](./GTM.md) §6).
7. **One trial per company.** Enforced by a `companies.trial_started_at` timestamp; a second signup with the same company name does not grant a second trial (the admin of the existing company must invite the new owner).

---

## 6. Tax (AU GST)

- **Registration threshold:** AU$75k/yr GST turnover. At the AU$500/mo target ($6k/yr) we are well below; GST registration is **not required** initially. Reassess annually.
- **While unregistered:** prices are quoted as "GST not applicable" and Stripe invoices are marked tax-exclusive/zero. No GST line on checkout.
- **When registered:** enable **Stripe Tax**, set the tax code to `au-gst`, and set prices to be **tax-inclusive** at $29 / $69 / $129 (so the advertised price doesn't jump when GST turns on). Stripe computes the GST line on each invoice.
- **Decision log:** record the registration date and the price-inclusive switch in a `docs/PRICING.md` changelog entry so the historical math in §2 stays interpretable.
- **Invoicing:** Stripe generates invoices/receipts in the customer portal; Minishift stores no invoice PDFs, only `subscription_events` webhook logs.

> Net: do nothing on tax for M1. Flip the switch (Stripe Tax + tax-inclusive prices) the day GST registration is required. Avoid billing customers incorrectly in the interim by keeping prices clearly tax-exclusive while unregistered.

---

## 7. Pricing experimentation

The §2 math assumes $29/$69/$129 are right. They are not validated. Treat pricing as a learning loop, not a fixed decision.

### Instrumentation (built in M1/M2)

| Signal                    | Source                                                                                  | Cadence |
| ------------------------- | --------------------------------------------------------------------------------------- | ------- |
| Trial signups             | `companies` rows with `plan='trial'`                                                    | weekly  |
| Trial → paid conversion % | `plan` transition trial→small/pro within 14d                                            | monthly |
| Which tier converts       | `subscription_events` checkout price IDs                                                | monthly |
| Trial drop-off point      | first action timestamps in trial (signup → first roster → first publish → invite staff) | monthly |
| Churn / downgrade         | `customer.subscription.deleted` + `subscription.updated` events                         | monthly |
| MRR + ARPU                | `companies` active plans                                                                | monthly |

Track in a simple dashboard (spreadsheet or a `/admin/metrics` view) — no BI tool needed at this scale.

### Experiments, in priority order

1. ~~**Price-anchoring on the pricing page** by showing Premium as "coming soon".~~ **Dropped (#90).** The anchor was a tier that cannot legally ship; running the experiment would mean advertising it. If Pro needs an anchor later, build one out of annual billing or a seat band, not Monitor.
2. **Annual discount.** Offer 2 months free on annual (~17% off). Goal: lock in revenue and reduce winter-churn (see [`GTM.md`](./GTM.md) §7). Gate behind a second Stripe price ID per tier.
3. **Tier rename / reframe** if Pro conversion is low — e.g. frame Pro as "Teams" with HR as the hook, not a separate "HR module".
4. **Small price point test** — if trial→Small conversion is low at $29, test $19 for 40 trials to find the elasticity. Don't drop below a price where 17 customers can't clear $500.
5. **Premium add-on price** — deferred indefinitely. Not an experiment until Monitor has legal sign-off; see M4 in [`ROADMAP.md`](../ROADMAP.md).

**Rule:** change one variable per experiment, run on ≥ 40 trials, record the hypothesis + result in the changelog below. Stop experimenting once a stable mix clears $500/mo for two consecutive months.

### Re-assessment gate

Re-evaluate pricing/positioning after **20 trials** (per [`PRODUCT_OVERVIEW.md`](./PRODUCT_OVERVIEW.md) §5). At 20 trials with < 10% trial→paid conversion, the problem is positioning/value, not price — go to [`GTM.md`](./GTM.md) §1 (ICP) before touching the price.

---

## 8. Annual billing & retention levers

- **Annual plan** (M2 follow-on): second Stripe price per tier (`STRIPE_SMALL_ANNUAL_PRICE_ID`, etc.), ~2 months free. Surfaced on `/billing` and the pricing page as "Save ~17%".
- **Pause instead of cancel:** a seasonal business shouldn't have to churn. Stripe supports pausing subscriptions; expose a "Pause for a season" path in the portal CTA so a quiet café returns in spring rather than leaving.
- **Downsell:** Pro → Small downgrade stays self-serve (no email-to-cancel friction), keeping the customer rather than losing them.
- **Win-back:** on `subscription.deleted`, email a "we kept your data for 30 days" + 20%-off-comeback offer.

These are retention mechanics, detailed in [`GTM.md`](./GTM.md) §7.

---

## 9. Changelog

| Date       | Change                                                                                                                                                                                           |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 2026-07-08 | Initial PRICING.md. Tiers $29/$69/~$129, trial 14d no-card, GST-deferred, experiment plan.                                                                                                       |
| 2026-08-09 | Supplier of record is **Campsite Studios**, Minishift is a product under it. Statement descriptor must still surface `MINISHIFT` (§3). Stripe account confirmed AU/AUD. No tier or price change. |

_Pricing decisions are recorded here so the §2 math stays interpretable over time. Append, don't overwrite._
