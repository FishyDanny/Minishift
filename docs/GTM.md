# Minishift — Go-to-Market

> How Minishift reaches AU small businesses with shift workers, converts them to paying customers, and keeps them.
> This is the "market" half of the build-and-market plan; the build half is [`ROADMAP.md`](../ROADMAP.md) M1/M3/M4.
> Audience: founder/solo operator (Danny), and any future sales/support hire.
> Read alongside [`PRODUCT_OVERVIEW.md`](./PRODUCT_OVERVIEW.md) (ICP + personas) and [`PRICING.md`](./PRICING.md) (tiers + funnel math).

Minishift is a **side-business** targeting **AU$500/mo** ([`PRICING.md`](./PRICING.md) §2). This doc is calibrated to that scale: lean, founder-led, low-cost channels, no paid acquisition initially. Everything here is sized so one person can run it part-time.

---

## 1. Ideal Customer Profile (deepening)

`PRODUCT_OVERVIEW.md` §2 defines the ICP at a high level. Here we sharpen it into something a founder can cold-call against.

### The tightest first-fit

**A Sydney/NSW hospitality or retail business, 5–25 casual staff, run by an owner-operator who personally builds the roster in a spreadsheet or paper wall chart, and has been burned by a compliance near-miss (someone worked too many hours / too little rest / a double-up).**

This is the persona where the wedge lands hardest: the owner _feels_ the roster pain weekly and _fears_ the compliance pain acutely.

### Buying signals (when to reach out)

- Job ads for "roster manager" / "duty manager" / casual staff (signs of manual scheduling pain scaling up)
- A Google review or social post complaining about understaffing or shift chaos
- An owner posting in a hospo/retail business community asking "how do you do your rosters?"
- Seasonal hiring spikes (summer, Christmas, festivals) — roster pain peaks exactly then
- A business that just hit ~10 staff (the point where spreadsheets break)

### Where they congregate (channel mapping)

| Where                                                                          | Format                     | Why                                           |
| ------------------------------------------------------------------------------ | -------------------------- | --------------------------------------------- |
| Hospo/retail owner Facebook groups (Sydney, AU)                                | listen + occasionally help | Real roster questions asked here weekly       |
| LinkedIn (Sydney hospo/retail owners, GMs)                                     | cold outreach              | Direct line to the buyer                      |
| Industry associations (Restaurant & Catering Aust, ARA)                        | content + presence         | Trust + reach into members                    |
| Bookkeepers & accountants serving SMB hospo/retail                             | referral partnership       | They see the payroll/compliance pain up close |
| Google ("roster template", "shift schedule template", "AU labour hours limit") | SEO content                | High-intent search; free                      |
| Local business directories + Google Business Profile                           | listing                    | Local discovery                               |

### Anti-ICP (don't spend time here)

- **< 5 staff** — not enough roster pain to pay.
- **> 100 staff** — mid-market; needs SSO, procurement, custom MSA — wrong sales motion for a side-business.
- **Knowledge-worker / office-only** teams — no shifts, no compliance engine wedge.
- **Non-AU** initially — compliance rules, pricing (AUD), and the legal/IP framing are AU-specific. Expand only after $500/mo is stable.

---

## 2. Positioning & messaging

### The one-line pitch

> "Stop rebuilding the roster by hand. Minishift auto-schedules your shifts compliantly — 12-hour days, 10-hour rest, 152-hour months enforced automatically — and lets your staff swap and bid on extra shifts. $29/mo, 14-day free trial, no card."

### Value props by buyer

| Buyer                               | What they hear                                         | The line                                                                              |
| ----------------------------------- | ------------------------------------------------------ | ------------------------------------------------------------------------------------- |
| Owner-operator                      | "Get my Friday night back"                             | "Auto-roster a compliant week in one click; stop hand-building it."                   |
| Owner-operator (compliance-anxious) | "Stop risking a Fair Work breach"                      | "The scheduler refuses to over-rotate a casual past 12h/day or 10h rest — by design." |
| Manager (the champion)              | "Approve swaps in seconds, not group-chat archaeology" | "A trade marketplace with an audit trail; no more DM floods."                         |
| Employee (end user, virality)       | "See my shifts; pick up extra ones"                    | "Your roster on your phone; bid on open shifts."                                      |

### The wedge

**Compliance-enforcing auto-scheduling at self-serve SMB price.** Most roster tools are either (a) digital spreadsheets (Deputy-lite / free tools) that don't enforce labour rules, or (b) enterprise workforce-management suites (Humanforce, foundU enterprise) priced for 100+ staff with procurement cycles. Minishift sits in the gap: real constraint-based scheduling _and_ compliance enforcement, billed per-company at $29–$69 with a 14-day no-card trial and no MSA.

### Messaging hierarchy (what leads)

1. **Compliance** — the regulated, non-negotiable reason to switch. Hardest to copy; clearest risk-reduction story.
2. **Auto-scheduling** — the time-saver. The "one-click compliant week."
3. **Self-service for staff** — trades, bids, availability. The retention/virality lever (staff push the owner to adopt).
4. **Grows with you** — HR (Pro) and Monitor (Premium) come later, so the system isn't thrown away as you grow.

Lead with compliance + auto-scheduling on the marketing site. Lead with "get your Friday night back" in cold outreach.

---

## 3. Competitive analysis

The AU roster/shift market is crowded. Minishift is not "the only roster tool" — it's the only one combining compliance-enforced auto-scheduling with a self-serve SMB price. Here is the honest map.

| Competitor               | Strengths                                     | Weaknesses (Minishift's opening)                                                                                | Price (AUD-ish)                             |
| ------------------------ | --------------------------------------------- | --------------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| **Deputy**               | Market leader, polished, integrations, brand  | Per-seat pricing (adds up at 25 staff); compliance is config, not enforced-in-solver; enterprise-ish onboarding | ~$4.50–$11/seat/mo → 25 staff ≈ $110–275/mo |
| **RosterElf**            | AU-built, SMB-focused, easy                   | Lighter compliance; auto-scheduling is helper, not constraint-solver; add-ons inflate price                     | ~$3–$6/seat/mo                              |
| **Tanda**                | Strong compliance + payroll (AU award engine) | Sales-led, procurement motion; heavier; hospitality-leaning; pricing opaque (quote)                             | Quote-based                                 |
| **Humanforce**           | Enterprise WFM, time-attendance, payroll      | Enterprise size/price; overkill for 5–25 staff; procurement cycle                                               | Enterprise                                  |
| **foundU**               | Full HR + WFM + payroll platform              | Breadth over depth; enterprise sales motion; rostering not the wedge                                            | Enterprise                                  |
| **Spreadsheets / paper** | Free, everyone has one                        | No compliance, no auto-fill, no staff self-service, double-ups, rest breaches                                   | $0 (the real competitor)                    |

### The honest competitive truth

- **Deputy is the default people compare against.** The objection is "we already use Deputy." Rebuttal: per-seat vs per-company (Minishift is flat $29–$69 regardless of 5 or 25 staff), and compliance enforced _inside the solver_ (Deputy warns; Minishift refuses to build a non-compliant roster in the first place).
- **Tanda is the compliance benchmark.** We can't out-compliance them on award interpretation (that's their moat). We compete on _self-serve price + speed of setup_, not on award-rule depth. Stay out of the "we parse your modern award" fight for v1.
- **The real competitor is the spreadsheet.** Most target customers use nothing. The pitch is "stop using nothing, badly."

### Objection handling (cold outreach)

| Objection                                   | Response                                                                                                                                                                                   |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| "We already use Deputy"                     | "Deputy charges per seat — at 25 staff that's $100+/mo. Minishift is flat $29 and the scheduler won't even _propose_ a non-compliant roster. 14-day trial, keep Deputy running alongside." |
| "Our roster is fine in Excel"               | "What happens when someone hits 12 hours, or gets <10h rest? Excel won't tell you. Minishift refuses to schedule it. That's the difference."                                               |
| "Is this legal to use for monitoring?"      | "Rostering has no monitoring. The Monitor add-on (separate, later) is consent-first and shift-bounded — we never look outside a scheduled shift."                                          |
| "We're too small to need software"          | "You're exactly the size where the spreadsheet starts double-booking people. That's the moment to switch — before a Fair Work issue, not after."                                           |
| "Who are you / are you going to disappear?" | Be honest: solo founder, side-business, AU-based. The data is exportable; you're not locked in.                                                                                            |

---

## 4. Channels

Ordered by expected ROI for a part-time founder. Start at the top; add lower ones only when the top ones are saturated.

### 4.1 Outbound: cold outreach (primary, M2)

- **Volume:** 20–30 highly-targeted touches/week via LinkedIn + email.
- **Targeting:** ICP-fit Sydney/NSW hospo/retail/clinic owners (§1). Lead with "get your Friday night back."
- **Cadence:** 1 intro → 1 value-add follow-up (a roster template / a labour-cap one-pager) → 1 break-up. No spam cadence.
- **Tool:** a simple CRM (HubSpot free or a spreadsheet) to track who, when, response. No automation initially — quality over volume.
- **Goal:** 2–3 trial starts/week from outreach.

### 4.2 Inbound: content + local SEO (compound, M2→ongoing)

- **Owned content** on the marketing site (`minishift-site`, M1):
  - "AU shift roster template" (downloadable) — captures the spreadsheet-search audience
  - "AU labour hours limits explained" (12h daily / 152h monthly / 10h rest) — the compliance search audience
  - "How to auto-schedule a café roster" — the wedge-narrative audience
  - Vertical-specific: "rostering for a gym", "rostering for a dental clinic", etc.
- **Google Business Profile** — claim/verify, populate, collect reviews from early customers.
- **Local SEO** — "roster software Sydney", "shift scheduling app Australia".
- **Cadence:** 1–2 pieces/month. This is the slow-burn engine; it pays off in months 6–12, not week 1.

### 4.3 Partnerships (referral, M2→ongoing)

- **Bookkeepers & accountants** serving hospo/retail SMBs — they see the payroll + compliance pain first-hand and are trusted advisors. Offer a referral cut (e.g. one month's MRR or a flat $50) per converted customer.
- **POS / hospitality tech** adjacent vendors (not competitors) — e.g. a reservations or inventory tool — cross-promotion.
- **Industry associations** (Restaurant & Catering Australia, ARA) — contribute a compliance-rostering article to their member content.

### 4.4 Community presence (low-cost, M2)

- Hospo/retail owner Facebook groups (Sydney): _listen_ for roster questions, _help_ genuinely, don't spray links. Earn the right to mention Minishift when relevant.
- Answer "how do you do rosters?" questions honestly, with a soft mention.

### 4.5 Referral (built into the product, M2)

- One month free to a customer who refers a paying customer (Stripe coupon). Cheapest possible acquisition; rewards the customers who are already advocating.

### 4.6 Paid ads — **deferred**

Paid acquisition is explicitly deferred (see [`FEATURES.md`](./FEATURES.md) §6). At $29–$69 MRR and a ≤3-month CAC target (§5), paid is hard to make work until LTV is proven. Revisit only after organic channels + retention are validated.

### 4.7 Product Hunt / startup communities — **not the audience**

Product Hunt and general startup communities are dev/early-adopter audiences, not AU shift-work operators. Skip for the core product; a launch post there costs attention for the wrong audience.

---

## 5. Funnel & conversion targets

The [`PRICING.md`](./PRICING.md) §2 math needs real numbers behind it. Define the funnel so we know which lever to pull.

| Stage                    | Target (monthly, steady state) | Notes                                            |
| ------------------------ | ------------------------------ | ------------------------------------------------ |
| Outbound touches         | 80–120/mo                      | 20–30/week                                       |
| Trials started           | 8–12/mo                        | ~10% of touches → trial; + inbound adds more     |
| Trial → paid conversion  | ≥ 10%                          | The make-or-break number; re-assess at 20 trials |
| Paid customers (net new) | ~1/mo at 10% conversion        | Compounds to ~$500/mo in ~12–18 mo               |
| Churn                    | ≤ 5%/mo monthly                | Target; see §7                                   |
| Net MRR growth           | +$30–70/mo                     | Until $500/mo cleared                            |

### Unit economics assumptions (validate, don't assume)

- **ARPU** ≈ $35–45 (mix of Small/Pro).
- **Target CAC** ≤ 3 months MRR → ≤ ~$120 (Small) / ~$210 (Pro). Outbound + content are near-zero direct cost (founder time only), so CAC is mostly time.
- **Payback** ≤ 90 days.
- **LTV** at 5% monthly churn over 12 months ≈ $35 × 8.3 ≈ $290 (rough). If churn > 5%, LTV collapses and pricing must rise or churn must fall — fix churn first (§7).

> If trial→paid is < 10% after 20 trials, the problem is positioning/ICP/value, not distribution. Go to §1/§2, not §4.

---

## 6. Onboarding & activation (the leak M2 closes)

A trial that dies in week one is a leak we'll never see unless we instrument it. The marketing site gets them to sign up; the in-product experience has to get them to value.

### The first-week experience (the "aha" path)

A trial is only valuable if the owner reaches **"I published a compliant roster"** within their first session. That is the activation event.

1. **Signup** → land in product shell with a 4-step checklist (not a wall): _Add your business details → Create your first roster → Run the auto-scheduler → Invite one staff member_.
2. **First roster** — seed the trial with a demo roster template for their vertical (café / retail / gym / clinic) so the calendar isn't empty. One click to load.
3. **Auto-scheduler run** — the moment of magic: one click, compliant week proposed. This is the demo-worthy feature; make it impossible to miss.
4. **Invite staff** — generate the first invite code in-flow (admin pre-seeded as trial admin).
5. **Publish** — the activation event. Fire a "🎉 first roster published" moment + email.

### Instrumentation (what to watch)

- Time-to-first-roster (target: < 10 min from signup)
- % of trials that run the auto-scheduler (target: > 60%)
- % of trials that invite ≥ 1 staff (target: > 50%)
- % of trials that publish a roster (target: > 40% — this correlates most with conversion)
- Drop-off between steps — the step with the biggest drop is the step to fix

### Trial-expiry touchpoints

- Day 11: "3 days left — here's what you'd lose" email (list the rosters they built).
- Day 14: "Trial expired — your rosters are read-only until you pick a plan" + one-click to checkout.
- Day 18 (post-expiry): win-back with a 1-month discount code (see §7).

---

## 7. Retention & churn

Shift-work businesses have **volatile headcounts** — a café that drops from 12 to 4 staff over winter doesn't need the tool and will churn. This is the structural churn risk; plan for it explicitly.

### Churn drivers (anticipated)

1. **Seasonality** — winter quiet in hospo/retail. The biggest driver.
2. **Business closure / sale** — SMB churn; out of our control.
3. **Outgrowing the product** — a customer hitting 100+ staff and needing enterprise.
4. **Value not realized** — signed up, never published a roster (activation failure, §6).
5. **Price** — a cheaper spreadsheet alternative re-asserting itself.

### Retention levers (build into the billing surface)

- **Annual billing** (~2 months free, ~17% off) — locks revenue in across the quiet season; the single biggest retention lever. See [`PRICING.md`](./PRICING.md) §8.
- **Pause instead of cancel** — a seasonal business pauses for winter and returns in spring, rather than churning. Stripe supports subscription pauses; expose a "Pause for a season" CTA.
- **Downsell, don't lose** — Pro → Small is always self-serve (no email-to-cancel friction). Keep the customer at $29 rather than lose them at $69.
- **Win-back** — on `subscription.deleted`, "we kept your data for 30 days" + a comeback offer (1 month at 20% off).
- **Activation** — the biggest controllable churn driver is value-not-realized (§6). Fixing activation fixes a class of churn for free.

### Churn measurement

- Track **gross** and **net** monthly churn separately. At SMB scale, a single café closing is 5%+ of MRR — noise is high; use rolling 3-month averages.
- Cohort by acquisition channel — outreach vs inbound vs referral — to see which channel retains.

---

## 8. Support & operations

At AU$500/mo, customers still email. Thin but real support.

- **Channel:** email (a single shared inbox) + in-app "Help" link. No ticketing system initially.
- **Response SLA (self-imposed):** 1 business day for paying customers; 2 business days for trialing users.
- **Hours:** business hours, AU Eastern time. State them on the support page so expectations are set.
- **Bug triage:** every customer-reported bug → GitHub issue (use `.github/ISSUE_TEMPLATE/bug.md`). Severity-tag (breaks-billing / data / cosmetic). Fix order: paying customers first.
- **Self-service:** an in-app help/tour (already in the app per recent commits) covers the common "how do I…". Keep it current as features ship.
- **Onboarding concierge (optional, high-touch):** for the first 10 paying customers, offer a 20-min setup call. The feedback is worth more than the time; these become case studies.

---

## 9. Metrics & instrumentation

One dashboard, updated weekly. No BI tool at this scale — a spreadsheet or a `/admin/metrics` view suffices.

### Weekly metrics (founder review)

- Trials started (week) + cumulative
- Trial → paid conversion % (rolling, last 20 trials)
- New paying customers, churned customers, net MRR
- Outbound touches (week), response rate
- Top trial drop-off step (§6)

### Monthly metrics

- MRR, ARPU, churn % (rolling 3-mo)
- CAC by channel, payback period
- NPS or a simple "how likely to recommend" 1-question survey at 30 days

### What "success at $500/mo" looks like

- ~8–17 paying customers (mix per [`PRICING.md`](./PRICING.md) §2)
- Trial→paid ≥ 10%
- Monthly churn ≤ 5%
- Acquisition mostly outbound + referral + inbound-SEO (not paid)
- One case study from a happy café/retail customer

---

## 10. Launch sequence (the actual to-do)

M2 is not one event; it's a sequence. Order matters.

1. **M1 ships first** — billing, trial, paywall, marketing site, deploy ([`ROADMAP.md`](../ROADMAP.md) M1). Nothing here works without a place to land traffic.
2. **Soft launch (private):** onboard 3–5 friendly ICP businesses (network, ex-colleagues who run hospo/retail). Free or discounted. Goal: find the activation blockers and the first case studies.
3. **Instrumentation live:** trial funnel tracking, churn events (§9, [`PRICING.md`](./PRICING.md) §7).
4. **Marketing site + content seeded:** pricing page, 3–4 cornerstone content pieces (§4.2), Google Business Profile.
5. **Outbound begins:** 20–30 touches/week (§4.1).
6. **Partnership outreach:** 5 bookkeepers/accountants in month 1 (§4.3).
7. **Public launch:** once 5+ paying customers + 1 case study exist, do a coordinated "AU small business" launch — not Product Hunt; AU SMB communities, association content, a LinkedIn founder post. By now there's proof, not promises.
8. **Iterate:** re-assess at 20 trials per [`PRICING.md`](./PRICING.md) §7. Double down on the winning channel.

---

## 11. Risks & open questions

- **ICP too narrow?** Sydney/NSW hospo/retail first is a bet. If trials stall, test a second vertical (clinics, gyms) before widening geography.
- **Compliance wedge vs Tanda's award engine:** we win on price+speed, not award-rule depth. If customers demand modern-award interpretation, that's a build decision (large), not a marketing one. Stay out of that fight for v1.
- **Founder time is the bottleneck:** a side-business can't do outbound + content + support + build (M3) simultaneously. Sequence honestly — M3 (HR) is the lower-risk upsell; do it _while_ distribution runs, but don't let it starve distribution.
- **Conversion unknown:** 10% trial→paid is an assumption. The first 20 trials will tell us. Be ready to fix ICP/messaging, not just push harder.
- **Churn from seasonality** could be structurally high in hospo. Annual billing + pause are the mitigations; validate with the first winter cohort.

---

## 12. Related docs

- [`LAUNCH_PLAN.md`](./LAUNCH_PLAN.md) — the founder's sequence underneath §10: ABN and entity setup, which issues actually block a first sale, where the first five customers come from.
- [`PRODUCT_OVERVIEW.md`](./PRODUCT_OVERVIEW.md) — vision, ICP, personas, the $500/mo math.
- [`PRICING.md`](./PRICING.md) — tiers, Stripe wiring, funnel targets, pricing experiments.
- [`ROADMAP.md`](../ROADMAP.md) — M1 (build the surfaces M2 points at), M2 (this plan), M3/M4 (upsell modules).
- [`FEATURES.md`](./FEATURES.md) — what we sell, feature by feature.
- [`USER_FLOWS.md`](./USER_FLOWS.md) — the trial/activation experience M2 instruments.
