# Product

<!-- impeccable:product-schema 1 -->

Scope: the Minishift marketing site (`minishift-site/`) only. The product app (`client/`) is out of scope. Every fact below was taken from this folder's README, `src/content.ts`, `src/config.ts` and live copy, and from the repo's `docs/PRODUCT_OVERVIEW.md` and `docs/GTM.md`. It was not confirmed in an interview: the redesign brief (`Dev/design/REDESIGN-BRIEF.md`) says to build it from the repo's own material and not to invent facts, and no one was available to answer questions. Inferences are marked "(inferred)".

## Platform

web

## Stack

Existing codebase: static Vite + React 18 + Tailwind CSS v4, three HTML entry points (`/`, `/pricing/`, `/privacy/`) plus a static `public/404.html`. Fonts must be self-hosted (no font CDN, no third-party scripts). Served by Cloudflare Pages with a strict CSP in `public/_headers`.

## Users

Owner-operators and managers of Australian venues and practices with shift staff: cafes, bars, restaurants, retail, gyms, clinics. The roughly 5 to 100 shift-worker range is stated; the tightest first fit is 5 to 25 people (README, GTM). The person who builds the roster today, in a spreadsheet or on a paper chart, and who mediates shift swaps by hand. They are worried about someone working too many hours or too little rest. They arrive from search, a bookkeeper's referral, or a hospitality owners' community (`launch/` drafts, GTM) and are time-poor. (Reading context inferred: most likely at a back-office desk or on a phone between services.)

A secondary audience is the staff themselves, who see only their own part of the roster; the marketing site does not address them directly.

## Product Purpose

Minishift is an auto-rostering product for Australian small businesses with shift workers. It builds the week and refuses roster proposals that would breach the three limits its solver documents: a 12-hour daily cap, a 152-hour monthly cap and a 10-hour rest requirement. It also puts availability, shift swaps, bidding on open shifts, invite-code onboarding and the people paperwork (policies, acknowledgements, onboarding checklists) beside the roster. Success for this site is a visitor who understands that in seconds and takes the one action the current build offers.

## Positioning

The limits are enforced inside the solver, so a breaching roster is never proposed, as opposed to a spreadsheet that can only add hours or a tool that warns after the fact. It is a rostering control, explicitly not an award-interpretation, payroll or legal service. Run personally by one Australian founder; no enterprise sales motion.

## Operating Context

The weekly roster is built by hand: spreadsheet, paper wall chart, group chat for swaps. The manager has to remember every limit while juggling availability, roles and coverage. Minishift replaces that weekly construction step. The site's call to action is a deploy-time setting with three states: register interest by email (the default), book a 20-minute walkthrough (when `VITE_CONTACT_URL` is set), or get free early access at the product app's `/register` (when `VITE_BACKEND_LIVE=true`). The site must never offer a sign-up that cannot complete.

## Capabilities and Constraints

- Free early access build: no billing is set up, so there are no prices, plan tiers, trial, upgrade prompts or card entry anywhere on the site. Nothing is promised about future pricing. Every feature is included during early access. Things may change; feedback goes to hello.campsitestudio@gmail.com.
- Features named in copy: auto-scheduler with the three limits; availability, shift trading and bidding; roster templates and invite-code onboarding; four roles (employee, team leader, manager, admin) with scoped permissions; policies, acknowledgements, onboarding and offboarding checklists, employee profiles.
- Not offered: payroll, time clock, award interpretation, legal advice. Not an enterprise product. Production hosting region is not yet published.
- Never mention Premium or Monitor. Never claim it "enforces" or interprets an award.
- Routes and URLs stay: `/`, `/pricing/` (the early access page; the path is kept so old links work), `/privacy/`, 404. Anchors `#product`, `#features`, `#pricing`, `#faq` stay.
- Banned by tests: prices ("A$"), the word "trial", "upgrade", "planned pricing", "Premium", "Monitor", award claims. Banned by `check:generic`: stock AI phrases, glassmorphism blur, gradient text, purple-to-blue gradients.
- Privacy promises: no forms, accounts, cookies or local storage on the marketing site; no analytics or tracker; Cloudflare may keep ordinary request logs; the product at minishift.campsitestudios.net is separate and has its own policy.
- Terminology: "solver", "roster", "shift", "swap", "bid", "documented limits", "free early access". Australian English throughout.

## Brand Commitments

Name: Minishift. Australian English (en-AU). Voice is plain and candid about limits ("Plain answers, including where the current product stops"). The old look (forest green and cream, high-contrast serif, clay-red accent, hard offset shadow card) and the first redesign (a duplicate docket book) are deliberate anti-references, not commitments. The docket book is superseded because NoticeKit's carbon-duplicate receipt book owns that idea; this site's world must not echo any sibling Campsite Studios site's world.

## Evidence on Hand

- The three documented limits and what the solver does with them (`src/content.ts`).
- No testimonials, customer logos, user counts, benchmarks or case studies exist and none may be invented.
- The home-page "roster check" card is an illustration of the documented limits, labelled as such in the copy ("not legal or award interpretation"). Any demonstration built from it must stay labelled illustrative.
- A quote "Distribution is the bottleneck, not the product." attributed to the "Minishift product roadmap" sits in the problem section today. It is kept as live copy; whether it should stay on a public page is an owner decision.
- The product app has real screenshots in `docs/screenshots/` (repo root), but most show an older visual identity; they are not used on the marketing site.

## Product Principles

1. Say what the limits are and where they stop. Honesty about scope (not award interpretation, not payroll) is the trust mechanism.
2. The refusal is the product. Show the solver saying no, concretely, before describing anything else.
3. Never offer what cannot complete: every action on the page is real for the build it ships in.
4. Written for an owner who knows their venue and not software: concrete weeks, shifts and hours, not abstractions.

## Accessibility & Inclusion

WCAG AA contrast, visible focus states, full keyboard use, and `prefers-reduced-motion` support are required (redesign brief). Readable on a phone at 390px wide. Plain-language copy.
