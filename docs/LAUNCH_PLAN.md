# Minishift — Launch Plan

> The founder's sequence from "code exists" to "first paying customer", covering the business
> setup the other docs assume has already happened.
> Audience: Danny. This is the operational plan, not a spec.
>
> **This does not replace [`GTM.md`](./GTM.md).** GTM covers ICP, positioning, competitors,
> channels, objection handling and funnel targets — 300 lines of strategy that stand.
> This doc covers what sits _underneath_ GTM §10's launch sequence: the legal entity,
> the paperwork, and which GitHub issues actually block a first sale.

---

## 1. Where things stand

|                         | Count |
| ----------------------- | ----: |
| Issues total            |    61 |
| Closed                  |    33 |
| Open                    |    28 |
| Open and labelled `mvp` |    15 |
| Open and not `mvp`      |    13 |

The 13 non-MVP issues are five hardening/distribution items (#86, #87, #88, #89, #91) and the
eight policy issues (#110–#117). **None of the policy issues block launch.** Policies sit behind the Pro
tier; the rostering core is what the trial sells and what the wedge is built on. #114 is a
real bug but it only bites companies that republish a policy, which nobody will do in week one.

---

## 2. The critical path is paperwork, not code

The single most important scheduling fact in this document:

> **An ABN gates three of the twelve ship-blocking issues, and it is the only item with an
> external turnaround you do not control.**

- **#76 (Stripe live mode)** — a Stripe account paying out to an Australian business needs an
  ABN and an Australian business bank account. No ABN, no revenue, regardless of how finished
  the billing code is.
- **#75 (Privacy Policy + Terms of Service)** — both documents have to name the contracting
  legal entity and its ABN. They cannot be written, let alone published, before the entity exists.
- **#77 (marketing site)** — if it lands on a `.com.au`, that domain requires a validated
  Australian presence: an ABN, ACN, or an Australian trade mark, held for the entire time you
  hold the domain. The name must also have a connection to the entity.

Everything else in the build is work you can do on any given evening. This is not.
**Apply for the ABN on day one, before writing another line of code.**

---

## 3. Phase 0 — business setup

Roughly in order. Fees verified August 2026; they are CPI-indexed each 1 July, so check the
source before paying.

### 3.0 Read your employment agreement — before anything else

Minishift is a clean-room build (see [`ROADMAP.md`](../ROADMAP.md) "IP & legal boundaries"), but
it is positioned in the same space as products your employer builds internally, and you will be
selling it. Two clauses matter: **outside business activity** and **IP assignment**. Some IP
assignment clauses reach anything built in the field the employer operates in, regardless of
whose time or equipment it was built on.

Read it yourself first; if it is ambiguous, pay a lawyer for an hour. This is first in Phase 0
because it is the only item on the entire list that can stop the project outright, and every
hour spent after this point is spent at risk until it is settled.

### 3.1 Decide the structure — sole trader or Pty Ltd

This is the one decision worth paying an accountant for an hour to answer, because it is
expensive to reverse and it changes everything downstream (bank account, Stripe, insurance,
tax treatment).

|            | Sole trader                            | Pty Ltd company                         |
| ---------- | -------------------------------------- | --------------------------------------- |
| Setup cost | Free (ABN only)                        | $636 registration from 1 July 2026      |
| Ongoing    | Nothing                                | $342 annual review fee from 1 July 2026 |
| Liability  | Personal — your own assets are exposed | Limited to the company                  |
| Tax        | Income taxed at your marginal rate     | Company rate; more admin                |
| Effort     | Minimal                                | Real ongoing obligations                |

The argument for Pty Ltd in _this specific case_ is not revenue, it is exposure: Minishift
holds other businesses' employee records — names, contact details, availability, hours worked.
A data breach is the plausible bad day, and it is exactly the scenario personal liability is
worst for. The argument against is cost: $636 up front, then $342 every year from the first
anniversary, against a $500/mo target. Most people at this stage start as a sole trader and
incorporate once revenue justifies it.

Take the question to an accountant with the sentence "I'm building a SaaS that stores employee
personal information for other small businesses." That framing gets you a better answer than
"I'm starting a side business."

### 3.2 Apply for the ABN — day one

- Free, at [abr.gov.au](https://www.abr.gov.au/). **Applying for an ABN never costs money.**
  Search results are full of agents charging $50–$100 to fill in the free form for you; the
  government does not charge.
- Usually issued immediately if identity checks pass, but it can go to manual review and take
  days. This is precisely why it goes first.
- If you go Pty Ltd, register the company with ASIC first, then get the ABN against the ACN.

### 3.3 Register the business name

Only needed if you trade as "Minishift" rather than under your own legal name (sole trader) or
the exact company name (Pty Ltd). You will want to.

- Via [ASIC](https://www.asic.gov.au/for-business-and-companies/business-names/register-a-business-name/), requires the ABN.
- From 1 July 2026: **$47 for one year, $108 for three years.** Take the three years.

### 3.4 Check the name is actually yours to use

Do this _before_ paying for the business name, the domain, or printing anything.

- **Trade marks** — search [IP Australia](https://www.ipaustralia.gov.au/). A registered
  business name gives you no exclusive right to the name; only a trade mark does. Registering
  a business name that infringes someone's mark is a letter you do not want after you have
  customers using the product.
- **Domain** — a `.com.au` requires the ABN and a name connection to it. Secure the domain in
  the same session as the business name so you don't register one and lose the other.

### 3.5 Business bank account

- Separate account regardless of structure. Mandatory in practice for Pty Ltd, and for a sole
  trader it is the difference between a tidy tax return and an afternoon of untangling.
- Stripe pays out here. Have it open before starting #76.

### 3.6 GST — not yet, but know the trigger

Already documented in [`PRICING.md`](./PRICING.md) §6, so briefly: registration is required at
**$75k/yr turnover**. At the $500/mo target ($6k/yr) you are nowhere near it. Prices are quoted
GST-free until then. The thing to actually do now is set a calendar reminder to re-check
annually, and note that PRICING.md §6 already specifies making prices _tax-inclusive_ when you
do register, so the advertised $29/$69 doesn't jump.

### 3.7 Insurance

Get quotes before the first paying customer, not after.

- **Professional indemnity** — covers the claim that your software got their rostering wrong.
  Given the product enforces labour-law caps, "the compliance engine let me schedule an illegal
  shift" is a live scenario. The compliance engine now reads each company's own configured caps
  from Settings, which helps, but it is still your logic making the call.
- **Cyber liability** — covers breach response, notification costs, and the associated legal
  work. This is the one that matters most for a product holding third-party employee data.

Some customers, particularly anything clinic-adjacent, will ask for certificates of currency
before signing. Having them is a sales asset, not just a cost.

### 3.8 The privacy question to put to an advisor

**Ask this before #75 is written, because the answer determines its content.**

Under the Privacy Act 1988 a business with annual turnover of $3 million or less is generally
exempt from the Australian Privacy Principles. You will be well under that. But there are
exceptions to the small-business exemption, and the interaction between them and your situation
is genuinely not something to resolve from a summary:

- You hold personal information about people who are **not your customers** — your customers'
  employees. They never agreed to anything with you.
- One documented exception covers businesses that provide a health service and hold health
  information. The GTM ICP explicitly includes **clinics**. Whether a rostering vendor to a
  clinic is caught is a question for someone qualified, not a guess.
- Privacy reform has been under active discussion, including whether the $3M threshold survives.

There is also a lever worth knowing about: a small business can **voluntarily opt in** to being
covered by the Privacy Act, via the OAIC. For a B2B product asking other businesses to trust it
with staff records, "we have opted in to the Privacy Act" is both a real commitment and a
genuinely strong trust signal on a pricing page. Worth pricing up as a deliberate choice rather
than defaulting to the exemption.

Sources for the above are listed in §8.

---

## 4. The build: what actually blocks a first sale

The `mvp` label currently covers 15 open issues. All 15 are needed for a _marketable_ product.
Only 12 block _taking money from the first customer_. The split matters because it is the
difference between launching in weeks and launching in months.

### 4.1 Ship-blocking — 12 issues

| #   | Issue                                             | Why it blocks                                                                                                                                |
| --- | ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| 72  | Deploy to production (AU host + managed PG/Redis) | No live URL, no product. AU region also matters for the data-residency conversation.                                                         |
| 73  | Transactional email (Resend)                      | Blocks #74. Also: staff are invited by email, so without it the multi-user product doesn't work.                                             |
| 74  | Password reset                                    | A locked-out admin with no recovery path is an unrecoverable support incident on a paid product.                                             |
| 75  | Privacy Policy + ToS                              | Legally required, and you are asking businesses to hand over staff data. Blocked on §3.1/§3.8.                                               |
| 76  | Stripe live mode + GST decision                   | Literally the revenue path. Blocked on ABN + bank account.                                                                                   |
| 77  | Marketing site + pricing page                     | Nowhere for outbound traffic to land.                                                                                                        |
| 78  | Auth hardening (helmet, rate limits)              | `effort:easy`, and you hold third-party PII behind that login. Cheapest risk reduction on the board.                                         |
| 79  | LICENSE file                                      | Trivial. Do it in the same sitting as #78.                                                                                                   |
| 80  | Real error handler + structured logger            | Both are 0-line stubs. When your first paying customer reports a bug you will have nothing to look at.                                       |
| 81  | Postgres backups + tested restore                 | You hold other businesses' operational data. Losing it ends the business. **Tested** restore — an untested backup is a belief, not a backup. |
| 85  | Uptime monitoring on `/readyz`                    | Do the cheap version now: a free external check hitting `/readyz` with an email alert. Ten minutes. Stripe webhook alerting can follow.      |
| 90  | Remove Monitor/Premium from pricing surfaces      | Advertising a feature you have decided is legally blocked is a real exposure, and it is `effort:easy`.                                       |

### 4.2 Before you scale outbound — 3 issues

These carry the `mvp` label correctly. They are not needed for customers 1–5, because with
five customers you do these things by hand, and doing them by hand teaches you more.

| #   | Issue                                 | When                                                                                                                                                                                           |
| --- | ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 84  | First-week guided activation flow     | `effort:high`. With 3–5 soft-launch customers you onboard them personally over a call — better learning, zero build. Build this once you know from experience where people actually get stuck. |
| 83  | Trial lifecycle emails (day 11/14/18) | At <10 trials, email them yourself. The manual version tells you what the automated one should say.                                                                                            |
| 82  | Activation instrumentation            | You cannot analyse a funnel with six people in it. Needed before you spend money or serious time on a channel — not before.                                                                    |

### 4.3 Everything else

#86–#89, #91 and the eight policy issues are post-launch. Revisit #86 (storage) and the policy
set when you have a customer actually asking for the Pro tier — which is the correct trigger
for building an upsell.

---

## 5. Marketing

[`GTM.md`](./GTM.md) and [`DISTRIBUTION.md`](./DISTRIBUTION.md) already cover ICP, positioning,
the competitive wedge, objection handling, channels, cadence, email templates and funnel targets.
Read those; do not rewrite them. Four things they do not cover:

### 5.1 Your wedge is now demonstrable, so demonstrate it

GTM §3 positions the compliance-enforcing auto-scheduler as the wedge against Deputy, RosterElf
and Tanda. That is currently a claim on a page. It should be a **sixty-second live demo**:

> Open the roster. Try to schedule someone into a shift that breaks their 10-hour rest break.
> Watch the product refuse, and say exactly which rule and which number — the venue's own
> configured cap, not a hardcoded one.

That is the entire pitch, and unlike "modern interface" or "easy to use" it is not a claim a
competitor can also make in a sentence. Every competitor at this price point is a prettier
spreadsheet. Build the demo script around that one moment, and get to it inside the first two
minutes of any call.

Same script works as a 60-second screen recording — the single highest-leverage marketing asset
you can make this month, usable on the pricing page, in cold email, and in a LinkedIn post.

### 5.2 The founding-customer offer

GTM §10 says "onboard 3–5 friendly ICP businesses" and stops there. Make it a concrete offer:

> **Founding customer:** 50% off for life, in exchange for (a) a testimonial you can name and
> quote once you're happy, and (b) a 20-minute call every fortnight for the first three months.

The discount is not the point — the fortnightly call is. Five of those over three months is
thirty conversations with real operators, which is worth more than the entire M2 channel plan
at this stage. Cap it at five and say so; scarcity makes it an offer rather than a discount, and
five is genuinely all you can service while building.

### 5.3 Where the first five actually come from

Not cold outreach. Cold outreach (DISTRIBUTION §1) is the engine for customers 6–50; it converts
poorly with zero social proof and no case study. The first five come from, in order:

1. **People you already know who run or manage hospo/retail.** Write the list tonight — aim for
   twenty names, including weak ties. This is uncomfortable and it is also how nearly every
   B2B SaaS gets its first customers.
2. **Your employer network** — ex-colleagues who have moved into operations roles. Settle §3.0
   before you approach any of them: selling into the network adjacent to your employer is the
   scenario an outside-business-activity clause is written for.
3. **One warm introduction each** from the above. Ask explicitly; people say yes and rarely offer.

### 5.4 Pricing page honesty (#90)

Until Monitor ships, it comes off every pricing surface. Not "Coming soon" — off. A
"Coming soon" tier that never arrives is a slow-burning credibility problem with exactly the
customers you most want to keep, and per #90 the feature is legally blocked rather than merely
unbuilt. `PRICING.md` §1 still lists Premium as planned; that table needs the same treatment
when #90 is done.

---

## 6. Suggested sequence

Ordered by dependency, not by week — you know your own available hours.

**Block 1 — unblock everything (do first, mostly not code)**

1. Employment agreement check (§3.0). If this is a problem, it is better to know now.
2. Accountant hour: sole trader vs Pty Ltd (§3.1).
3. ABN application (§3.2). Same day as the decision.
4. Trade mark + domain check (§3.4), then business name (§3.3) and domain together.
5. Business bank account (§3.5).
6. Insurance quotes (§3.7) and the privacy question to an advisor (§3.8).

**Block 2 — the cheap wins, in parallel with Block 1's waiting**

- #79 LICENSE, #78 auth hardening, #90 pricing surfaces. All `effort:easy`, none blocked on paperwork.
- #80 error handler + logger. Do this before deploying, not after — you want logs from day one.

**Block 3 — make it live**

- #72 deploy, #81 backups + a _tested_ restore, #85 uptime check.
- #73 email, then #74 password reset.

**Block 4 — make it sellable (needs the ABN from Block 1)**

- #75 Privacy Policy + ToS, using the §3.8 answer.
- #76 Stripe live mode.
- #77 marketing site + pricing page.

**Block 5 — first customers**

- Record the compliance demo (§5.1).
- Write the twenty-name list (§5.3) and make the founding-customer offer (§5.2).
- Onboard 3–5 by hand. Take notes obsessively.

**Block 6 — only now**

- #82, #83, #84, informed by what Block 5 taught you.
- Outbound at volume, per DISTRIBUTION §1.

---

## 7. What this document is not

I am not an accountant, a lawyer, or a licensed adviser, and this is general information about a
public process, not advice. Four things in here need a qualified human:

- **Entity structure** (§3.1) — an accountant.
- **Privacy Act coverage** (§3.8) — a privacy or commercial lawyer. The answer changes what #75 must say.
- **Your employment agreement** (§3.0) — read it yourself first; a lawyer if it is ambiguous.
- **Insurance adequacy** (§3.7) — a broker who has covered SaaS before.

Fees and thresholds were checked in August 2026 and are indexed annually. Confirm at the source
before paying anything.

---

## 8. Sources

- ASIC — [business name fees](https://www.asic.gov.au/for-business-and-companies/forms-and-fees/all-fees/schedules-of-business-names-fees/) and [fee indexation](https://www.asic.gov.au/for-business-and-companies/forms-and-fees/all-fees/fee-indexation/)
- ASIC — [register a company](https://www.asic.gov.au/for-business-and-companies/companies/register-a-company/), [annual review](https://asic.gov.au/for-business/running-a-company/annual-statements/)
- business.gov.au — [changes for businesses from 1 July 2026](https://business.gov.au/news/changes-for-businesses-from-1-july-2026), [register your business name](https://business.gov.au/registrations/register-your-business-name)
- Australian Business Register — [apply for an ABN](https://www.abr.gov.au/)
- auDA — [com.au domain names](https://www.auda.org.au/au-domain-names/the-different-au-domain-names/com-au-domain-names/), [.au Licensing Rules](https://www.auda.org.au/au-domain-names/au-rules-and-policies/au-domain-administration-rules-licensing-2/)
- OAIC — [small business and the Privacy Act](https://www.oaic.gov.au/privacy/privacy-guidance-for-organisations-and-government-agencies/organisations/small-business), [opting in to the Privacy Act](https://www.oaic.gov.au/privacy/privacy-guidance-for-organisations-and-government-agencies/organisations/opting-in-to-the-privacy-act)

## 9. Related docs

- [`GTM.md`](./GTM.md) — ICP, positioning, competitors, channels, funnel targets. The strategy.
- [`DISTRIBUTION.md`](./DISTRIBUTION.md) — outreach playbook, templates, trackers. The execution.
- [`PRICING.md`](./PRICING.md) — tiers, Stripe wiring, GST position (§6).
- [`ROADMAP.md`](../ROADMAP.md) — M1–M4 milestones.
- [`HARDENING.md`](./HARDENING.md) — the production-readiness gaps behind #78–#81.
