# ABN — resolved. You already have the right one.

> **ABN 76 741 354 178.** Active from 28 Nov 2025. Entity type
> **Individual/Sole Trader**, entity name **LI, DANNY**, **not registered for
> GST**, main business location **NSW 2566**.
> ([ABN Lookup](https://abr.business.gov.au/ABN/View?abn=76741354178), record
> extracted 09 Aug 2026.)
>
> That matches every structural decision below — sole trader, no GST. **No new
> application is needed.** Do not re-open the ABR form.
>
> **Trading identity:** the business trades as **Campsite Studios**, with
> **Minishift as one product** under it (§4, §6). Whether Campsite Studios is a
> business name on this ABN or a separate Pty Ltd is **open** — see §6. It blocks
> nothing until Stripe live mode.

---

## Why there is nothing to apply for

The question that prompted this — _"is this the right ABN for this type of
business?"_ — rests on a premise that does not hold. **An ABN attaches to the
entity, not to the activity.** It identifies _you_ to the ATO, not what you sell.
There is no such thing as a software-publishing ABN as distinct from any other
kind, so there is nothing to swap it for.

Reinforcing that: an individual can hold **only one ABN as a sole trader**.
Applying again would not produce a second number; at best the ABR reactivates the
one you already have.

Changing what you _do_ under the ABN — pivoting from anything prior to selling
Minishift subscriptions — does not require a new ABN. The same sole trader is
simply carrying on a different (or additional) enterprise.

### Why the parked application was abandoned, not resumed

An earlier attempt at a fresh application reached **step 2 of 6** before the
Chrome tab was lost. That is a good outcome, and it should not be restarted.

Step 2 asks _"Currently have or previously had an ABN"_ and the prepared answer
treated it as a **past-tense** lookup of a forgotten number. It is not past
tense: **76 741 354 178 is currently active.** Lodging a new application while
holding an active ABN, under a declaration carrying a penalty of up to **$12,600
for a false or misleading statement**, is the only step in this whole document
with real downside. It bought nothing and risked that.

Retained for the record, because it was correct as a _decision_ even though the
application itself is moot — and because it is exactly what the live ABR record
already shows:

| Question                                           | Answer                    |
| -------------------------------------------------- | ------------------------- |
| Type of entity                                     | Individual (Sole trader)  |
| Will your activities be carried out in Australia?  | Yes                       |
| Have you started or are you taking steps to start? | Yes                       |
| Nature of activity                                 | In the form of a business |
| Doing things consistent with running a business?   | Yes                       |

### On ABR session timeouts

Kept because it will bite again on any future ABR interaction: **the ABR session
times out, and a timeout loses the whole application.** The first attempt died
exactly that way during a pause to look up a previous ABN — the next click landed
on "Your session has timed out." An in-progress application only persists if you
explicitly save it and keep the **reference number**, **password** and **expiry
date** it issues
([Saving your ABN application](https://www.abr.gov.au/business-super-funds-charities/applying-abn/saving-your-abn-application)).
No Save control appears on steps 1–2, so the early screens are precisely the
stretch where an idle pause is fatal.

---

## The one piece of ABN hygiene left (optional, not blocking)

Your ABR record carries a **main business activity / ANZSIC code**. It is not
shown on the public ABN Lookup page, so whether it currently reads as software
publishing is unknown from the outside. If it reflects some earlier activity,
update it to **Software publishing (ANZSIC 5420)** — reasoning in §2 below.

- **This blocks nothing.** It is statistical and administrative. Stripe collects
  its own industry code at onboarding and does not cross-check the ABR.
- Do it at [Update your ABN details](https://www.abr.gov.au/business-super-funds-charities/updating-or-cancelling-your-abn),
  which needs **myGovID / Digital ID + RAM**. That is an identity login, so it is
  yours to do, not something I can drive.

---

## What is still yours to do personally

Unchanged, and worth restating because the same line applies to Stripe:

1. **Legal declarations.** "I agree to provide true and correct information" is a
   personal legal attestation, not a form field.
2. **Your TFN, date of birth, identity documents and bank details.** Entering
   government ID or financial account numbers on your behalf is a line I do not
   cross, whoever asks.

---

## 1. Reference — what an ABN application needs

Retained in case a future entity (a Pty Ltd, per the disclaimer) ever needs one.
**Not a to-do list.**

| Have ready               | Notes                                                                                                                                                                                                                                           |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Your TFN                 | Not strictly required, but **without it the ABN is not issued immediately** and goes to manual review (up to 20 business days). With it, you usually get the 11-digit number on the spot. This is the single biggest reason to have it to hand. |
| Your date of birth       | Identity matching                                                                                                                                                                                                                               |
| Your residential address | Must be a physical address                                                                                                                                                                                                                      |
| Contact email            | See the trap below                                                                                                                                                                                                                              |
| Contact phone            | Mobile is fine                                                                                                                                                                                                                                  |

**Email trap:** the ABR rejects addresses that start with `support@`, `sales@`
or `info@`, and requires 5–200 characters and no spaces. `daniel.liu8750@gmail.com`
is fine. Do not use a `support@minishift...` address here even once you have the
domain.

---

## 2. The decisions behind the record

These were decided in advance and the live ABR record now confirms every one that
is publicly visible. Kept so the reasoning survives.

| Field                      | Answer                       | Status vs the live record                                                                                                    |
| -------------------------- | ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Entity type                | **Individual / Sole trader** | ✅ Confirmed — ABN Lookup reads `Individual/Sole Trader`.                                                                    |
| Entity legal name          | **Your own full legal name** | ✅ Confirmed — `LI, DANNY`. A sole trader's legal entity _is_ the person; the trading name is **Campsite Studios** (§4, §6). |
| Date ABN required          | —                            | ✅ Settled — active from **28 Nov 2025**. Nothing to choose.                                                                 |
| Main business activity     | **Software publishing**      | ⚠️ Not publicly visible. Maps to **ANZSIC 5420** — verify/update via myGovID, see the hygiene section above.                 |
| Business address           | Your residential address     | ✅ Recorded as **NSW 2566**. Becomes semi-public — see §3.                                                                   |
| Business email             | `daniel.liu8750@gmail.com`   | Passes the ABR prefix rule above.                                                                                            |
| GST registration           | **No**                       | ✅ Confirmed — `Not currently registered for GST`. Threshold is $75,000/yr; the target is ~$6,000/yr.                        |
| PAYG withholding           | **No**                       | Only needed once you pay employees.                                                                                          |
| Business name registration | **Not here**                 | Different registry — see §4.                                                                                                 |

### Why 5420 and not 7000

ANZSIC **5420 Software Publishing** covers creating and disseminating
**ready-made, non-customised** software. **7000 Computer System Design and
Related Services** covers _customised_ software and consulting.

Minishift is one standard product sold by subscription, identical for every
venue. That is 5420. Picking 7000 would describe a consultancy, which is a
different business and a different set of expectations if anyone ever looks.

**5420 still holds under the Campsite Studios framing.** A studio shipping
several ready-made subscription products is squarely 5420; what would move it to
7000 is taking on custom build or consulting work. Revisit only if that changes.

---

## 3. What is actually public — less than this doc used to claim

Now that the record can be read directly, the earlier warning can be made exact.
[ABN Lookup for 76 741 354 178](https://abr.business.gov.au/ABN/View?abn=76741354178)
publishes:

- Entity name **LI, DANNY** — your legal name, because a sole trader's entity
  _is_ the person
- ABN status and start date
- Entity type, GST status
- Main business location as **state + postcode only: `NSW 2566`**

Your **street address is not published**. The exposure is your name tied to a
business and narrowed to a postcode — real, but narrower than "your home address
is public".

You can still request **non-disclosure** of ABN details. Note the ordering:
in most cases the ABN must exist first and non-disclosure is applied for after,
so details are public in the interim — which, here, they already have been since
28 Nov 2025.

The name-is-public point is the one that persists, and it is a genuine reason
some people incorporate instead. See the disclaimer.

---

## 4. What comes next, in order

1. ~~**ABN**~~ — ✅ **done.** 76 741 354 178, active since 28 Nov 2025.
2. **Business name "Campsite Studios"** — see §6. Registered with ASIC under the
   existing ABN. **$47 for one year / $108 for three.**
   **Availability checked 09 Aug 2026: `Campsite Studios` is currently
   available.** Needs an ASIC Connect account and a card payment, so it is yours
   to do.
3. ~~**Business name "Minishift"**~~ — **not needed.** Decided 09 Aug 2026: the
   supplier on invoices and Stripe receipts is **Campsite Studios**, which makes
   "Minishift" a **product name**. Product names are not business names and
   require no registration. (`Minishift` was separately confirmed available on
   09 Aug 2026 if that decision ever reverses.)
4. **Business bank account** — needs the ABN (have it), and must belong to
   whichever entity §6 settles on. Keeps business and personal money separate,
   which matters at tax time and is a Stripe prerequisite.
5. **Stripe** — **live mode** needs the bank account; **test mode needs none of
   it.** Bootstrap and verify the whole billing flow in test mode now via
   `server/scripts/stripe-bootstrap.ts`, and flip to live keys once the bank
   account exists. Unblocks #76. See `docs/DEPLOY.md` §2.4 for what the code does
   until then.
   ⚠️ **Stripe account country is fixed at creation and cannot be changed.**
   Already correct — `acct_1TzGjVFshiXRQtCB` is **Australia**, default currency
   **AUD**.
6. **Domain** — independent of all the above, and worth doing before any
   LinkedIn post. See the note in §5.
   **`.com.au` eligibility, verified 09 Aug 2026** against the
   [auDA Licensing Rules §2.4.4](https://www.auda.org.au/au-domain-names/au-rules-and-policies/au-domain-administration-rules-licensing-2/):
   the applicant must be a Commercial Entity **and** the domain must be a Match
   or Acronym of their company/business/personal name, a Match of their Australian
   trade mark, **or a Match or Synonym of the name of a Service they provide or
   Goods they sell**.
   That last limb matters: **`minishift.com.au` is eligible on the strength of
   Minishift being a service you provide** — decision #3 above (not registering
   "Minishift") does _not_ cost you the domain. `campsitestudios.com.au` qualifies
   via the business-name limb once #2 is registered.

### A registered business name protects nothing

Worth stating plainly, because it is the most common misconception here and it
costs people money. **Registering a business name confers no proprietary
rights.** It does not stop anyone else using the name, and it does not stop
anyone trade-marking it out from under you. It is a disclosure obligation — a
public record tying a trading name to an entity — not ownership.

If protecting **Campsite Studios** or **Minishift** actually matters, the
instrument is a **trade mark** through [IP Australia](https://www.ipaustralia.gov.au/),
in the software classes (broadly 9 and 42). That is a different, slower and more
expensive process. The ASIC availability checks above are **not** trade-mark
clearance and should not be read as such.

---

## 5. Do not post the Vercel URL

`minishift-zeta.vercel.app` is an autogenerated hostname. It reads as a
prototype, and when you move to a real domain the link in your best-performing
post is dead. Buy the domain before you post anything you care about; it is
cheap and it is on the critical path regardless.

---

## 6. Campsite Studios — the entity question. OPEN.

Decided 09 Aug 2026: the business trades as **Campsite Studios**, with
**Minishift as one product** under it. What is _not_ decided is whether Campsite
Studios is a trading name or a separate legal entity.

### Multiple products is not what drives this

The important thing first, because it removes a false reason to spend $636: **a
sole trader can hold as many registered business names as they like under one
ABN.** The studio-with-several-products structure works today, under
76 741 354 178, for $108. Nothing about wanting a second or third product
requires a company.

**What drives the choice is liability, not branding.**

### The two options

|            | Business name under the ABN                                               | Pty Ltd company                                                                                      |
| ---------- | ------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| What it is | A trading name on the existing sole trader                                | A separate legal entity                                                                              |
| ABN        | Keeps 76 741 354 178                                                      | **New ABN** for the company                                                                          |
| Up front   | **$108** (3yr) or $47 (1yr)                                               | **$636** ASIC registration, plus the business name if the trading name differs from the company name |
| Ongoing    | Renewal every 1–3 yrs                                                     | **$342/yr** annual review fee, forever                                                               |
| Tax        | Same personal return                                                      | Separate company tax return                                                                          |
| Admin      | None                                                                      | Director ID, registers, ASIC obligations                                                             |
| Liability  | **You are personally liable.** No separation between you and the business | Liability generally sits with the company, not you personally                                        |

(ASIC fees verified 09 Aug 2026 against
[Fees for commonly lodged documents](https://www.asic.gov.au/for-business-and-companies/forms-and-fees/all-fees/fees-for-commonly-lodged-documents/),
effective 1 July 2026. They are indexed annually — re-check before relying on
them. The earlier "$44 for three years" in this doc was stale.)

### Why this is a real question here, not a formality

Minishift stores **other businesses' employee personal information** — names,
contact details, availability, HR records, onboarding screenings. As a sole
trader, a data breach or a contractual claim reaches your personal assets,
because there is no legal separation between you and the business. That is the
entire substance of the decision, and it is why the disclaimer below has always
flagged it.

Against that: at the ~$500/mo target with a handful of customers, $636 + $342/yr
is a meaningful fraction of revenue, and a company adds permanent admin.
Reasonable people land in both places. Insurance is a third lever worth pricing
alongside it.

### The ordering consequence — this sits upstream of Stripe live mode

**A Stripe account's legal entity is not an editable field.** If Campsite Studios
later becomes a Pty Ltd, that is a **new Stripe account**, not a migration — and
a business bank account opened as a sole trader is the wrong account for a
company. So the real chain is:

> **entity decision → business bank account → Stripe live mode**

**This blocks nothing today.** The sandbox is throwaway under either outcome, and
the test-mode bootstrap, CLI login and end-to-end checkout verification are all
unaffected. It needs answering **before you activate payments**, not before you
write code.

### Open items if the answer is Pty Ltd

`Campsite Studios` being available as a _business name_ does not mean
`Campsite Studios Pty Ltd` is available as a _company name_ — different register,
different rules. Re-check before committing. Note `THE CAMPSITE PTY LIMITED`
already exists (it is a campground business, not software, but ASIC's name rules
are their own test).

---

## Disclaimer

This is a prepared checklist, not legal, tax or financial advice, and I am not a
licensed adviser. **The sole trader vs Pty Ltd choice in §6 is the live one**, and
it has real liability consequences for a product that stores other businesses'
employee records — an accountant is the right person to confirm it. The framing
that gets a useful answer is: _"I'm building a SaaS that stores employee personal
information for other small businesses, targeting around $500/month in revenue.
Should I incorporate?"_

## Sources

- [ABN Lookup — current details for ABN 76 741 354 178](https://abr.business.gov.au/ABN/View?abn=76741354178) (extracted 09 Aug 2026)
- [ASIC — check business name availability](https://connectonline.asic.gov.au/RegistrySearch/faces/landing/bn/SearchBnRegisters.jspx) (`Minishift` and `Campsite Studios` both available, checked 09 Aug 2026)
- [ASIC — fees for commonly lodged documents (INFO 30)](https://www.asic.gov.au/for-business-and-companies/forms-and-fees/all-fees/fees-for-commonly-lodged-documents/) (fees effective 1 Jul 2026, read 09 Aug 2026)
- [auDA Licensing Rules §2.4.4 — com.au eligibility](https://www.auda.org.au/au-domain-names/au-rules-and-policies/au-domain-administration-rules-licensing-2/) (read 09 Aug 2026)
- [IP Australia — trade marks](https://www.ipaustralia.gov.au/trade-marks)
- [Updating or cancelling your ABN — ABR](https://www.abr.gov.au/business-super-funds-charities/updating-or-cancelling-your-abn)
- [Applying for an ABN — ABR](https://www.abr.gov.au/business-super-funds-charities/applying-abn)
- [What you need for your ABN application — ABR](https://www.abr.gov.au/business-super-funds-charities/applying-abn/what-you-need-your-abn-application)
- [ANZSIC Class 5420 Software Publishing — ABS](https://www.abs.gov.au/statistics/classifications/australian-and-new-zealand-standard-industrial-classification-anzsic/2006-revision-2-0/detailed-classification/j/54/542/5420)
- [ANZSIC Class 7000 Computer System Design and Related Services — ABS](https://www.abs.gov.au/statistics/classifications/australian-and-new-zealand-standard-industrial-classification-anzsic/2006-revision-2-0/detailed-classification/m/70/700/7000)
- [Business industry code tool — ATO](https://www.ato.gov.au/calculators-and-tools/business-industry-code-tool-anzsic-coder)
