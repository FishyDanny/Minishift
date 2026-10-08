# Better-Roster feature diff for Minishift

Date: 4 October 2026
Method: read-only inspection. No repository was changed while researching it. Every code claim below cites a file and line that was read with `git show` or `git grep` at the ref shown.

Minishift was read at `ea78e54`. By the time this memo was committed, `main` had moved to `d428816`. The only code that changed in between is the repeat-availability fix (`server/src/services/availability.service.ts`, `server/src/utils/repeat-wallclock.ts`), which nothing below cites. The notification lines in `docs/FEATURES.md` were corrected in the same commit as this memo (see section 3).

## Sources inspected

| Source                                   | Location                                                                                                                            | Ref inspected                                                                       | Cited as                                     |
| ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | -------------------------------------------- |
| Minishift (target)                       | `projects/Minishift`                                                                                                                | `main` at `ea78e54` (working tree also on `main`, untracked `.claude/` only)        | repo-relative path, e.g. `server/src/...:42` |
| Better-Roster ("Shiftopia"), checked out | `projects/Better-Roster`                                                                                                            | branch `wip/mongo-rewrite` at `64c1e25`, clean, tracking `origin/wip/mongo-rewrite` | `wip:path:line`                              |
| Better-Roster, last pre-WIP state        | same repo                                                                                                                           | `master` at `354103a`                                                               | `master:path:line`                           |
| RMS (team capstone repo)                 | `projects/RMS/capstone-project-25t3-3900-w18a-date` (the outer `RMS` folder is not itself a git repo)                               | `main` at `4a94193`, clean, tracking `origin/main`                                  | `RMS 4a94193:path`                           |
| Capstone zip                             | `projects/capstone-project-25t3-3900-w18a-date-main.zip`                                                                            | listed only (`unzip -l`)                                                            | `capstone zip`                               |
| roster-studio zip                        | `Better-Roster/roster-studio-main.zip` (committed on `wip` only)                                                                    | listed only                                                                         | `roster-studio zip`                          |
| OR-Tools prototype                       | `practice/My Projects (2025)/ortools/shift_scheduler_module.py` (untracked; that repo has no commits; file dated 21 Oct 2025)       | read, not run                                                                       | `ortools:line`                               |
| Shiftopia GTM PDF                        | `Better-Roster/Turning Shiftopia into a $40K ARR Australian SaaS Business.pdf` (gitignored by `wip:.gitignore:49`, never committed) | read, 5 pages                                                                       | `PDF p.N`                                    |

### Corrections to the brief

- Better-Roster `master` is not a clean Supabase-era state. It already holds the start of the MongoDB migration: commits `30f4e2c` (migrate to MongoDB Atlas), `82d7d46` (MongoDB auth) and `354103a` (Supabase stub), Mongoose models under `master:server/src/models/`, and `master:docs/MONGODB_MIGRATION_SUMMARY.md`. Its repository layer still calls Supabase (`master:server/src/data-access/shift.repository.ts:1`, `:371`, `:584`). `wip` continues the repository rewrite (`wip:server/src/data-access/shift.repository.mongodb.ts` and others) and adds `client-new-backup/`, `client-old-backup/` and `roster-studio-main.zip`. Outside `data-access/`, Docker files and the backups, `wip` adds no new routes or services (`git diff --stat master 64c1e25`).
- `USER_STORIES.md`, `README.md`, `ROADMAP.md` and `docs/` are identical on `master` and `wip`, so they are cited as `master:`.

## Summary

Lineage explains most of this memo. Minishift `main` descends from RMS `4a94193` (confirmed with `git merge-base --is-ancestor`; 123 commits since). Better-Roster's first commit `38756b9` (30 Nov 2025) is a fresh-history copy of that same RMS tree: 177 of the 178 paths they share have identical blobs, and only `package-lock.json` differs. So nearly everything that works on Better-Roster `master` (trading, bidding including bulk bidding, the 12h/152h/10h compliance check, the OR-Tools scheduler) is already in Minishift, usually in a more developed form: per-company limits, venue timezone, a fairness phase in the solver, why-unfilled explanations, and publish receipts. Better-Roster adds four things: a backlog (`USER_STORIES.md`, `ROADMAP.md`), a Lovable UI prototype with mock notification, inbox, audit-log and metrics screens, a WIP MongoDB rewrite (out of scope; Minishift stays on Postgres), and a go-to-market PDF. None of the four headline candidates has a working Better-Roster backend that Minishift lacks. The useful output is therefore not a port. It is three pieces of work. First, close the three write paths where Minishift assigns or moves shifts without its compliance gate. Second, build notifications, which `docs/FEATURES.md` already claims exist. Third, add a CSV compliance export now and a shift event log later.

## Ranked table

Recommendation values: Port (build in Minishift now, using Better-Roster's story or UI as the spec), Port later, Skip, Already have.

| Rank | Feature                                                                                                              | User value               | Effort                                                                                                                                                                      | Risk                                                                                            | Recommendation                                 |
| ---- | -------------------------------------------------------------------------------------------------------------------- | ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| 1    | Hard compliance rules (12h daily, 152h monthly, 10h rest), configurable per venue                                    | H                        | S: the rules exist. Closing the three ungated write paths reuses `checkShiftCompliance`; the bulk gate must be cumulative within a batch. About 1-2 days with tests         | M: API and MCP callers of bulk-assign and edit start getting 400s; an override policy is needed | Already have (gap closure is Owner decision 1) |
| 2    | Notifications centre (W18ADATE-30)                                                                                   | H                        | M: new table, emit at about 8 events, bell and list in the top bar, email for critical events through the existing `EmailService`; polling rather than websockets. 3-5 days | M: email noise and deliverability; personal data in emails                                      | Port                                           |
| 3    | Compliance export: CSV of publish receipts (shifts, hours per person, limits, violations)                            | M                        | S: receipts are already stored as JSONB; copy the policy-acknowledgement CSV pattern. Under 1 day                                                                           | L                                                                                               | Port                                           |
| 4    | Audit trail of shift lifecycle events (W18ADATE-31)                                                                  | M                        | M: append-only table, writes in about 10 service paths, filter page, CSV. 3-4 days                                                                                          | M: tenant scoping, retention and privacy, write volume                                          | Port later                                     |
| 5    | Calendar feed (iCal) of a person's own shifts (INTEGRATION-001)                                                      | M                        | S-M: tokenised read-only ICS endpoint plus a revoke action. 1-2 days                                                                                                        | M: a leaked URL exposes a schedule                                                              | Port later                                     |
| 6    | Installable PWA (MOBILE-001)                                                                                         | M                        | S for manifest and icons; offline support is M                                                                                                                              | L                                                                                               | Port later                                     |
| 7    | Employee shift preferences as a soft solver objective                                                                | M                        | M: capture preferences, add a weighted term or third phase                                                                                                                  | M: solve time; trades off against fairness                                                      | Port later                                     |
| 8    | Manager analytics dashboard (W18ADATE-28)                                                                            | M                        | M: queries and charts over existing tables                                                                                                                                  | L, but labour cost needs pay rates the schema does not hold                                     | Port later                                     |
| 9    | Timecards, clock in/out and payroll export (W18ADATE-32)                                                             | M                        | L: new data model, approval flow, export, then an integration. 5-7+ days                                                                                                    | H: payroll accuracy; award interpretation is out of scope                                       | Port later                                     |
| 10   | `client-new-backup` and roster-studio UI                                                                             | L                        | L to port the code (different UI stack: shadcn/Tailwind vs MUI); S to borrow the two layout ideas inside ranks 2 and 4                                                      | L                                                                                               | Skip (borrow two ideas)                        |
| 11   | Headcount per shift (`required_count` from the OR-Tools prototype)                                                   | L                        | M: solver, data model and UI                                                                                                                                                | M                                                                                               | Skip                                           |
| 12   | Saved filter presets, multi-location, SSO, HR/payroll suites, native apps, AI forecasting                            | L for a 5-25 staff venue | L                                                                                                                                                                           | M                                                                                               | Skip                                           |
| 13   | Bulk bidding (W18ADATE-25)                                                                                           | M                        | S: nothing to build                                                                                                                                                         | L                                                                                               | Already have                                   |
| 14   | Shift trading, single bids, auto-scheduler, why-unfilled, Stripe billing, auth rate limiting (see "Already covered") | H                        | S: nothing to build                                                                                                                                                         | L                                                                                               | Already have                                   |

## Already covered: trading, bidding and the auto-scheduler

Minishift `main` already has the three core features that Better-Roster sells as its differentiators. They carry over from RMS and have been developed further.

- **Shift trading.**
  - Server routes: post, offer, owner response, manager action and cancel (`server/src/routes/shift.routes.ts:67-128`). Controllers at `server/src/controllers/shift.controller.ts:405-831`. Service at `server/src/services/shift.service.ts:328-634`.
  - Client calls: `client/src/api/ShiftTrading.api.ts:67`, `:111`, `:132`, `:152`.
  - Page: `client/src/pages/ShiftTrading/ShiftTrading.tsx`, routed at `client/src/router.tsx:123`.
- **Shift bidding.**
  - Server routes: available, mine, bidders, place, bulk and withdraw (`server/src/routes/bids.routes.ts:15-35`). Service at `server/src/services/bid.service.ts:20-187`.
  - Page: `client/src/pages/Bids.tsx`, routed at `client/src/router.tsx:124`.
- **Auto-scheduler.**
  - Monthly solve: `POST /scheduler/generate-schedule` (`server/src/routes/scheduler.routes.ts:10-16`), handled at `server/src/controllers/schedule.controller.ts:32-125`.
  - Date-range solve: `server/src/routes/roster-week.routes.ts:84-88`, calling `server/src/services/range-solve.service.ts:121-200`.
  - Solver: `server/microservices/python-autoscheduler/scheduler.py:397-478` and `constraints.py:490-562`.
  - Why-unfilled explanations: `explain.py:206`, with `client/src/components/roster/WhyUnfilled.tsx`.
  - Page: `client/src/pages/Scheduler.tsx`, routed at `client/src/router.tsx:119`.

User value H. Effort S (nothing to build). Risk L. Recommendation: Already have.

## 1. Bulk bidding (W18ADATE-25)

Better-Roster (on `master`, unchanged on `wip`):

- `POST /bids/bulk` (`master:server/src/routes/bids.routes.ts:18`).
- `BidService.placeBulkBids` loops over `placeBid` with a try/catch per shift, so a failure on one shift does not stop the rest (`master:server/src/services/bid.service.ts:139-167`). Each bid is compliance-checked against the bidder's assigned shifts (`:110-121`).
- Client bulk mode is at `master:client/src/pages/Bids.tsx:475-479` and `:532-557`. The story is marked done at `master:USER_STORIES.md:227-234`.
- The WIP UI rewrite repeats it (`wip:client-new-backup/src/pages/ShiftBids.tsx:343-347`).

Minishift (same design, inherited from RMS):

- Route `server/src/routes/bids.routes.ts:29`. Controller with a total/successful/failed summary at `server/src/controllers/bids.controller.ts:55-91`. Service at `server/src/services/bid.service.ts:142-170`, with each bid checked against the venue's own limits (`:111-124`).
- Client: `client/src/api/bids.api.ts:66-68` and `client/src/pages/Bids.tsx:860-873`. Bulk withdraw is done client-side; the comment at `:884` notes there is no bulk-withdraw endpoint.
- Exposed to agents: `packages/mcp-server/src/tools/bids.tools.ts:67` (`bids_place_bulk`) and `packages/agent-sdk/src/resources/bids.ts:34-39`. Integration tests start at `server/tests/integration/bids.routes.test.ts:496`.
- A manager awards a bid through `shiftAssign` (`client/src/pages/Bids.tsx:992-996` calls `client/src/api/ShiftAssign.api.ts:107-113`, which calls `/shifts/assignShift`). That path is compliance-gated (section 2).

Notes:

- Bidding requires an exact role match (`server/src/services/bid.service.ts:106-109`), but the solver accepts equal-or-higher roles (`server/microservices/python-autoscheduler/scheduler.py:179-183`). So a team leader cannot bid on a team-member shift that the solver would give them.
- The `shiftIds` array has no explicit length cap (`server/src/controllers/bids.controller.ts:60`). Only the JSON body limit applies (`server/src/app.ts:61` sets no limit option). Each bid costs about three queries.

User value M. Effort none. Risk L. Recommendation: Already have. The role rule is Owner decision 7.

## 2. Hard compliance rules and enforcement points

Better-Roster (`master`):

- Limits are fixed constants (`master:server/src/constants/compliance.constants.ts:1-5`), and the solver uses the same fixed values (`master:server/microservices/python-autoscheduler/constraints.py:14-19`).
- The check is at `master:server/src/services/compliance.service.ts:18-78`.
- Gated paths:
  - manual assign: `master:server/src/controllers/shift.controller.ts:155-191`, gate at `:166-176`
  - trade offer: `:424-462`
  - bid placement: `master:server/src/services/bid.service.ts:110-121`
- Ungated paths:
  - bulk-assign: `master:server/src/controllers/shift.controller.ts:297-320`
  - manager trade approval: `master:server/src/services/shift.service.ts:533-573`
- The story says the system prevents non-compliant assignments (`master:USER_STORIES.md:139-146`). Better-Roster has the same gaps as Minishift, so there is nothing to port.

Minishift (`main`): the limits are configurable per venue.

- Types and defaults: `shared/types/settings.types.ts:5-12`, `:48-53` (defaults 12/152/10) and `:56-60` (bounds).
- Table: `db/migrations/007_company_settings.sql:11-20`.
- Read with a fallback to defaults: `server/src/data-access/settings.repository.ts:43-69`. Upsert: `:72-96`.
- Admin-only `PUT /settings` (`server/src/routes/settings.routes.ts:21-26`), validated at `server/src/controllers/settings.controller.ts:51-80`. Form at `client/src/pages/Settings.tsx:43`.
- The venue timezone decides where a day starts (`server/src/services/compliance.service.ts:41-45`).
- The per-shift gate is `ComplianceService.checkShiftCompliance` (`server/src/services/compliance.service.ts:55-118`). The week audit is `auditShifts` (`:137-219`).

| Write path                                                               | Compliance at write time                                                                 | Evidence (Minishift `main`)                                                                                                                                                                                                                                       |
| ------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Auto-scheduler (monthly and range solves)                                | Hard constraints using the venue's limits                                                | `server/src/controllers/schedule.controller.ts:32`, `:99-101`; `server/src/services/range-solve.service.ts:126`, `:172-174`; `server/microservices/python-autoscheduler/scheduler.py:110-117`; `server/microservices/python-autoscheduler/constraints.py:523-560` |
| Manual assign (roster grid, bid award)                                   | Blocked with 400 and warnings                                                            | `server/src/controllers/shift.controller.ts:231-246`                                                                                                                                                                                                              |
| Bid placement, single and bulk                                           | Each bid blocked if non-compliant                                                        | `server/src/services/bid.service.ts:111-124`                                                                                                                                                                                                                      |
| Trade offer                                                              | Both parties checked                                                                     | `server/src/controllers/shift.controller.ts:531-573`                                                                                                                                                                                                              |
| Manager approves a trade                                                 | Not re-checked before the swap                                                           | `server/src/controllers/shift.controller.ts:714-769` calls `server/src/services/shift.service.ts:551-591`                                                                                                                                                         |
| `PATCH /shifts/bulk-assign`, also MCP `shifts_bulk_assign`               | Not checked                                                                              | `server/src/controllers/shift.controller.ts:361-403`; `server/src/services/shift.service.ts:248-263`; `packages/mcp-server/src/tools/shifts.tools.ts:98-117`                                                                                                      |
| `PATCH /shifts/update` (calendar edit sends new times and `employee_id`) | Not checked, and skips the shift-length cap that create applies                          | `server/src/controllers/shift.controller.ts:833-913` vs `:122-127`, `:174-179`; `client/src/components/ShiftCalendar.tsx:283-292`                                                                                                                                 |
| Publish                                                                  | Re-audits the week and lists violations; publishing with violations is allowed by design | `server/src/services/roster-publish.service.ts:70-75`, `:93-100`                                                                                                                                                                                                  |
| HR violation feed                                                        | Live read of recent breaches                                                             | `server/src/data-access/hr.repository.ts:407-420`                                                                                                                                                                                                                 |

These gaps are a known design choice, not a new discovery. The docstring at `server/src/services/compliance.service.ts:128-132` says that hand-assigned, moved and traded shifts reach the roster without the per-shift gate, and that publish re-reads the week instead. What has changed is exposure: bulk-assign is now an MCP tool for AI agents. There is also a blind spot. The publish audit only sees shifts in the week being published, so a monthly cap breached across several weeks of edits is not flagged there (`server/src/services/compliance.service.ts:173-175`).

Fix design, if approved:

- Edit: when times or the assignee change on an assigned shift, run `checkShiftCompliance` against the person's other shifts (excluding this one), plus the length cap.
- Bulk-assign: in the controller, group pairs by employee and check each pair against existing shifts plus the pairs already accepted in the same batch. Two pairs in one request can breach together, so a per-pair check is not enough. Gating in the controller leaves the solver unaffected, because both solver paths call `ShiftService.bulkAssignShifts` directly (`schedule.controller.ts:118`, `range-solve.service.ts:194`).
- Trade approval: re-run the two offer-time checks before `swapShiftEmployees`.

User value H. This is the product's stated wedge (`ROADMAP.md:43-45`). Effort S. Risk M. Recommendation: Already have, with the gap closure as Owner decision 1.

## 3. Notifications centre (W18ADATE-30)

Better-Roster has planned it but not built it.

- Marked Planned at `master:USER_STORIES.md:263-282`, listed as future work at `master:README.md:1079-1084`, and listed in `master:ROADMAP.md:31-35`.
- `server/src/services/notification.service.ts` is 0 bytes on both `master` and `wip`.
- The only in-app feedback on `master` is a per-page toast (`master:client/src/pages/Dashboard.tsx:25-39`, `:106-119`).
- `master:README.md:45` says the system notifies eligible staff of new open shifts. No code does this; a grep for notification code on `master` finds only those toasts.
- WIP-only mock UI with hard-coded data:
  - A bell dropdown with three fixed items and a "Mark all as read" button (`wip:client-new-backup/src/components/dashboard/DashboardHeader.tsx:19-23`, `:46-87`).
  - An Inbox card with All, Action and Messages tabs and inline Accept/Decline on trade requests (`wip:client-new-backup/src/components/dashboard/Inbox.tsx:19-29`, `:32-84`, `:136-148`, `:240-251`).

Minishift (`main`):

- `server/src/services/notification.service.ts` is 0 bytes.
- `client/src/components/AppShell/Topbar.tsx:24-26` says there is deliberately no bell because nothing is sent.
- The only outbound notice is the publish email, one per rostered person (`server/src/services/roster-publish.service.ts:156-163`, `server/src/services/roster-notice.service.ts:40-52`, `server/src/services/email-templates.ts:33-39`). The other emails are password reset and staff invite (`server/src/services/email-templates.ts:60`, `:90`).
- Docs drift: `docs/FEATURES.md:36` and `:119-126` (at `ea78e54`) described notifications, including a notification centre, as built. Corrected in the commit that added this memo: the feature is now marked planned, not built.

Proposed scope:

- Events:
  - trade offer received (to the owner)
  - owner accepted (to managers)
  - trade approved or rejected (to both staff)
  - bid awarded or lost (to bidders)
  - shift assigned, changed or cancelled after publish (to the assignee)
  - optionally, a new open shift (to eligible staff)
- A `notifications` table: company, recipient, type, JSONB payload, created_at, read_at.
- An unread badge and list in the top bar, refreshed by polling.
- Email for trade and bid outcomes and post-publish changes, through `EmailService`. Preferences come later.

User value H. Effort M. Risk M. Recommendation: Port. Nothing to port in code; use the Better-Roster stories and the Inbox "Action" tab as the spec.

## 4. Audit trail with compliance export (W18ADATE-31)

Better-Roster has planned it but not built it.

- Planned at `master:USER_STORIES.md:309-324`, future work at `master:README.md:1100-1105`, and in `master:ROADMAP.md:40-43`.
- `master:README.md:35` claims complete logging of trade actions. No log table or logging code was found.
- The role-change audit in W18ADATE-9 (`master:USER_STORIES.md:69`) was not found in either codebase.
- WIP-only mock page `wip:client-new-backup/src/pages/AuditLogs.tsx`:
  - The entry shape: action, category (auth, user, shift, settings, system), actor, target, timestamp, IP, details (`:34-44`).
  - The data is an empty array (`:46`).
  - The Export button has no handler (`:113-117`).
  - Search and category filter (`:122-145`), and a "connect to backend" placeholder (`:199`).

Minishift (`main`) already has:

- Publish receipts. These are immutable snapshots of each publish: who published and when, the limits in force, totals, violations (including any published anyway), every shift, and hours per person.
  - Table: `db/migrations/011_publish_receipts.sql:7-31`.
  - Service: `server/src/services/publish-receipt.service.ts:30-65`, `:69-102`.
  - Routes: `server/src/routes/roster-week.routes.ts:57-70`.
  - Export: print or save as PDF only (`client/src/components/roster/ReceiptDialog.tsx:81-85`).
- Week audit at publish: `server/src/services/compliance.service.ts:137-219`, used at `server/src/services/roster-publish.service.ts:70-75`.
- HR violation feed: `server/src/data-access/hr.repository.ts:407-420`.
- An auditor-ready CSV for policy acknowledgements: `server/src/controllers/policy.controller.ts:90-112` and `server/src/services/policy.service.ts:331-380`.
- Partial actor fields: `trades.reviewed_by` and `rejection_reason` (`db/init.sql:148-149`), and `rosters.published_by` (`db/migrations/009_roster_publishing.sql:21`).

Minishift is missing:

- An event log of who created, edited, assigned, unassigned or deleted a shift, decided a trade or bid, or changed a role or the settings. A grep finds no audit table in `db/`.
- A machine-readable export of receipts.

Recommendations:

- Receipt CSV export (rank 3): Port. Effort S, risk L. It covers the "prove what I published and against which limits" need with data already stored.
- Event log (rank 4): Port later. Effort M, risk M. It becomes necessary if Owner decision 1 adds manager overrides, because an override needs a recorded reason.

The PDF lists missing audit logging among debts to avoid from day one (PDF p.4).

## 5. `client-new-backup/` and `roster-studio-main.zip`

`client-new-backup/` exists on WIP only (0 files on `master`, 108 on `64c1e25`).

- It is a Lovable-generated app (`wip:client-new-backup/README.md:1-5`) built with Vite, React, shadcn-ui and Tailwind (`README.md:53-61`; `wip:client-new-backup/package.json:44`, `:60`, `:81`).
- Routes (`wip:client-new-backup/src/App.tsx:30-104`): Landing, Login, Register, Dashboard (calendar plus Inbox), Assign Shifts, Shift Bids, Shift Trades, Manage Users, Audit Logs, Metrics. Sidebar at `wip:client-new-backup/src/components/dashboard/DashboardSidebar.tsx:28-64`.
- Only Login, Register and ShiftBids call the API. ShiftBids re-implements bulk bid and bulk withdraw.
- The other pages are UI only, with empty or hard-coded data:
  - Metrics shows zeros (`wip:client-new-backup/src/pages/Metrics.tsx:38-42`, `:83-84`).
  - Inbox and the bell use fixed messages (see section 3).
- The header links to `/dashboard/settings` and `/dashboard/profile` (`wip:client-new-backup/src/components/dashboard/DashboardHeader.tsx:91`, `:117`), which have no routes in `App.tsx`.
- The landing page sells features that do not exist: Time & Attendance, Analytics & Reports, Team Communication (`wip:client-new-backup/src/pages/Landing.tsx:21-46`).

`roster-studio-main.zip` (committed on WIP only, listed and not extracted):

- It is a GitHub archive (archive comment `4160edf`) of the same Lovable prototype before it was wired to the backend. It has 100 entries, 50 of them under `src/components/ui/`, and the same page set.
- It lacks `api/`, `context/`, `ProtectedRoute`, Login, Register, `utils/`, `theme/`, the Dockerfile and `nginx.conf`.
- By listing, 24 files have the same size as in `client-new-backup/` and 10 differ: `App.tsx`, the package files, `vite.config.ts`, and six pages, including AuditLogs and ShiftBids. Because the zip was not extracted, the content differences were not examined.

Worth borrowing as ideas:

- An inbox "Action" tab with inline accept/decline (maps onto section 3).
- An audit-log list with search, category filter and export (maps onto section 4).
- Metrics tiles for total hours, shifts completed and active staff. The page's labour-cost chart ("Labor Cost vs Budget", `wip:client-new-backup/src/pages/Metrics.tsx:202`) needs pay rates, and Minishift deliberately has none (`server/src/services/roster-publish.service.ts:37-41`).

The code itself is not reusable: Minishift is built on MUI (`client/package.json:9`) with its own component set under `client/src/components/ui/`.

User value L. Effort L to port the code, S to borrow the ideas into ranks 2 and 4. Risk L. Recommendation: Skip the code and keep the two ideas.

## 6. USER_STORIES items Minishift lacks

User value, effort and risk for each item that needs work are in the ranked table (ranks 2-9 and 12).

| Story (master:USER_STORIES.md)                                             | Better-Roster                             | Minishift `main`                                                                                                                                                 | Recommendation                                                                                                                |
| -------------------------------------------------------------------------- | ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| W18ADATE-22, -24 notifications to traders and bidders (`:213`, `:243`)     | Not built                                 | Missing (section 3)                                                                                                                                              | Fold into Notifications (Port)                                                                                                |
| W18ADATE-9 role-change audit (`:69`), W18ADATE-16 calendar export (`:135`) | Not built                                 | Missing; receipts print only                                                                                                                                     | Fold into sections 3 and 4                                                                                                    |
| W18ADATE-28 analytics dashboard (`:286-305`)                               | Planned                                   | Partial: scheduler KPI tiles (`client/src/pages/Scheduler.tsx:446-461`), HR violation feed; `server/src/services/reporting.service.ts` is 0 bytes                | Port later                                                                                                                    |
| W18ADATE-29 advanced filtering and presets (`:344-359`)                    | Planned                                   | Name search exists (`server/src/routes/shift.routes.ts:47-53`)                                                                                                   | Skip                                                                                                                          |
| W18ADATE-32 timecards and payroll (`:328-340`)                             | Planned; `timecard.service.ts` is 0 bytes | `server/src/services/timecard.service.ts` is 0 bytes; no clock-in code found by grep                                                                             | Port later, integration first (PDF p.4); Minishift already disclaims award interpretation (`client/src/content/legal.ts:139`) |
| INTEGRATION-001 calendar sync (`:506-515`)                                 | Planned                                   | No ICS or `text/calendar` code found by grep                                                                                                                     | Port later                                                                                                                    |
| MOBILE-001 PWA (`:443-452`)                                                | Planned                                   | No web manifest in `client/public` (tree listing)                                                                                                                | Port later                                                                                                                    |
| Shift preferences (`master:README.md:1121`, `master:ROADMAP.md:122`)       | Not built                                 | Not built                                                                                                                                                        | Port later                                                                                                                    |
| BUG-002 scheduler transparency (`:615-619`)                                | Planned                                   | Built: `server/microservices/python-autoscheduler/explain.py:206`, `server/src/services/why-unfilled.service.ts`, `client/src/components/roster/WhyUnfilled.tsx` | Already have                                                                                                                  |
| BILLING-001, ONBOARD-001, ADMIN-001 (`:367-408`)                           | Planned                                   | Stripe subscriptions and portal (`server/src/services/stripe.service.ts:45`), getting-started checklist (`server/src/services/getting-started.service.ts`)       | Already have (Minishift prices differ: $29/$69 vs $49/$149/$399)                                                              |
| SEC-001 rate limiting, SEC-003 CSRF (`:623-639`)                           | Planned                                   | `server/src/middleware/security.middleware.ts:61`, `server/src/routes/auth.routes.ts:35`; same-origin CSRF stance at `security.middleware.ts:93`                 | Already have                                                                                                                  |
| SUPPORT-001 help centre, UI-001 dark mode                                  | Planned                                   | Not found by grep; not assessed                                                                                                                                  | Owner to confirm                                                                                                              |
| ENTERPRISE-001/002/003, INTEGRATION-002/003, MOBILE-002, AI-001/002        | Future                                    | Missing (configurable limits partly cover ENTERPRISE-003)                                                                                                        | Skip for the current target customer (`docs/AUDIT.md:11-15`)                                                                  |

## 7. RMS, capstone zip and the OR-Tools prototype

RMS has nothing to port.

- Minishift `main` already contains `4a94193`.
- Only three of the 44 remote branches have commits that are not in `main`:
  - `517e126` (trade compliance fix on `origin/W18ADATE-21-Shift-Trade-Fix`) is already in Minishift (`server/src/controllers/shift.controller.ts:531-573`).
  - `78d3217` is a lint fix.
  - `eeaf9ea` only adds comments to `availabilityUtils.ts`.
- The capstone zip is a duplicate of RMS `4a94193` (see Sources inventory).

Solver comparison. In this table, Minishift's `scheduler.py`, `constraints.py` and `explain.py` are under `server/microservices/python-autoscheduler/`. Better-Roster's `master:.../` paths are under the same directory on `master`.

| Capability                   | OR-Tools prototype                                                                                          | Better-Roster `master` (same as RMS)                                                  | Minishift `main`                                                                                                                                                                        |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Limits                       | Fixed class constants (`ortools:21-23`)                                                                     | Fixed (`master:.../constraints.py:14-19`)                                             | Per venue (`scheduler.py:110-117`)                                                                                                                                                      |
| Objective                    | Maximise fill (`ortools:165-173`)                                                                           | Maximise fill; the docstring admits no fairness (`master:.../constraints.py:362-381`) | Phase 1 maximises fill; phase 2 holds that count and minimises the sum of squared per-person loads, including hours already rostered (`constraints.py:411-488`, `scheduler.py:397-478`) |
| Staff per shift              | `required_count`, hard equality (`ortools:78-87`)                                                           | At most one                                                                           | At most one (`constraints.py:56-69`)                                                                                                                                                    |
| Role matching                | None                                                                                                        | Hierarchy (`master:.../constraints.py:22-27`)                                         | Hierarchy (`scheduler.py:163-183`)                                                                                                                                                      |
| Rest rule                    | Only between neighbouring shifts in global start order (`ortools:143-163`), so it misses non-adjacent pairs | Present (`master:.../constraints.py:213`)                                             | Every pair on different days (`constraints.py:255-287`)                                                                                                                                 |
| Already-assigned shifts      | Ignored                                                                                                     | Considered (`master:.../constraints.py:281`)                                          | Considered (`constraints.py:323`)                                                                                                                                                       |
| Timezone and daylight saving | None                                                                                                        | Fixed offset                                                                          | IANA zone per instant (`scheduler.py:90-104`)                                                                                                                                           |
| Unfilled explanations        | None                                                                                                        | None                                                                                  | `explain.py:206`                                                                                                                                                                        |
| Preferences                  | None                                                                                                        | None                                                                                  | None                                                                                                                                                                                    |

Prototype defects:

- It multiplies fractional hours by boolean variables (`ortools:123-127`, `:135-141`). CP-SAT is likely to reject this; it was not run.
- The hard equality on headcount makes any understaffed month infeasible (`ortools:87`).

The only idea Minishift lacks is headcount per shift. Minishift covers that need by creating one shift row per seat. No source implements employee preferences; they appear only as backlog text (rank 7).

RMS and the capstone zip: user value L, effort S (nothing to build), risk L, recommendation Already have. Headcount per shift (rank 11): user value L, effort M (solver, data model and UI), risk M (more infeasible solves), recommendation Skip.

## Sources inventory

- RMS (`projects/RMS/capstone-project-25t3-3900-w18a-date`) is a clean clone of `unsw-cse-comp99-3900/capstone-project-25t3-3900-w18a-date` at `main` `4a94193` (26 Nov 2025). Minishift already holds its whole `main` history. Its only unique content is 44 remote-tracking branch refs, and the three commits above, none of which is needed. Safe to archive. Keep it only if the branch names and PR history matter and the GitHub org repo might become unavailable.
- Capstone zip: a GitHub archive of exactly RMS `4a94193`. The archive comment carries that SHA, and its 180 file paths and sizes match `git ls-tree -r -l 4a94193` exactly. It is redundant with the RMS clone and with Minishift's history.
- `Better-Roster/client-new-backup/` (WIP only): the Lovable prototype wired to the Better-Roster API (section 5). It includes a `.env` that was deliberately not read. Keep screenshots or notes of the Inbox and AuditLogs layouts if wanted; the code is not needed.
- `Better-Roster/client-old-backup/` (WIP only): byte-identical to `master:client/src` (all 50 files have the same blob). Redundant.
- `Better-Roster/roster-studio-main.zip`: the unwired Lovable prototype (GitHub archive `4160edf`), superseded by `client-new-backup/`. Redundant.
- `Better-Roster/docs/`: Cypress, Docker, MongoDB-migration and Supabase setup notes. Nothing feature-related.
- Better-Roster `USER_STORIES.md`, `ROADMAP.md` and the PDF are worth keeping as reference. Sections 6 and the next section capture what matters from them. Note that the PDF is gitignored and exists only on disk.
- OR-Tools prototype: an early standalone sketch, superseded. Nothing to keep beyond the headcount idea, which is recommended Skip.

## Go-to-market input from the Shiftopia PDF

All market figures in the PDF are its own claims and were not verified.

- **Target market.** The gap it describes is Australian SMBs with 10-50 staff, poorly served by per-seat pricing and enterprise minimums (PDF p.1). Minishift's target customer is narrower (5-25 staff, `docs/AUDIT.md:11-15`) and sits inside that band.
- **Pricing.** It suggests a flat fee of about $29-49 a month for small teams, to undercut per-user tools (PDF p.1, p.5). Minishift's flat $29/$69 fits. The PDF's unit economics assume about $100 a month per customer. At $69, $40K ARR needs about 48 paying venues, against Minishift's current $500/month goal (`ROADMAP.md:10`).
- **Payroll and awards.** Its sharpest advice is "don't build your own award interpretation engine". Instead, integrate Xero and Employment Hero/KeyPay, with CSV export as the payroll fallback (PDF p.4). This supports rank 3 (CSV export) and putting timecards behind an integration (rank 9). Minishift already disclaims award interpretation (`client/src/content/legal.ts:139`).
- **Audit logging.** It names basic audit logging as a day-one requirement for handling staff data (PDF p.4). This supports rank 4.
- **Notifications.** It cites missing in-app messaging as a competitor complaint (PDF p.1). This supports rank 2.
- **Channels.** Cold outreach, Australian-keyword SEO, free tools (a labour-cost calculator or roster template), industry associations, small-business communities and accountant partners (PDF p.2, p.4). These are already in `docs/GTM.md` section 4.
- **Benchmarks.** Opt-in trial conversion of 15-25% and SMB monthly churn of 3-7%. The levers it names are annual discounts and value inside the first session (PDF p.3). Minishift's planning assumes at least 10% conversion (`ROADMAP.md:39`), which is conservative by comparison.
- **Hosting and focus.** Host in Australia for buyer trust, and focus on one industry first, hospitality (PDF p.4). Minishift production runs on the owner's own Raspberry Pi on their home network (a LAN address, and the workstation beside it is set to Sydney time), behind a Cloudflare tunnel (`docs/DEPLOY.md`, live deployment note). That suggests the database is in Australia, but it is an inference, not a published fact: the hosting location is still one of the "to be confirmed" items in the app's draft Privacy Policy, and Cloudflare terminates TLS at its edge, so traffic passes through Cloudflare's network.
- **Not applicable.** The PDF's infrastructure advice (Supabase, Vercel) does not apply. Minishift stays on Postgres.

## Owner decisions

1. **Compliance gate on the three ungated write paths** (bulk-assign/MCP, shift edit, trade approval). Choose one:
   - (a) block like manual assign;
   - (b) block, but let a manager override with a recorded reason (needs rank 4);
   - (c) keep publish-time audit only and document it.

   Suggested: (a) now for bulk-assign and trade approval, and for edits that change the assignee or times.

2. **Bulk-assign failure semantics.** All-or-nothing, or per-pair results like bulk bids?
3. **Notifications.** Approve rank 2. (The `docs/FEATURES.md` claim that notifications are built has been corrected. The "audit trail" wording in its shift-trading entry remains; it rests on `trades.reviewed_by` and the review statuses only.)
4. **Compliance export.** Approve the receipt CSV export (rank 3).
5. **Audit event log.** Schedule now or after the first paying venues, and choose a retention period.
6. **Next backlog item.** Pick from: iCal feed, PWA manifest, shift preferences, analytics, and timecards with a payroll integration (Xero or Employment Hero first).
7. **Bidding role rule.** Keep exact-match, or allow equal-or-higher roles to match the solver?
8. **Archiving.** OK to archive the RMS clone, the capstone zip, `client-old-backup/`, `roster-studio-main.zip`, `client-new-backup/` and the OR-Tools prototype? Should `USER_STORIES.md`, `ROADMAP.md` and the PDF be kept somewhere tracked?
9. **Better-Roster repo.** Confirm it is frozen, with the MongoDB rewrite abandoned and not ported.
10. **Hosting region.** Confirm and publish it. Evidence so far: production is the owner's Pi on a home network, which suggests Australia, behind a Cloudflare tunnel that terminates TLS at Cloudflare's edge. The app's draft Privacy Policy still lists the hosting location as to be confirmed (legal review, #75). If production ever moves to a cloud host, pick a Sydney region.

ANSWERS:

1. Do A
2. Whichever is recommended
3. Approve
4. Approve
5. After first paying
6. Do all
7. Allow equal or higher roles to match solver
8. It is ok to archive
9. You look for me and do it if needed
10. Confirmed
