# Minishift product audit

> Quality-pass audit, phase 1 (audit only, nothing fixed).
> Audited commit: `main` at `959a0e7`, which is what is deployed. The live
> bundle hash at https://minishift.campsitestudios.net (`main.f948a570.js`) is
> identical to a local production build of this commit.
> Date: 29 September 2026.

## Who it's for

The owner-operator of a single Australian cafe, gym or small clinic with 5 to 25
casual and part-time staff. They build next week's roster on Sunday night in a
spreadsheet, then field swap requests in a group chat. They want a roster that
fills itself and does not put anyone on a 12-hour day or a 9-hour turnaround. It
has to cost less than per-seat tools once they pass about 8 staff.

## Core job

"Turn next week's open shifts into a filled roster that respects my hour and
rest limits, and get it to my staff."

The intended flow:

1. Sign up with a venue name. A 14-day trial starts, with no card.
2. Check the venue limits in Settings (12h per day, 152h per month and 10h
   rest by default, plus the venue timezone).
3. Invite staff with single-use role codes. Staff register with the code.
4. Staff enter their availability, including repeating windows.
5. The manager creates the week's open shifts on the Roster page, or applies a
   template.
6. The manager runs the Auto-Scheduler for the month. OR-Tools CP-SAT assigns
   shifts within availability and the three limits, and lists what it could
   not fill.
7. The manager reviews the week on the Roster page and publishes it. Staff see
   their shifts on their dashboard calendar.
8. Afterwards, staff trade shifts and bid on open ones, and the manager
   approves.

On `main`, steps 5 and 7 are broken in the UI. See Broken 2 to 4.

## Current state

### Verified by running it

The checks below ran in the worktree on Windows, Node 24, after `npm ci` in
the repo root, `shared/`, `server/` and `client/`.

| Check             | Command                                                                                         | Result                                                                                                                                                                    |
| ----------------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Server tests      | `npm --prefix server test`                                                                      | **38 suites, 384 tests, all passed** (37.7s)                                                                                                                              |
| Client tests      | `CI=true npm --prefix client test -- --watchAll=false`                                          | **2 suites, 15 tests, all passed**                                                                                                                                        |
| Scheduler tests   | `docker exec mslocal-scheduler python -m unittest test_scheduler.py` (Python 3.11, pinned deps) | **23 tests, OK**                                                                                                                                                          |
| Server type check | `cd server && npx tsc --noEmit`                                                                 | clean                                                                                                                                                                     |
| Client type check | `cd client && npx tsc --noEmit`                                                                 | clean                                                                                                                                                                     |
| Lint              | `npm run lint`                                                                                  | 0 errors, 35 warnings (unused vars)                                                                                                                                       |
| Format            | `npm run check-format`                                                                          | fails on 353 files on this Windows checkout. This is line endings only (`core.autocrlf=true`, Prettier wants `lf`). `npx prettier --check --end-of-line auto ...` passes. |
| Audit             | `npm audit --omit=dev`                                                                          | server: 5 (2 high: `path-to-regexp`; 3 moderate: `body-parser`, `qs`, `ip-address`), all fixable with `npm audit fix`. The client reports several highs.                  |

Not run: the Python black, isort and flake8 steps from CI, and the Cypress e2e
suite.

On the host's Python 3.13, the scheduler tests fail with a protobuf
gencode/runtime mismatch in the user's global site-packages. That is
environmental, and the same tests pass in the container.

`docs/DEPLOY.md` §7 still says "287 tests". The real count is now 384.

### Works (clicked through or driven with Playwright on the local production stack)

- Landing page, register, login and logout. Sessions use an HttpOnly cookie
  through the `/api` proxy.
- Invite codes: generated through the API, then staff register with them.
- Availability entry, including daily repeats.
- Settings page (limits and timezone). HR Center, Onboarding Portal checklist,
  Employees directory, Billing and Profile pages all render with real data or
  honest empty states.
- The Auto-Scheduler solves and saves assignments. The "Could not be filled"
  list and the constraint panel reflect the venue's configured limits.
- Bid placement rejects another company's shift ("Shift not found"). Bidders,
  HR, settings and blocklist are scoped by `req.user.company_id`.
- The MUI dialog focus trap works. Tab cycles inside the New shift dialog, and
  Escape closes it and returns focus to the trigger.
- Live site: `/`, `/login` and `/register` load with no console errors at 1440
  and 375 wide. The live backend answers, because `/api/billing/subscription`
  returns 401 without a cookie.

### Demo video

`media/minishift-demo.mp4` is 1:38 at 1600x900, recorded 13 August. It lives
only in the original checkout and is gitignored. It **does not match `main`**.
It shows three things that exist only on the unmerged branch `site-merge`,
commit `bb2e976` ("wip: onboarding, roster publishing and getting-started"):

- a "Get your first roster live" six-step checklist on the dashboard
- a "Load a sample week" button
- a Publish dialog with a real compliance summary

On `main`, the dashboard shows only a profile accordion and a calendar, and
Publish is a mock (Broken 3). `docs/SOFT_LAUNCH.md`, referenced by the brief,
also exists only on `site-merge`.

### Parallel work to avoid colliding with

Another session's branch is `fix/tenant-scoping` in the original checkout, with
about 28 uncommitted files. It is changing tenant scoping in:

- `app.ts`
- controllers: `auth`, `availability`, `roster`, `schedule`, `shift`,
  `template` and `users`
- repositories: `roster`, `shift` and `template`
- services: `roster`, `shift`, `template` and `user`
- `shared/types/template.types.ts`, and their integration tests
- new files: `db/migrations/010_template_tenancy.sql`,
  `data-access/tenancy.repository.ts`, `utils/tenant.ts` and
  `tests/integration/tenancy.routes.test.ts`

Later quality-pass work should stay out of those files until that branch lands.

## Broken or unfinished

1. **Blocker: cross-tenant reads and writes (tenant isolation broken).** Many
   controllers trust a `companyId` or record id sent by the client instead of
   `req.user.company_id`. These probes were verified on the local stack, logged
   in as the admin of a second company ("Harbour Gym") against the first
   ("Laneway Coffee"):
   - `GET /api/user/get-employees?companyId=<A>` returns A's staff names and
     emails (`users.controller.ts:26-38`).
   - `GET /api/auth/profile/<A user id>` returns A's profile. This needs any
     authenticated role (`auth.controller.ts:143-147`).
   - `PATCH /api/user/<A staff id>/change-role` succeeded: B promoted A's
     employee to team leader (`users.controller.ts:4-10`,
     `user.service.ts:5-15`, no company check).
   - `GET /api/shifts/unassigned?company_id=<A>` and
     `GET /api/shifts/shift-id/<id>` return A's shifts.
   - `POST /api/shifts/createShiftNoRoster` with `companyId=<A>` created a
     shift inside A.
   - `POST /api/scheduler/generate-schedule` with `company_id=<A>` ran A's
     solver and assigned A's staff.

   The landing page promises "Tenant isolation by design"
   (`client/src/pages/Home.tsx:86`). Most of this is what `fix/tenant-scoping`
   is fixing. Once it lands, re-run these six probes; `getProfile`,
   `changeUserRole` and `getAssignableUsers` are in files it touches but should
   be confirmed.

2. **Blocker: unauthenticated monitoring consent.** `POST /api/monitor/consent`
   (`monitor.routes.ts:117`) has no user auth. Its bootstrap guard
   (`monitor.routes.ts:133-149`) passes everyone when billing is disabled, and
   billing is disabled in production. A request with no cookie created a consent
   row for an employee and returned a signed agent token (verified locally).
   This fabricates a surveillance-consent record, which is a legal liability
   even though the capture agent is not shipped. It is not in the tenant-scoping
   branch's files.

3. **Blocker: "New shift" on the Roster page always fails.** The client sends
   `rosterId: -1` (`client/src/pages/Sidebar/AssignShift.tsx:218-224`). The
   insert then violates `shifts_roster_id_fkey` and the API returns 500. The
   modal stays open with an error toast. Reproduce on a fresh company: Roster,
   then New shift, then Add shift.

4. **Blocker: Publish is a mock.** `PublishRosterModal.tsx:51-73` hard-codes a
   warning: "Jordan T. closes Mon 21:00 and opens Tue 06:00 (9h gap)". It
   computes total hours as `shifts x 5` and labour cost as `shifts x $197`. It
   says "Staff will be notified by email + push", but there is no email or push
   code anywhere. "Publish anyway" (`AssignShift.tsx:523-529`) only shows a
   "Roster published. Staff notified." toast and persists nothing. The real
   publish service and migration 009 exist only on `site-merge`.

5. **Major: scheduler output is invisible on the Roster page.** The Roster page
   only lists shifts attached to a roster. After a solve that assigned 14
   shifts, "Open in roster" showed week 5-11 October as "No shifts" and "No
   rosters published yet". Staff do see their assignments on their dashboard
   calendar.

6. **Major: daylight-saving errors in scheduling.** There are two verified
   causes.
   - `schedule.controller.ts:26` computes the venue offset once, at
     `new Date()`, and applies it to the whole month. A run on 29 September
     (AEST, +10) treated October shifts (AEDT, +11) as an hour early. The
     solver reported an 11:00 shift as 10:00, and the "Could not be filled"
     table showed a 06:00 open as 05:00.
   - Repeating availability is expanded in fixed UTC steps. A daily window
     entered as 06:00 AEST on 1 October becomes 07:00 local after the
     4 October changeover (DB rows checked).

   In this run, all seven unfilled 06:00 opening shifts came from the
   availability seed entered in AEST, so this is not a pure solver failure.
   Every NSW, VIC, SA, TAS and ACT venue hits both bugs twice a year.

7. **Major: the solver has no fairness term.**
   `server/microservices/python-autoscheduler/constraints.py:362-381` maximises
   the number of filled shifts only. With four staff available all day, it gave
   all 14 shifts it filled to one person (70 hours in seven days). That is
   inside the three configured limits, but no venue would publish it, and it
   passes 38 ordinary weekly hours. The file's own comment admits it.

8. **Major: billing surfaces pretend to charge while billing is off.** In
   production (no Stripe), the Billing page shows two "Choose" buttons
   (`client/src/pages/Billing.tsx:296`) that return "Billing is not configured
   on this server." Every page shows a "14 days left, upgrade to keep rosters
   publishing" banner with "Upgrade to Pro". When it reaches 0, nothing
   happens, because the gate is open. The landing FAQ says "manage or cancel in
   the self-serve Stripe portal". This conflicts with the quality-pass rule
   against checkout buttons that pretend to charge.

9. **Major: false or unbacked claims on the live landing page**
   (`client/src/pages/Home.tsx:75-93`).
   - "Tenant isolation by design" is disproven by Broken 1.
   - "Audit trail on every change... each roster version, swap and
     assignment is recorded": there is no audit table on `main`.
   - "Postgres with nightly backups": there is no backup configuration in the
     repo. The Pi could not be checked, as it is off limits.
   - "The system refuses to let you publish a roster that breaches a rule":
     Publish is a mock (Broken 4), and manual assignment allows it.

   The `site-merge` fixes for false claims landed in `minishift-site/`. The live
   domain serves the CRA `client/src/pages/Home.tsx`, so merging `site-merge`
   alone does not fix the live page.

10. **Major: award claim in product.** The Add shift dialog says a break "meets
    Hospitality Award requirements" (`AddShiftModal.tsx:279`). GTM.md §3 says
    not to claim award interpretation. `docs/DISTRIBUTION.md` §2 also drafts
    "Build award-compliant rosters" for the Google Business Profile.

11. **Major: fabricated data in live UI paths.**
    - The Add shift location list is hard-coded to "Brew & Co — Surry Hills" and
      "Brew & Co — Newtown" for every company
      (`client/src/components/roster/types.ts:92-95`).
    - Bids shows sample open shifts and bids when the API errors
      (`client/src/pages/Bids.tsx:903-905, 918-920`).
    - Worse, when a real open shift has zero bidders, the manager sees three
      invented bidders with one pre-selected (`Bids.tsx:1096-1109`).
    - Shift Trading shows sample rows on error
      (`ShiftTrading/ShiftTrading.tsx:1088-1101`).
    - The Billing Pro card promises "Multi-location teams" and "Priority
      support" (`Billing.tsx:58-63`). Neither exists: one company is one venue,
      and renaming a workspace is "not available yet".

12. **Major: no account recovery and no email at all.** There is no
    forgot-password route and no mail dependency. Staff are never told they
    have been rostered, so they have to open the app and look.

13. **Minor: staff see a "Policies" link that 403s.** `GET /api/hr/policies` is
    manager-only (`server/src/routes/hr.routes.ts:45-50`). Employees see a
    console 403 on `/policies`.

14. **Minor: team leaders can open Roster and Templates, but every write
    403s.** The client allows team leaders on those routes
    (`client/src/router.tsx`, `teamLeaderUp`). Every write in
    `server/src/routes/shift.routes.ts` and `roster.routes.ts` requires Manager
    or Admin.

15. **Minor: registering does not sign you in.** `Register.tsx:49` redirects to
    `/login` after 0.9s with no message, so a new owner types their
    credentials twice.

16. **Minor: operational gaps.**
    - `docker-compose.yml` hard-codes `container_name` and host ports 5432,
      6379, 3080, 3081 and 3000. It collides with other stacks: `minishift-*`
      and `msverify-*` containers were already running on this machine.
    - No `.gitattributes`, so Windows checkouts fail `check-format`.
    - `jest.config.ts` at the root is stale (documented).
    - README still says HR and Monitor are "planned". ROADMAP and FEATURES say
      built.

17. **Minor: live metadata is wrong.** `og:url` and `og:image` point at
    `minishift-zeta.vercel.app`, not the live domain
    (`client/public/index.html:38-40`). `/sitemap.xml` returns the SPA HTML.
    The HTML response carries no HSTS, CSP or X-Frame-Options headers (helmet
    covers API responses only).

18. **Minor: the owner defaults to "casual".** The owner's `employment_type` is
    `casual` on signup.

## UX weak spots

1. **Mobile is broken on every signed-in page.** At 375 wide, every app page
   scrolls sideways (document width 456 to 495px). The culprit is the top bar:
   the search pill, bell and user chip do not collapse
   (`client/src/components/AppShell/Topbar.tsx`), and the dashboard calendar
   table is 1090px wide. The landing page also overflows (415px).
2. **Cards render as pills.** `SectionCard.tsx:30` passes `colors.radii.md`
   (10) as a number inside `sx`. MUI multiplies it by `shape.borderRadius`
   (8), giving 80px corners that clip headings on mobile ("onfiguration",
   "eek view").
3. **No first-run path on `main`.** After signup the dashboard is a collapsed
   "My Profile" accordion and an empty calendar. There is no next step, no
   sample data, and trying the scheduler means registering several staff
   accounts by hand. The checklist and sample week in the video are unmerged.
4. **Contrast.** Sidebar section labels and keyboard hints are `#a1a1aa` on
   white, a 2.56:1 ratio, failing AA. Axe reports 7 to 17 colour-contrast
   nodes per page.
5. **Unlabelled controls.**
   - The top-bar bell and the calendar prev/next icon buttons have no
     accessible name (axe `button-name` on every page).
   - The "My Shifts" select and the Employees filters have no label
     (`aria-input-field-name`).
   - The onboarding progress bar has no name.
   - There is no skip link: the first six Tab stops are sidebar items.
6. **Desktop chrome on phones.** Keyboard-shortcut chips (Ctrl 1, ⌘N, ⌘P) show
   on touch screens.
7. **Developer page in customer navigation.** "Modals & Elements" (a component
   gallery) sits in the admin sidebar (`navConfig.ts:88`).
8. **Wasted space.** There is a large blank band (about 100px) between the
   trial banner and every page heading.
9. **Visual identity is generic.** Indigo `#4f46e5` primary, Inter, and a
   generic SaaS landing page with a fake browser-chrome product mock-up instead
   of a real screenshot. Nothing says "Australian hospo".

## Competitors

Prices were checked on 29 September 2026 on the vendors' own pages where
possible. All are ex-GST.

| Product    | Price for a 10-staff venue                                                                                                                       | Notes                                                                                 |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------- |
| Deputy     | Lite A$6.75, Core A$8.75, Pro A$13 per user per month, with an A$30 minimum per month. HR add-on A$3.50 per user. About A$68 to A$130 per month. | Market default. Has award interpretation, timesheets, a mobile app and notifications. |
| RosterElf  | Core A$8, Full Suite A$10 per employee per month (A$6 or A$7 annual), minimum 3 staff. 15-day trial. About A$80 to A$100 per month.              | AU-built, SMB-focused. Full Suite includes HR, onboarding and contracts.              |
| Tanda      | Bundle A$12.80 per user per month (HR, payroll and workforce management). Modules are quote-only.                                                | Award engine and payroll. Sales-led.                                                  |
| Connecteam | Free for up to 10 users. Paid tiers are about US$35 to US$119 per month per hub.                                                                 | The price floor for tiny teams. No award interpretation.                              |
| foundU     | A$12 to A$15 per user per month, with about an A$400 per month floor.                                                                            | Mid-market.                                                                           |
| Humanforce | Quote only.                                                                                                                                      | Enterprise.                                                                           |

Where Minishift is genuinely different:

- **Flat price per venue.** A$29 for up to 25 staff is cheaper than every
  per-seat tool from about 5 staff up.
- **Limits are hard constraints inside the solver.** Deputy's auto-scheduling
  warns about breaches. Minishift's CP-SAT model cannot produce a breaching
  assignment and says which shifts it could not fill.

It is behind on things buyers consider table stakes: staff notifications, a
mobile experience, timesheets and clock-in, leave requests, payroll export
(Xero, MYOB, KeyPay) and award pay rates. Connecteam's free tier undercuts it
for teams of 10 or fewer.

## Monetisation model

- **Who pays:** the venue owner, per company, monthly, in AUD.
- **Planned pricing (keep):**
  - 14-day trial, no card.
  - Small A$29 per month, up to 25 staff, rostering.
  - Pro A$69 per month, up to 100 staff, adds HR (policies and
    acknowledgements, onboarding and offboarding, screenings, violation feed).
  - No Monitor or Premium tier while the capture agent lacks legal sign-off.
- **Why they would pay:** it saves the Sunday-night rostering session and
  avoids rest-gap and long-day mistakes, at a third to half of Deputy's price
  for a 10 to 25 person venue.
- **What stays free:** the trial. It is worth considering a free tier for 5
  staff or fewer, as a response to Connecteam, once Small has paying
  customers.
- **Gates before charging anything:**
  1. Tenant isolation fixed and re-probed (Broken 1 and 2).
  2. ABN and Stripe live mode, both owner-only and already tracked (#76).
  3. Terms of service and a privacy policy. The app stores employee names,
     emails, availability and screening status, and the onboarding checklist
     asks for right-to-work documents.
  4. Account recovery (password reset) and at least transactional email.
  5. Verified backups with a tested restore.
  6. Copy that says "enforces the limits you set", never "award-compliant" or
     "prevents Fair Work breaches".
  7. GST: the business is under the A$75k threshold, so prices are
     GST-free until registration (PRICING.md §6).

## Signature features

1. **"Why couldn't this shift be filled?"** For each unfilled shift, name the
   staff member and the rule that ruled them out. For example: "Sara: would
   exceed 12h on Tue", "Alex: 9h since Mon close", "Lisa: not available before
   07:00". The solver already knows this and the page already has the
   "Could not be filled" table. No SMB competitor explains infeasibility; they
   just warn.
2. **A publish receipt.** A saved, dated record on each publish: the limits in
   force, every shift and person, the hours per person, and "0 rule breaches"
   or the named overrides. It can be shown to staff and kept for the owner's
   records. It turns "the solver refuses breaches" into something the owner
   can point to. It builds on the `roster_publishing` and `roster-audit` work
   on `site-merge`, and must be worded as a record of the owner's own limits,
   not as legal advice.

## Revenue potential

**Score: 4 / 10.**

- **Market:** the market is real and large. There are tens of thousands of AU
  cafes, gyms and clinics with shift staff, and willingness to pay is proven
  by Deputy, RosterElf and Tanda. Flat A$29 to A$69 is a genuine price
  advantage from about 5 staff.
- **Distance to chargeable:** the product is further from chargeable than its
  docs suggest.
  - Tenant isolation is broken on the deployed build.
  - The two most visible steps of the core job (create shifts and publish) are
    broken or mocked on `main`.
  - Staff are never notified.
  - There is no password reset.
  - Several landing claims are false.
- **Hard constraints:** payment is blocked on an ABN, and incumbents own
  award interpretation and payroll integration, which many buyers use to
  decide.
- **What could move it to 6:** the solver-with-explanations wedge is real,
  and the `site-merge` branch already holds a lot of the missing flow. With
  tenancy, publish, notifications and mobile fixed, a 10-customer, A$500 per
  month side business is plausible.

## Demo video plan

The plan targets 75 seconds at 1600x900, with captions and no voice-over. It
can only be recorded **after** the missing flow is on `main`, either by merging
the `site-merge` WIP (`bb2e976`) or by fixing Broken 3 to 5.

1. **0-6s:** Landing hero, then "Start 14-day trial". Caption: "A Newtown cafe,
   Sunday night. Next week is empty."
2. **6-14s:** Register "Laneway Coffee" and land on the getting-started
   checklist.
3. **14-22s:** Settings shows 12h, 152h, 10h and Australia/Sydney. Caption:
   "The limits this venue rosters to."
4. **22-30s:** Employees shows six staff, and a staff member's availability
   screen shows their windows.
5. **30-38s:** The Roster week shows 21 open shifts (Open, Mid and Close, Mon
   to Sun).
6. **38-50s:** Auto-Scheduler, then Generate: "21 of 21 filled", hours per
   person balanced. If signature feature 1 is built, show one "why not" line on
   a deliberately unfillable shift.
7. **50-60s:** Back on the Roster, the filled week with names on every shift.
8. **60-70s:** Publish, with a real compliance summary: "0 breaches", hours
   and staff counts from the database.
9. **70-75s:** Switch to a staff login and show the published shifts on their
   calendar. End card: "Minishift. Planned pricing from A$29 per venue per
   month."

**Fictional seed data:**

- Venue: "Laneway Coffee", Australia/Sydney. Owner: Dana Reyes.
- Staff: Alex Brown, Sara Kaur, Lisa Park, Jordan Tan, Sam Wu and Mia Rossi,
  all with `@laneway.test` emails.
- Availability: varied windows entered in local time, not all-day for
  everyone, so the solve looks realistic.
- Shifts: 21 open shifts for one full week, 06:00-11:00, 11:00-16:00 and
  16:00-21:00. Record in a week that does not straddle a daylight-saving
  change until Broken 6 is fixed.

This should become a committed seed script. Today, seeding needs the
invite-code API and one login per staff member.

**Run locally for recording.** This is a production build on ports 5200-5299.
The repo compose file collides with other stacks, so use a separate file
outside the repo with:

- project name `-p minishift-local`, with distinct `container_name`s
- `postgres:15-alpine` with `db/init.sql` mounted, published on
  `127.0.0.1:5232`
- `redis:7-alpine`, not published
- the scheduler built from `server/microservices/python-autoscheduler`
  (`target: production`) on `127.0.0.1:5281:3081`
- the backend built from `./server/Dockerfile` (`target: production`) on
  `127.0.0.1:5280:3080`, with this environment:
  - `NODE_ENV=production`
  - `DATABASE_URL=postgresql://minishift:<pw>@postgres:5432/minishift`
  - `REDIS_URL=redis://redis:6379`
  - `JWT_SECRET=<random>`
  - `CORS_ORIGIN=http://localhost:5200`
  - `SCHEDULER_URL=http://scheduler:3081`
  - `TRUST_PROXY=1`
  - `AUTH_RATE_LIMIT_MAX=200`
  - no `STRIPE_*`, so billing is off
- the frontend built from `./client/Dockerfile` (`target: production`, build
  arg `REACT_APP_BACKEND_URL=/api`) on `127.0.0.1:5200:80`. Mount this over
  `/etc/nginx/conf.d/default.conf`, which mirrors the Vercel rewrite:

  ```nginx
  location /api/ { proxy_pass http://backend:3080; proxy_set_header Host $host;
                   proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for; }
  location / { try_files $uri $uri/ /index.html; }
  ```

Then run:

```
docker compose -p minishift-local up -d --build
```

The app is at http://localhost:5200. The backend applies migrations on boot.
The scheduler tests run with
`docker exec <scheduler container> python -m unittest test_scheduler.py`.

## Changes made

None yet (audit only).

## What's left
