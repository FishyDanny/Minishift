# Minishift — Distribution Playbooks & Trackers

> M2 distribution work: cold outreach, SEO, community launch, and conversion tracking.
> Audience: Danny (founder-led sales). These are the playbooks that earn the AU$500/mo target.
> See [`ROADMAP.md`](../ROADMAP.md) M2 and [`GTM.md`](./GTM.md) for strategy.

---

## 1. Cold Outreach Playbook (#11)

### ICP (Ideal Customer Profile)

| Dimension      | Target                                                                                                     |
| -------------- | ---------------------------------------------------------------------------------------------------------- |
| Industry       | Hospitality (cafés, restaurants, bars), retail (boutiques, specialty shops), clinics (dental, physio, vet) |
| Staff count    | 5–50 shift-based employees                                                                                 |
| Location       | Australia (metro + regional)                                                                               |
| Current pain   | Spreadsheet rostering, group-chat shift swaps, compliance anxiety                                          |
| Tech comfort   | Uses a POS (Square/Kounta/Lightspeed), has a business email                                                |
| Decision maker | Owner-operator or venue manager                                                                            |

### Weekly cadence

- **Target:** 20–30 personalised touches per week
- **Mix:** 60% email, 30% LinkedIn DM, 10% phone/visit
- **Timebox:** 4–6 hours/week (founder-led, not a full-time SDR)

### Outreach sequence (5-touch, 14 days)

1. **Day 1 — Email (personalised):** Reference their venue, mention a specific rostering pain point, link to the landing page. No generic "hope this finds you well."
2. **Day 3 — LinkedIn connection request:** "Saw you run [venue] — building a rostering tool for hospo owners, would love to connect."
3. **Day 5 — Value email:** Share a rostering tip or compliance fact (e.g. "Did you know the 10-hour rest rule applies even if your staff agree to a clopen?"). No pitch.
4. **Day 10 — Case study / social proof:** "A café in [suburb] cut rostering time from 3 hours to 15 minutes with Minishift. Here's how."
5. **Day 14 — Breakup / last touch:** "I'll leave you alone after this — but if rostering is still a headache, the trial is free and takes 2 minutes to start."

### Email template (Day 1)

```
Subject: [Venue name]'s roster — 10 min to try something faster?

Hi [first name],

I saw [venue name] on [source] — [one specific, genuine observation about the venue].

I'm building Minishift, an auto-scheduler for AU small businesses that builds
compliant rosters in seconds (10-hour rest, 12-hour daily cap, 152-hour monthly
limit — all enforced automatically). It replaces the spreadsheet + group-chat
stack most cafés/restaurants use.

It's a free early access build at [landing URL]: there's no billing set up, so
there's nothing to pay and no card to enter. Takes 2 minutes to start.

Happy to jump on a 10-minute call if you want to see it live.

Cheers,
Danny
```

### Tracker fields

| Field               | Purpose                                       |
| ------------------- | --------------------------------------------- |
| Company name        | —                                             |
| Contact name + role | —                                             |
| Industry            | hospo / retail / clinic                       |
| Source              | Google Maps / Instagram / referral / LinkedIn |
| Touch 1–5 dates     | Date each touch was sent                      |
| Response?           | yes/no + notes                                |
| Trial started?      | date                                          |
| Converted to paid?  | date + tier                                   |
| Notes               | —                                             |

Track in a spreadsheet or a lightweight CRM (HubSpot free tier, Notion DB, or Google Sheets). Review weekly: which sources produce trials? Which touch converts?

---

## 2. Google Business Profile + Local SEO Baseline (#12)

### Google Business Profile

- **Claim/create** the Minishift GBP in the "Software company" category.
- **NAP:** Name = "Minishift", Address = (use a virtual office or home address hidden from display — service-area business), Phone = (business number or skip), Website = landing URL.
- **Description (750 chars):** "Minishift is the compliance-enforcing auto-scheduler for Australian small businesses. Build award-compliant rosters in seconds, let your team trade shifts in-app, and manage HR. A free early access build: nothing to pay, no card to enter."
- **Photos:** Upload the Minishift logo + 2–3 product screenshots (dashboard, roster view, shift-trading).
- **Posts (weekly):** Share a rostering tip, a compliance fact, or a product update. GBP posts expire after 7 days — keep them fresh.
- **Reviews:** Ask early trial customers for a Google review. Even 3–5 reviews put you ahead of 80% of GBP listings.

### Local SEO

- **Page title:** "Minishift — Rostering Software for Australian Small Business"
- **Meta description:** "Auto-scheduler with built-in award compliance for AU cafés, retail, and clinics. Free early access, no card to enter."
- **H1:** "Rostering Software for Australian Small Business"
- **Content pages to add (post-launch):**
  - "Rostering Software for [Industry]" (cafés, restaurants, retail, clinics) — 4 pages
  - "AU Award Compliance Guide for Small Business Rostering"
  - "Shift Trading vs Group Chat: Why Your Team Needs a Marketplace"
  - "Roster Templates for [Industry]" (free downloadable templates — lead magnet)
- **Backlinks:** Reach out to AU small-business blogs, hospo associations, and bookkeeper/accountant directories for guest posts or directory listings.
- **Technical:** Lighthouse SEO score ≥ 90 on the landing site (verified in #7). Submit sitemap to Google Search Console.

### Keywords to target

| Keyword                      | Volume (AU) | Intent                      |
| ---------------------------- | ----------- | --------------------------- |
| rostering software australia | Low         | Commercial                  |
| employee roster app          | Low–Med     | Commercial                  |
| shift trading app            | Low         | Commercial                  |
| award compliance rostering   | Very Low    | Commercial                  |
| free roster template         | Med         | Informational (lead magnet) |

Volume is low — that's fine. At $29–$69/mo, 1–2 customers/month from organic is meaningful. The real SEO value is the GBP + content pages building trust for cold-outreach prospects who Google you.

---

## 3. AU Small-Business Community Launch (#13)

### Strategy

Product Hunt is the wrong audience for SMB operators. Instead, launch in AU small-business communities where owners already are.

### Channels

1. **Facebook Groups:** "Australian Small Business Owners," "Hospitality Industry Australia," "Café Owners Australia," "Retailers Australia." Post genuinely helpful rostering content (not ads). After 2–3 value posts, mention Minishift as "the tool I'm building to solve this."
2. **Reddit:** r/AusFinance (rostering as a cost-control topic), r/smallbusiness, r/australia. Same approach — value first, mention later.
3. **LinkedIn:** Post weekly about the build journey, rostering compliance, and AU small-business operations. Tag relevant hospo/retail accounts.
4. **Partner referrals:** Reach out to 5–10 bookkeepers/accountants who serve hospo/retail clients. Offer a referral fee (one month free for the referrer, one month free for the referred).
5. **Local chambers:** Join 1–2 local business chambers (e.g. Inner West Sydney, Melbourne CBD). Attend a meetup. Mention Minishift when someone asks what you do.

### Launch checklist

- [x] Landing site live (#7, #8): on Cloudflare Pages at `s72-minishift-site.pages.dev`, not Vercel
- [ ] Google Business Profile claimed + populated
- [ ] 3 value posts drafted for Facebook Groups
- [ ] LinkedIn profile updated with Minishift link
- [ ] 5 bookkeeper/accountant outreach emails sent
- [ ] 1 local chamber joined
- [ ] Cold outreach tracker set up (#11)
- [ ] Trial→paid conversion tracking live (#14)

### Timeline

- **Week 1:** GBP + LinkedIn + 5 cold emails
- **Week 2:** First Facebook Group post + 5 more cold emails
- **Week 3:** First partner outreach + 5 more cold emails
- **Week 4:** Review: how many trials? From which channel? Adjust.

---

## 4. Trial → Paid Conversion Tracking (#14)

### Funnel stages

```
Visitor → Landing page → Signup (trial) → First roster → First publish → Invite staff → Paid
```

### Events to track

| Event                     | Source                                                 | Tool      |
| ------------------------- | ------------------------------------------------------ | --------- |
| Landing page visit        | Vercel Analytics or Plausible                          | Free tier |
| Signup (trial start)      | `companies` table, `plan='trial'`                      | DB query  |
| First roster created      | `rosters` table, first row per company                 | DB query  |
| First roster published    | `templates` table, `template_status='published'`       | DB query  |
| First staff invited       | `invite_codes` table                                   | DB query  |
| Trial → paid              | `companies.plan` transition trial→small/pro            | DB query  |
| Churn                     | `subscription_events`, `customer.subscription.deleted` | DB query  |
| Trial expiry (no convert) | `companies.plan='trial'` AND `trial_ends_at < now()`   | DB query  |

### Weekly metrics review

Run these queries (or build a simple `/admin/metrics` view):

1. **New trials this week:** `SELECT count(*) FROM companies WHERE plan='trial' AND created_at > now() - interval '7 days'`
2. **Trial → paid conversion (last 30 days):** trials that transitioned to small/pro within 14 days of signup
3. **Active paid customers:** `SELECT count(*) FROM companies WHERE plan IN ('small','pro') AND subscription_status='active'`
4. **MRR:** `SELECT plan, count(*) FROM companies WHERE subscription_status='active' GROUP BY plan`
5. **Churn this month:** `SELECT count(*) FROM subscription_events WHERE event_type='customer.subscription.deleted' AND created_at > date_trunc('month', now())`

### Conversion targets

| Metric        | Target                                   |
| ------------- | ---------------------------------------- |
| Trial → paid  | ≥ 10%                                    |
| CAC           | ≤ 3 months MRR (≤ $90 Small, ≤ $210 Pro) |
| Payback       | ≤ 90 days                                |
| Monthly churn | ≤ 5%                                     |

### Re-assessment gate

After **20 trials**, review:

- If conversion < 10%: the problem is positioning/value, not price. Revisit ICP and messaging before touching price.
- If conversion ≥ 10% but churn > 5%: the product isn't sticky enough. Investigate the drop-off point (first roster? first publish? first invite?).
- If both are healthy: scale outreach volume.

---

## References

- [`ROADMAP.md`](../ROADMAP.md) M2
- [`GTM.md`](./GTM.md) — full go-to-market strategy
- [`PRICING.md`](./PRICING.md) — tiers, trial logic, experimentation
- [`PRODUCT_OVERVIEW.md`](./PRODUCT_OVERVIEW.md) — product narrative for outreach
- Issues: #11, #12, #13, #14
