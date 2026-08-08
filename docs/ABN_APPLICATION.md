# ABN application — prepared answers

> Everything the ABN application asks that can be decided in advance, decided.
> Fill this in at **[abr.gov.au](https://www.abr.gov.au/)** — the application is
> **free**. Search results are full of agents charging $50–$100 to type the free
> form for you. The government does not charge, and never will.
>
> Structure decided: **sole trader**. GST: **not registering yet**.

---

## Where the application is parked

The live application is open in Chrome on **step 2 of 6**.

**The ABR session times out, and a timeout loses the whole application.** An
earlier attempt died exactly this way during a pause to look up a previous ABN:
the next click landed on "Your session has timed out" and the application had to
be restarted from screen one. An in-progress application is not durable state —
it only persists if you explicitly save it and keep the reference number
(see [Saving your ABN application](https://www.abr.gov.au/business-super-funds-charities/applying-abn/saving-your-abn-application)).

You **can** save an application and return to it as many times as you like
before an expiry date. Saving issues three things you must record: a **reference
number**, a **password**, and an **expiry date**. Let the expiry pass and
everything saved is lost anyway.

The catch is that no Save control appears on steps 1–2 — the only buttons there
are Cancel and Next — so the early screens are exactly the stretch where an idle
pause destroys the application, and they are the screens you are on when you go
hunting for a forgotten ABN.

Practical consequence: have every answer ready **before** starting, get past the
early steps without pausing, then save as soon as the option appears and write
down all three values.

**Step 1 — ABN entitlement: complete and locked.** The ABR states these cannot
be changed once you pass the confirmation screen, and they were approved before
proceeding:

| Question                                           | Answer                    |
| -------------------------------------------------- | ------------------------- |
| Type of entity                                     | Individual (Sole trader)  |
| Will your activities be carried out in Australia?  | Yes                       |
| Have you started or are you taking steps to start? | Yes                       |
| Nature of activity                                 | In the form of a business |
| Doing things consistent with running a business?   | Yes                       |

Those four determine **entitlement**, and the ABR can later ask you to evidence
that you commenced from the start date you give. All of it is evidenceable: a
built product, a public site, defined pricing, this plan.

**Step 2 — Application detail: radios set, one field outstanding.**

| Question                             | Answer |
| ------------------------------------ | ------ |
| Currently have or previously had ABN | Yes    |
| Wish to apply/reapply for an ABN     | Yes    |
| Have a Tax File Number               | Yes    |
| Wish to apply for a TFN              | No     |

Outstanding: **your previous ABN number**. The field is not marked mandatory,
but the ABR warns that not quoting it may delay registration, and they
cross-match regardless — so fill it. If you do not have it to hand, look it up
by name at [ABN Lookup](https://abr.business.gov.au/).

**Steps 3–6 are yours.** From here essentially every field is personal identity
data: legal name, date of birth, address, phone, TFN. Step 6 is the binding
Declaration. Use the prepared answers below for the business-side fields.

---

## What I could not do for you, and why

Two things in this application are yours to do personally:

1. **The declaration on the first screen.** "I agree to provide true and correct
   information" carries a penalty of up to **$12,600** for a false or misleading
   statement. That is a personal legal attestation, not a form field.
2. **Your TFN, date of birth and identity details.** Entering government ID
   numbers on your behalf is a line I do not cross, whoever asks.

Everything below is the rest of it, so those two steps are all that is left.

---

## 1. Before you start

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

## 2. Prepared answers

| Field                      | Answer                             | Why                                                                                                          |
| -------------------------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Entity type                | **Individual / Sole trader**       | Decided. Free, no ASIC step, ABN usually immediate.                                                          |
| Reason for application     | **New business**                   |                                                                                                              |
| Entity legal name          | **Your own full legal name**       | A sole trader's legal entity _is_ the person. "Minishift" is a trading name, registered separately — see §4. |
| Date ABN required          | **The date you started, or today** | Cannot be more than 6 months in the future. Do not backdate it to before you genuinely began.                |
| Main business activity     | **Software publishing**            | Type "software" into the activity search and pick this. Maps to **ANZSIC 5420**.                             |
| Business address           | Your residential address           | Sole traders normally use home. It becomes semi-public — see §3.                                             |
| Postal address             | Same                               |                                                                                                              |
| Business email             | `daniel.liu8750@gmail.com`         | Passes the prefix rule above.                                                                                |
| GST registration           | **No**                             | Threshold is $75,000/yr turnover; the target is ~$6,000/yr. Add it later in minutes.                         |
| PAYG withholding           | **No**                             | Only needed once you pay employees.                                                                          |
| Business name registration | **Not here**                       | Different registry — see §4.                                                                                 |

### Why 5420 and not 7000

ANZSIC **5420 Software Publishing** covers creating and disseminating
**ready-made, non-customised** software. **7000 Computer System Design and
Related Services** covers _customised_ software and consulting.

Minishift is one standard product sold by subscription, identical for every
venue. That is 5420. Picking 7000 would describe a consultancy, which is a
different business and a different set of expectations if anyone ever looks.

---

## 3. Your home address becomes semi-public

An ABN puts your details on the public
[ABN Lookup](https://abr.business.gov.au/). For a sole trader working from home,
that means your home address is associated with the business.

You can request **non-disclosure** of ABN details, but note the ordering: in most
cases you must get the ABN first and then apply for non-disclosure, which means
the details are public in the interim. Only if you have exceptional circumstances
can the two be lodged together.

This is a genuine reason some people incorporate or use a registered office
address instead. Worth knowing before you press submit, not after.

---

## 4. What comes next, in order

1. **ABN** — free, today, this document.
2. **Business name "Minishift"** — separate registration with ASIC, **$44 for
   three years** (or ~$19 for one). A sole trader trading under anything other
   than their own legal name must register it. This is what lets you invoice as
   Minishift.
3. **Business bank account** — needs the ABN. Keeps business and personal money
   separate, which matters at tax time and is a Stripe prerequisite.
4. **Stripe** — needs the ABN and the bank account. Unblocks #76 and turns
   billing on. See `docs/DEPLOY.md` §2.4 for what the code does until then.
5. **Domain** — independent of all the above, and worth doing before any
   LinkedIn post. See the note in §5.

---

## 5. Do not post the Vercel URL

`minishift-zeta.vercel.app` is an autogenerated hostname. It reads as a
prototype, and when you move to a real domain the link in your best-performing
post is dead. Buy the domain before you post anything you care about; it is
cheap and it is on the critical path regardless.

---

## Disclaimer

This is a prepared checklist, not legal, tax or financial advice, and I am not a
licensed adviser. The sole trader vs Pty Ltd choice in particular has real
liability consequences for a product that stores other businesses' employee
records — an accountant is the right person to confirm it. The framing that gets
a useful answer is: _"I'm building a SaaS that stores employee personal
information for other small businesses."_

## Sources

- [Applying for an ABN — ABR](https://www.abr.gov.au/business-super-funds-charities/applying-abn)
- [What you need for your ABN application — ABR](https://www.abr.gov.au/business-super-funds-charities/applying-abn/what-you-need-your-abn-application)
- [ANZSIC Class 5420 Software Publishing — ABS](https://www.abs.gov.au/statistics/classifications/australian-and-new-zealand-standard-industrial-classification-anzsic/2006-revision-2-0/detailed-classification/j/54/542/5420)
- [ANZSIC Class 7000 Computer System Design and Related Services — ABS](https://www.abs.gov.au/statistics/classifications/australian-and-new-zealand-standard-industrial-classification-anzsic/2006-revision-2-0/detailed-classification/m/70/700/7000)
- [Business industry code tool — ATO](https://www.ato.gov.au/calculators-and-tools/business-industry-code-tool-anzsic-coder)
