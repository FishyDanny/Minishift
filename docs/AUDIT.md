# Minishift product audit

> Quality-pass audit, phase 1, then the phase 2 fixes (see "Changes made").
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
    - `jest.config.ts` at the root is stale (documented). Removed in
      `02a96c5` (#126), along with the compose collisions and line endings.
    - README still says HR and Monitor are "planned". ROADMAP and FEATURES say
      built.

17. **Minor: live metadata is wrong.** `og:url` and `og:image` point at
    `minishift-zeta.vercel.app`, not the live domain
    (`client/public/index.html:38-40`). `/sitemap.xml` returns the SPA HTML.
    The HTML response carries no HSTS, CSP or X-Frame-Options headers (helmet
    covers API responses only).

18. **Minor: the owner defaults to "casual".** The owner's `employment_type` is
    `casual` on signup. Fixed in `c600cd0` (#124).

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

Phase 2, on branch `quality-pass` (29 September 2026). Hashes are the
commits on this branch.

### Brought in from `site-merge`

- `f3333d7` Merged `site-merge` at `ea49121` as instructed (a normal merge,
  no conflicts): the getting-started checklist, sample week, real publish
  preview and publish endpoint (migration 009), and the `minishift-site`
  work. `site-merge` has since moved on to `1a035f4` (docs only:
  `docs/SOFT_LAUNCH.md` and `scripts/recut-demo.sh`); that commit is not
  merged.
- Contrary to the brief, `bb2e976` did **not** fix New shift sending
  `rosterId: -1` or scheduler-filled shifts missing from `/roster`. Both are
  fixed below (`fe7ec52`).

### Security

- `6c6014e` `POST /api/monitor/consent` now needs the employee's own session
  (cookie or Bearer JWT; API keys refused), then the subscription and
  Premium plan gates. Profile and company come from the session; a body
  naming anyone else gets 403. Seven route tests, six of which fail on the
  old route. (Broken 2.)

### False claims and fake data (Broken 8 to 11)

- `5546b54` Landing page: removed tenant isolation, audit trail, nightly
  backups and "refuses to publish"; the reliability section now states only
  what is true after this branch (hard limits, why-unfilled, hours spread,
  publish receipt). FAQ says it does not interpret awards and is not legal
  advice, and that staff are not notified yet. Pricing is labelled planned,
  with no "cancel anytime". Billing page shows planned pricing with no
  Choose buttons while billing is off, staff usage against the planned
  limit, and a contact address. The trial countdown only shows when billing
  is on (`billingEnabled` added to the subscription response). Add shift
  lost the "meets Hospitality Award requirements" line and the break and
  location pickers (never saved; the "Brew & Co" venues were hard-coded).
  Bids lost its fit-score and pre-selection claims. Live metadata points at
  the real domain. The invented bidders and sample fallbacks were already
  removed by `site-merge`.
- `8e3eda7` Share card: "limits you set", not "Australian labour limits".
- Also in later commits: Settings, Scheduler, Trade and Register copy (no
  "labor laws", no "returns no roster on a breach", no "reads templates",
  no "staff see shifts once published"); the notification bell with an
  unread dot that opened nothing is gone (`c8c8509`); the landing hero's
  drawn product mock with invented numbers is replaced by real screenshots
  of the fictional sample week (`0f29dc6`).

### Core flow (Broken 3 to 5, UX 3)

- `6a207e6` Sample week is next week on the venue's clock (it was the
  current week in UTC, which today straddles a month and a DST change), with
  per-person availability written like a real cafe and one honest gap.
  `server/src/utils/venue-time.ts` holds the DST-correct date helpers.
- `fe7ec52` New shift works: `POST /roster-week/shifts` takes a venue-local
  date and times and files the shift under the roster for that date,
  creating it if needed. The roster page reads every shift in the range in
  one request (`GET /roster-week`), whichever roster it hangs off. Publish
  attaches roster-less shifts first, and finds rosters by venue-local date
  (it cast instants to UTC dates and picked up the neighbouring days).
- `24c2e90` Registering signs you in. The owner can confirm default limits
  (the checklist step needed a changed value to tick).

### Scheduling quality (Broken 6 and 7)

- `50b9048` Fairness: two-phase CP-SAT solve (fill the most shifts, then
  minimise the sum of squared hours per person with that count fixed).
  Four staff free all week now share 14 shifts at most 4 each (was 14 to
  one person). Timezone name sent to the solver and converted per instant
  with zoneinfo.
- `138f536` The controller now bounds the month at local midnight at each
  end and reads open shifts, assigned shifts (a day either side) and
  availability through `services/solve-window.service.ts`. The old month
  edges for zones east of UTC started at 20:00 on the 1st, so opening shifts
  on the 1st were never offered and their availability was missing.
- `4c48cfd` Repeated availability expanded in UTC steps is realigned to its
  parent's wall clock where it is read for the solver
  (`utils/repeat-wallclock.ts`). The write side is left for the tenant
  branch (Merge notes).

### Signature features

- `50b9048`, `24c2e90`, `dea9fa4` **Why couldn't this shift be filled?**
  `explain.py` applies the solver's exact rules to each open shift and each
  non-admin person: no availability, unavailable (with their windows that
  day), role, overlap, daily, monthly, rest, each marked as coming from
  fixed facts or from this run. The Auto-Scheduler shows it after a run with
  hours per person; the roster page shows it for any blocked open shift via
  `GET /roster-week/why-unfilled` and the solver's `POST /explain`, and
  separates shifts someone could still take.
- `24c2e90` **Publish receipt.** Migration `011_publish_receipts.sql`. Each
  publish saves who, when, limits in force, check results (named breaches
  if published anyway), every shift and hours per person. Opens after
  publishing, reopens from the roster, prints on its own. Worded as a
  record of the owner's limits, not an award check.

### Plan limits

- `5546b54`, `e8291c2` `shared/types/plans.ts`: trial 14 days, Small A$29
  (25 staff), Pro A$69 (100 staff, HR), `formatPlanPrice`, `staffUsage`,
  `planLimitNotice`. The invite dialog shows usage and an upgrade prompt at
  the limit.
- **Decision: limits are displayed, not enforced.** `LIMITS_ENFORCED` is
  false while billing is off, and every workspace has the Pro feature set
  (`EARLY_ACCESS_TIER`). The UI says so on Billing and in the invite dialog.
  `planLimitNotice` only blocks an invite when limits are enforced and
  billing is on; the server does not check the limit yet.

### Free early access (1 October 2026)

Note added 1 October 2026; the "Plan limits" section above is left as it was.
Billing is not set up, so Minishift is now offered as a free early access
build rather than with planned pricing.

- `EARLY_ACCESS = true` in `shared/types/plans.ts`, with
  `paymentLimitsActive()`. While it is true the server's staff-limit check
  (#123), the subscription gate and the Pro plan gate on HR all pass. The
  Premium-only Monitor gate stays (legal sign-off, not payment). Safety
  limits (rate limits, upload caps) are untouched.
- `/billing` shows `pages/EarlyAccess.tsx` to everyone in the workspace; the
  nav and command palette call it "Early access". `Billing.tsx` and the
  Stripe code are kept and never loaded. The trial banner and countdown, the
  sidebar "Upgrade", the HR and Policies Pro badges and the invite dialog's
  staff-limit notice are gone.
- The landing page, the privacy and terms drafts and the separate
  `minishift-site` (copy, meta, JSON-LD) no longer show prices, tiers or a
  trial.

### Mobile, keyboard, contrast (UX 1, 2, 4 to 7)

- `c8c8509` Top bar collapses at 375 (search becomes an icon, user chip is a
  named button). Skip link is the first tab stop. Tertiary text contrast.
  Keyboard chips hidden on touch. Component gallery out of the navigation.
  Roster list sorted by date.
- `0f29dc6` Main bundle 286 KB to 177 KB gzipped (lazy routes, non-blocking
  fonts, lighter login form). Axe fixes: secondary grey `#65656d`, named
  calendar buttons and selects, availability chip and out-of-month contrast.
  Week grid fits seven columns and stacks on phones.
- The 80px card radius (`SectionCard`) was already fixed on `site-merge`
  (radii carry units); two `8pxpx` radii fixed in `e8291c2`.
- `4c48cfd` Policies is manager-only in nav and router (Minor 13); team
  leaders no longer see roster write buttons (Minor 14).

### Stories pass (GitHub issues, 30 September to 1 October 2026)

Filed as stories under epic #128 and resolved on this branch, with tests.
Closing comments on each issue say how it was verified and what could not
be.

- Email, without a provider: `cdd6480` log-only `EmailService` with typed
  templates (#73, left open and `blocked`: needs a provider and sending
  domain; signup confirmation needs the tenant branch's auth files).
  `e6d789b` staff are sent their shifts when a week is published (#122).
  `837b57b`, `b2bbabf` invite by email with a pre-filled sign-up link.
- `8d7505e` Password reset (#74): hashed single-use tokens in Redis,
  every existing session ended on reset, same answer for any address.
- `359d85c` The publish week is the venue's calendar week, so the week
  daylight saving starts no longer takes in the next Monday (#129).
- `9ef46bc` Draft Privacy Policy and Terms, marked for legal review (#75).
- `837b57b` Server-side staff limit behind `LIMITS_ENFORCED` (#123).
- `5eddba4` Superseded policy versions are no longer asked for (#114).
- `dd1caf2`, `628c1e8`, `b166124` Policies: lineages and renaming without
  forking (#115), a library everyone can read (#112), version history and
  compare (#113), acknowledgement tracking with CSV export (#116), and
  safe Markdown bodies (#110).
- `c600cd0` Owners are full-time, not casual (#124).
- `41e707c` Fill a week in one run, even across two months (#125).
- `1538423` CI fails on high or critical production advisories; client
  build-tooling exception recorded in HARDENING.md (#91).
- `eef1350` Resettable demo venue with a deliberate near-breach (#87, left
  open until the seed has been run against a database).
- `02a96c5` Line endings, compose ports, HTML security headers, sitemap
  (#126).
- `10f1b0d`, `f9ce505` Storage layer (local and S3) and real document
  uploads (#86).
- `62f57f0` Visual identity: eucalypt and clay on warm paper, Bricolage
  Grotesque headings, no "®" (#127).
- #84 (guided activation) was closed against work already on the branch.

## Merge notes

For whoever merges `fix/tenant-scoping` and `quality-pass`:

- Tenant-branch files touched here (expect conflicts):
  - by the `site-merge` merge (`f3333d7`): `server/src/app.ts`,
    `controllers/roster.controller.ts`, `data-access/roster.repository.ts`,
    `routes/roster.routes.ts`.
  - by this branch: `app.ts` (two `app.use` lines for `/roster-week`),
    `controllers/schedule.controller.ts` (four reads swapped for
    `solve-window.service`, plus `timezone_name`; it still trusts the body's
    `company_id`, which is the tenant branch's to fix).
- New modules, all taking the company from the session:
  `routes/roster-week.routes.ts`, `controllers/roster-week.controller.ts`,
  `services/roster-week.service.ts`, `services/why-unfilled.service.ts`,
  `services/solve-window.service.ts`, `services/publish-receipt.service.ts`,
  `data-access/roster-week.repository.ts`,
  `data-access/publish-receipt.repository.ts`, `utils/venue-time.ts`,
  `utils/repeat-wallclock.ts`.
- `roster.repository.getRosterIdsInRange` is no longer used (publish looks
  rosters up by venue-local date instead).
- Migration `011_publish_receipts.sql` does not depend on 010; the runner
  tracks files by name, so either order applies.
- Done on `main` on 4 October 2026 (`d428816`), not yet deployed: production
  still runs `5b73cbf`. `availability.service.generateRepeats` now steps
  in venue-local days at all five call sites (the venue's timezone comes
  from company settings), and Weekday/Weekend read the venue's day of the
  week. The read-side correction stays, because rows written before the fix
  are still in the database; it now moves a child only when that puts it
  back on its parent's wall clock, so new rows pass through unchanged.
- After the tenant branch lands, re-run the six probes in Broken 1, plus
  `getProfile`, `changeUserRole` and `getAssignableUsers`.
- Stories pass (30 September to 1 October 2026), touching files near the
  tenant branch:
  - `services/auth.service.ts` (`c600cd0`, #124): one extra column in the
    registration INSERT, `employment_type` = `full-time` when a company
    name is given. Not in the tenant branch's list above, but it sits next
    to `auth.controller.ts`.
  - `routes/auth.routes.ts` (`8d7505e`, `837b57b`): new routes
    `/forgot-password`, `/reset-password`, `/invite-email`, and the
    `requireStaffCapacity` middleware in front of `/register` and
    `/generate-code`. `auth.controller.ts` is untouched; the new handlers
    live in `password-reset.controller.ts` and `invite-email.controller.ts`.
    `invite-email` calls `AuthService.generateInviteCode`, so if the tenant
    branch changes that signature, update the call.
  - `routes/hr.routes.ts`, `controllers/hr.controller.ts`,
    `services/hr.service.ts`, `data-access/hr.repository.ts`: policies moved
    to `policy.controller.ts`, `services/policy.service.ts`,
    `data-access/policy.repository.ts`; documents to
    `document.controller.ts` and `services/document.service.ts`. The old
    title-keyed policy functions and the path-only document upload were
    removed. None of these are tenant-branch files.
  - `utils/auth.ts`: `destroyUserSessions` added (SCAN over session keys).
- Migrations added: `012_policy_lineage.sql`, `013_owner_employment_type.sql`,
  `014_document_files.sql`. None depends on 010; the runner applies by file
  name, so 010 from the tenant branch slots in before them. 012 was
  dry-run against the local database; 013 was dry-run and applied; 014 was
  not run against Postgres (the Docker engine was down).
- New modules, all taking the company from the session:
  `services/email.service.ts`, `email-templates.ts`,
  `roster-notice.service.ts`, `password-reset.service.ts`,
  `range-solve.service.ts`, `policy.service.ts`, `storage.service.ts`,
  `document.service.ts`, `middleware/staff-limit.middleware.ts`, and their
  repositories and controllers.

## Verification

Run on 29 September 2026 in the worktree, Windows, Node 24, against the
local production stack above (`minishift-local`, ports 5200 to 5281, billing
off).

| Check                  | Command                                                                                             | Result                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ---------------------- | --------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Server tests           | `npm --prefix server test`                                                                          | 48 suites, 450 tests, all passed (was 38 / 384)                                                                                                                                                                                                                                                                                                                                                                             |
| Client tests           | `CI=true npm --prefix client test -- --watchAll=false`                                              | 3 suites, 24 tests, all passed (was 2 / 15)                                                                                                                                                                                                                                                                                                                                                                                 |
| Scheduler tests        | `python -m unittest discover -p "test_*.py"` in the `minishift-local-scheduler` image (Python 3.11) | 73 tests OK (was 23)                                                                                                                                                                                                                                                                                                                                                                                                        |
| Scheduler lint         | `black --check`, `isort --check-only`, `flake8 --max-line-length=120` in `python:3.11-slim`         | clean                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Type check             | `npx tsc --noEmit` in `server` and `client`                                                         | clean                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Lint                   | `npm run lint`                                                                                      | 0 errors, 41 warnings (was 37; the new four are the base `no-unused-vars` rule on parameter names in function types)                                                                                                                                                                                                                                                                                                        |
| Click-through          | `node scripts/demo/click-through.mjs http://localhost:5200 <dir>`                                   | the whole core job twice: at 1440 (register, confirm limits, sample week, New shift, solve, why-unfilled, publish check, receipt, pricing) and at 375 with a second fictional venue (same steps; Add shift, publish and receipt dialogs checked against the viewport); plus dashboard, roster, scheduler, employees, billing, settings, landing and login at 375. No console errors, no sideways scroll, no dialog overflow |
| Axe (WCAG 2.2 AA tags) | `node scripts/demo/axe-check.mjs`                                                                   | 0 violations on dashboard, roster, scheduler (after a solve), employees, settings, billing, availability                                                                                                                                                                                                                                                                                                                    |
| Lighthouse             | demo kit `lh.mjs`, production nginx build, medians of 3                                             | see below                                                                                                                                                                                                                                                                                                                                                                                                                   |

Lighthouse (`docs/lighthouse/lighthouse-summary.json`):

| Page     | Preset  | Performance | Accessibility | Best practices | SEO |
| -------- | ------- | ----------- | ------------- | -------------- | --- |
| `/`      | mobile  | 94          | 100           | 100            | 92  |
| `/`      | desktop | 100         | 100           | 100            | 92  |
| `/login` | mobile  | 96          | 100           | 100            | 91  |
| `/login` | desktop | 100         | 100           | 100            | 91  |

Before this branch: `/` mobile 73, `/login` mobile 79. The landing page's
mobile score varies between sets of runs (final set median 94, the
previous 93, an earlier one 87, 88 and 92):
the hero screenshot is the LCP element and cannot start until the React and
MUI bundle has run, so total blocking time of 250 to 380 ms decides it.

Screenshots: `docs/screenshots/` (18: landing, register, checklist,
limits, open week, Add shift, scheduler with why-unfilled, filled roster,
publish check, receipt and pricing, across 1440 and 375).

Demo video: 73.9 s, 1920x1080, fictional venue (Laneway Coffee) and the
sample crew; recorded by `scripts/demo/record-demo.mjs` and encoded with
`scripts/demo/encode.mjs`. Files: `minishift-demo.mp4` (6.2 MB), `.webm`
(5.0 MB), `-poster.jpg`, `.vtt`, in the lead's
`scratchpad/videos/minishift/` and copied to this worktree's `media/`
(gitignored; the older copies in the original checkout were not touched).
The first recording after a fresh client build timed out once; a re-run
succeeded.

Local stack note: building the client from Git Bash needs
`MSYS_NO_PATHCONV=1 REACT_APP_BACKEND_URL=/api npm run build`, otherwise
Git Bash rewrites `/api` into a Windows path and every API call fails.

### Re-run after the stories pass (1 October 2026)

| Check           | Result                                                                                                                                                             |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Server tests    | 61 suites, 550 tests, all passed                                                                                                                                   |
| Client tests    | 10 suites, 57 tests, all passed                                                                                                                                    |
| Scheduler tests | 73 tests OK, in a Python 3.13 venv with the pinned requirements (the scheduler container was unavailable)                                                          |
| Type check      | clean in `server` and `client`                                                                                                                                     |
| Lint            | 0 errors, 41 warnings (unchanged; all pre-existing)                                                                                                                |
| Audit           | `npm audit --omit=dev --audit-level=high` clean for server, root and shared; client exception recorded (#91)                                                       |
| Browser         | Most stories were checked on the local stack before the Docker engine went down; #126 and #127 were checked on the production build with fixtures (see the issues) |

### Re-verified with the full stack up (4 October 2026, MS-8)

Run on `main` after the Vite move (#133, `07726dc`), Windows, Node 24, on
two stacks:

- **Dev stack:** `docker compose up` (project `minishift`, the existing
  `minishift_postgres_data` and `minishift_redis_data` volumes).
- **Production build:** a throwaway project, `minishift-ms8`, with its own
  volumes, on 127.0.0.1:5300 (nginx), 5380 (API), 5332 and 5379. The backend
  and scheduler use the `production` targets with `NODE_ENV=production` and
  no `STRIPE_*`. The frontend is the client `production` target, built with
  `REACT_APP_BACKEND_URL=/api` and served by the image's own `nginx.conf` and
  security-headers snippet. The only addition is one
  `location /api/ { proxy_pass http://backend:3080; }` block, which stands in
  for the Vercel rewrite. Unlike the 29 September recipe above, this run did
  not replace the config, so the headers and CSP below are the shipped ones.
  `docker-compose.prod.yml` was not used: it has no frontend, and it pins
  `name: minishift`, so it would open the dev volumes.

| Check                       | How                                                                                                                      | Result                                                                                                                                                                                                                                                                                                                                                                |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Migration 014               | `schema_migrations` and `information_schema` on both databases; the file re-run inside `BEGIN`/`ROLLBACK` on the dev one | Dev volume: applied 3 Oct; `file_name`, `content_type`, `size_bytes`, `uploaded_by` (FK to `profiles`, `ON DELETE SET NULL`) present; re-running it only prints "already exists, skipping". Fresh database: `init.sql` and 002 to 015 applied on boot in order, the same four columns present                                                                         |
| Documents on 014            | API through nginx as the demo owner: upload a PDF, download it, delete it                                                | Upload 201 with the name, type and size stored; the file sits under the server-made key `companies/<id>/profiles/<id>/documents/<id>.pdf`; the download is byte-identical (SHA-256) with `Content-Disposition: attachment`; delete 204 removes the file. A text body sent as `application/pdf` is refused ("not the type it says it is"); a foreign `Origin` gets 403 |
| Demo seed (#87)             | `DEMO_PASSWORD=<throwaway> npm --prefix server run seed:demo` against the throwaway database                             | "Laneway Coffee" with 13 people (owner and 12 staff), 88 availability windows and 42 open shifts for the weeks of 5 and 12 October. A second run gives identical counts and leaves the other 8 companies and their profiles alone. It refuses `NODE_ENV=production` and a weak password. The owner signs in with the seeded password                                  |
| S3 adapter                  | Nothing in the repo configures MinIO or another stand-in, so it was not run against a bucket                             | **Not verified against a real store.** The unit tests with a fake client pass (`storage.service.test.ts`: put with SSE, get, missing key as null, presigned PUT; 11 tests with `seed-demo.test.ts`). The local driver passed end to end (row above). Needs a bucket or MinIO (#86, owner)                                                                             |
| nginx (`client/nginx.conf`) | `curl -D -` on `/`, a deep link (`/roster`), `/index.html` and a hashed `/assets/*.js`                                   | All four carry the CSP, `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy` and HSTS. HTML is `no-cache`; the asset is `public, immutable` with a one-year expiry and is gzipped. The deep link falls back to `index.html`; a missing asset is a 404, not the SPA                                                              |
| CSP and the Vite bundle     | the built `index.html`; the click-through's console watch                                                                | No inline `<script>` and no inline handlers: one module entry, `swap-styles.js` and module preloads, all same-origin. No CSP violation or other console error on any screen                                                                                                                                                                                           |
| Session cookie              | the login response                                                                                                       | `HttpOnly; Secure; SameSite=Lax`, 24 h                                                                                                                                                                                                                                                                                                                                |
| Click-through               | `PLAYWRIGHT=<playwright 1.63> node scripts/demo/click-through.mjs http://localhost:5300 <dir>`                           | The core job at 1440 and again at 375 with a second venue. "OK: no console errors, no sideways scroll"                                                                                                                                                                                                                                                                |
| Axe (WCAG 2.2 AA tags)      | `AXE=<axe-core 4.11.1> WEEK=2026-10-05 node scripts/demo/axe-check.mjs owner@laneway.test <pw> http://localhost:5300`    | 0 violations on dashboard, roster, scheduler (after a solve), employees, settings, billing and availability, signed in to the seeded demo venue. The script now sets `bypassCSP` on its own browser context: it injects axe as an inline script, which the shipped CSP refuses                                                                                        |
| Lighthouse                  | Lighthouse 12.8.2, the same three runs per URL and preset as the demo kit's `lh.mjs`, Chromium 1243                      | See below                                                                                                                                                                                                                                                                                                                                                             |
| Cypress                     | `npx cypress run` against the dev stack, on `main` before and after the Vite move                                        | 43 of 43 with `MONITOR_ENABLED=true`. With it unset: 35 passing and the 8 Monitor tests pending (#134)                                                                                                                                                                                                                                                                |

Lighthouse (`docs/lighthouse/lighthouse-summary.json`, now against :5300):

| Page     | Preset  | Performance | Accessibility | Best practices | SEO |
| -------- | ------- | ----------- | ------------- | -------------- | --- |
| `/`      | mobile  | 89          | 100           | 100            | 100 |
| `/`      | desktop | 100         | 100           | 100            | 100 |
| `/login` | mobile  | 95          | 100           | 100            | 100 |
| `/login` | desktop | 100         | 100           | 100            | 100 |

SEO is up from 92 and 91. Mobile performance on `/` is 89, against 94 on
29 September. The three runs gave LCP 2.6 s, 3.0 s and 3.4 s, with total
blocking time 120 to 200 ms. The LCP element is still the hero screenshot,
which cannot start until the React and MUI bundle has run. The second web
font family and the async font loader came in after that measurement, so
the fall is not from Vite alone. `/login` mobile is 95 (was 96).

The old indigo look is gone from the shipped client:

- **Landing images:** `client/public/screenshots/why-unfilled*.webp` and
  `week-filled*.webp` were recaptured, at 840 px and 1680 px, from a clean
  account. That account confirmed its limits, loaded the sample week and ran
  one solve, keeping the run that left the Saturday 16:00 to 21:00 close
  open, which is what the alt text and caption describe. The images were
  encoded through Chromium's canvas and are about the same size as before.
- **Theme colour:** `index.html`'s `theme-color` is eucalypt `#155e63`.
- **Share card:** `scripts/make-og-image.py` now uses the #127 tokens and
  `og-image.png` was regenerated from it.

The 18 images in `docs/screenshots/` were re-recorded from the click-through.
The `billing/` set is a Stripe test-mode run and needs test keys, so it was
left alone.

## What's left

In priority order. Issue numbers are in FishyDanny/Minishift.

1. **Tenant isolation** (Broken 1): done. `fix/tenant-scoping` was merged
   into this branch (`65859d5`) and is live. #89 (RLS as a second layer)
   is still open, and the six Broken 1 probes should be re-run against
   production (`scripts/probe-tenancy.sh`).
2. **Deploy this branch** so the live site matches the fixes: done. The Pi
   was rebuilt from `main` at `5b73cbf` on 1 October 2026.
3. **Email delivery** (#73, `blocked`): the transport, templates, roster
   notices, reset links and invite emails exist but only log. A provider,
   a sending domain (SPF, DKIM) and a transport class are needed; signup
   confirmation waits for the tenant branch's auth files.
4. **Re-run with the stack up**: done on 4 October 2026 (MS-8, above)
   for migration 014, the demo seed against Postgres (#87), the nginx
   config with its real headers, click-through, axe, Lighthouse and the
   screenshots. Still open: the S3 adapter against a real bucket or MinIO
   (none is configured; #86 picks the store), and re-recording the demo
   video (`scripts/demo/record-demo.mjs`), which still shows the old indigo
   look.
5. **Repeated availability write path**: fixed on `main` on 4 October 2026
   (`d428816`), not yet deployed; until it is, production keeps writing
   drifted repeats for any series that crosses a change (the next is the
   first Sunday of April 2027). Once deployed, new repeats keep the parent's
   wall-clock times across a DST change. Repeats created before then are
   still stored an hour out after the change; the
   scheduler and why-unfilled correct them on read, and the calendar shows
   them as stored. Rewriting those rows is a production data change (owner
   decision). Changing a series' repeat option, or deleting and re-adding
   it, rebuilds it correctly; changing only its times keeps the old offset.
6. Plan limits become real when payments go live: flip `LIMITS_ENFORCED`;
   the server check (#123) then applies with billing on.
7. Client build tooling: done. The client moved to Vite and Vitest (#133,
   merged 4 October 2026), which removed `react-scripts` and its high
   advisories (#91).
8. Backups with a tested restore (#81, `blocked`), legal review of the
   draft Privacy Policy and Terms, and an ABN and Stripe live mode before
   charging (Monetisation gates).

## Blocked (owner only)

- Choosing and configuring an email provider and sending domain.
- Stripe live mode and ABN steps (#76), and deciding when limits become
  enforced.
- Confirming Pi backups and restore.
- Legal review of the draft Privacy Policy and Terms (#75), and the
  "to be confirmed" facts in them (entity and ABN, hosting location,
  retention, governing state).
- Whether to create a demo login on the live site (#87).
- Choosing a document store for production (#86): a persistent volume
  for the local driver, or an S3-compatible bucket in an AU region.
