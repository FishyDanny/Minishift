# Why it looks like this

This is the reasoning behind the Minishift redesign. The prototype in this folder shows every screen for every role. This document explains the decisions someone might question, records which current design trends were adopted or rejected, and lists what the design asks of the backend.

The prototype runs without a build step. From the repo root:

```
python -m http.server 5510
```

Then open `http://localhost:5510/design/index.html`. It also opens straight from the file system, except for this page, which loads `DESIGN.md` over http. The dark bar at the top is prototype chrome, not product:

- **View as:** switch between owner, manager, team leader and employee.
- **Device:** Auto shows employees on a phone and everyone else on a laptop.
- **Theme:** Auto, Day or Night.
- **Account:** Pro, Small, free trial, payment failed or cancelled.
- **Monitor:** mirrors `MONITOR_ENABLED`.
- **Design notes:** numbered pins on every screen.
- **Replay tour, All screens, Rationale:** this page is the Rationale.

## What was asked, and what I assumed

**Asked for:**

- A new design for every page and feature.
- A distinct experience for admins, managers and regular employees.
- A better policies page: managers write policies in a rich-text editor or upload a PDF, and employees leave read receipts.
- A training tab where people upload their own videos.
- A billing page.
- An onboarding flow and tour that differ by person.
- No obvious AI design tells.
- Explanations for any decision that needs one.

**Assumed:**

- **This is a design, not production code.** The deliverable is a clickable prototype and this rationale. Nothing in `client/` or `server/` changes yet. The last sections list what the build would need and the open questions.
- **Team leaders get their own view.** The data model has four roles, and team leaders work shifts _and_ approve some swaps, so they needed their own view rather than borrowing the manager's.
- **Monitor is designed but stays hidden.** #90 took it off the nav and the price list until the Privacy Act and Surveillance Devices Act sign-off. The screens exist behind the same switch as `MONITOR_ENABLED`.
- **Training is a Pro feature**, alongside policies and onboarding. That's a pricing call for you to confirm.
- **The marketing site (`minishift-site/`) is out of scope.** It's a separate app. The in-app `/` home page is in scope, because it's a route in `router.tsx`.
- **The data is a realistic sample.** Everything uses one café, Brew & Co in Surry Hills, on Thursday 1 October 2026:
  - NSW daylight saving starts that Sunday and Labour Day is the Monday. Both show up on the roster.
  - Every person in the sample has pronouns on their profile, as a real business would record them. Noah uses they/them.

## Concept and principles

Most cafés still have a paper roster taped up somewhere. People mark it up in a few predictable ways:

- The manager pencils in names before committing to them.
- Staff run a highlighter through their own name.
- Someone circles a problem in red pen.
- Gaps stay as gaps.

The design takes those marks and makes each one mean one thing everywhere in the product.

| Mark                    | Meaning                                                  | Where you see it                                                                                      |
| ----------------------- | -------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Ink                     | Published. Staff can see it.                             | Solid shift blocks, primary buttons                                                                   |
| Pencil (dashed outline) | Not published yet. Staff can't see it.                   | Draft weeks, the "next week at a glance" box, unpublished edits                                       |
| Highlighter             | Yours, or where you are                                  | Your shifts and name, the current page and section, your plan, this device, the current video chapter |
| Red pen                 | A rule is broken, something failed, or an action deletes | Rest and hours breaches, declined payments, Delete shift, Cancel subscription                         |
| Hatching                | Nobody's on it                                           | Open shifts, the empty slots in the setup preview                                                     |

The principles that follow from this:

1. **Meaning before decoration.** A colour, a dashed line or a hatch always says the same thing. Positions are never colour-coded, so red never has to share its meaning with "kitchen".
2. **The answer first, then the detail.** Every screen leads with the one thing its reader came for:
   - for staff, their next shift
   - for a manager, what needs them today
   - on read receipts, "9 of 17 signed"
   - on billing, one sentence about the plan
3. **Rules are checked before a person has to decide.** Swaps, pickups and suggestions arrive with their checks already done. A request that breaks a rule says why, and offers an alternative.
4. **Phone first for staff, laptop first for managers.** Same pages, switched by container queries.
5. **Plain words.** Sentence case, Australian spelling, buttons that say exactly what happens, and toasts that repeat the verb.

## Colour

There is one bright colour, the highlighter. Everything else is either neutral or a state, and every state has one job. The neutrals are a cool, slightly blue grey, like ballpoint ink on office paper. I chose them over the warm cream that a lot of generated design defaults to.

| Token                    | Day               | Night             | Its one meaning                                                                                       |
| ------------------------ | ----------------- | ----------------- | ----------------------------------------------------------------------------------------------------- |
| `--hi`                   | #ffec5c           | #e6d24a           | Yours, or where you are                                                                               |
| `--hi-ink`               | #1b2130           | #15181f           | Text on the highlighter                                                                               |
| `--pen`                  | #c62a1d           | #ff7a6b           | A rule broken, an error, a delete                                                                     |
| `--blue`                 | #2554a8           | #8eb1f2           | Waiting on a decision: a swap in progress, a suggestion to accept, the count of things waiting on you |
| `--go`                   | #1d7348           | #5ccb93           | Done: signed, approved, watched, passing                                                              |
| `--wait`                 | #9a5b00           | #f0b54a           | Needs attention soon: due shortly, near a limit, payment retrying                                     |
| `--ink`                  | #1b2130           | #e9ebef           | Text, published shifts, primary buttons                                                               |
| `--ink-2` / `--ink-3`    | #485062 / #626a7b | #b4bac6 / #8e95a3 | Secondary and tertiary text                                                                           |
| `--ground`               | #f3f4f1           | #12151c           | Behind everything                                                                                     |
| `--sheet`                | #ffffff           | #1a1e27           | Tables, grids and documents                                                                           |
| `--rule` / `--hatch`     | #dde0e3 / #d3d6dc | #2c3240 / #353b4a | Lines between rows; the hatching on open shifts                                                       |
| `--on-pen` / `--on-blue` | white             | near-black        | Text on a red or blue fill, so badges stay readable at night                                          |

The one deliberate exception is the wordmark: "mini**shift**" carries a stroke of highlighter, because the logo is the product's one mark. A crawl of every screen confirms the highlighter appears nowhere else except on things that are yours or where you are, and red pen nowhere except breaches, errors, expired documents and actions that remove something.

States are told apart by form as well as colour, so they hold up for people with colour vision deficiency and on a phone in a sunny courtyard:

- **Read receipts:** signed is solid, opened is striped, not opened is empty.
- **Availability:** available is solid, "prefer not" is hatched, can't is empty.
- **Chips:** each carries an icon.
- **Breaches:** a wavy underline plus a dot.

Night is a full second theme, not an inversion. Every colour is a token with a Night value, the highlighter darkens so it doesn't glare, and text placed on a coloured fill switches to a dark ink. Hospitality staff check the roster after a late close, and a white screen at 11pm is unpleasant.

## Typography

**Archivo** is used for the whole product. Its width axis is the reason for choosing it:

- Headings sit at 82% width.
- Times, dates and large numbers sit at 70 to 78% width with heavy weights. They fit narrow roster cells without being cut off, and give the product a timetable-board feel without a second display face.
- Running text uses the normal width and stays comfortable to read.

**Source Serif 4** is used only for policy text: in the editor, the reader and previews. A policy is a document someone agrees to, and it should look like one.

Other type rules:

- Sentence case everywhere.
- No all-caps labels.
- No monospace. The old design used it for data, which is a common tell and doesn't help legibility.
- Numbers in columns use tabular figures.

## Layout and surfaces

- **Navigation on a laptop is a text-only rail on the ground colour.**
  - It holds six to eight short words, and icons beside them would add scanning cost without adding meaning.
  - It sits quieter than the content, so the page leads.
  - Counts sit at the right edge as plain numbers, in a blue pill when something waits on you personally. Unread notifications use a neutral ink badge, so red stays reserved for rule breaches.
- **On phones, navigation is a bottom tab bar** with icons and labels: the role's four most-used pages plus More.
- **White sheets only hold objects:** a table, a grid, a document, a form or one panel.
  - Sections are separated by space and rules rather than boxed into cards.
  - There are no rows of identical stat tiles. Where a number matters it sits in a sentence next to the action it leads to: "8 people haven't signed Allergen handling" beside "Remind 8 people".
- **Overlays:** dialogs are for decisions. Side panels hold details you look at while keeping your place, and on phones both become bottom sheets. Confirmations are toasts that never block a tap. On phones a toast moves to the top while a bottom sheet is open.
- **Shape is quiet:** a 4 to 8px radius, with shadows only on things that float (dialogs, menus, the tour checklist).

What I avoided, and what replaced it:

| Common tell                                                    | Replaced with                                                                                             |
| -------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| A row of KPI tiles with "+12% vs last week"                    | A sentence and a button where the number leads to an action                                               |
| Indigo or purple accent, gradients, glass                      | Ink plus one highlighter, states only, opaque surfaces                                                    |
| Inter everywhere, monospace for data                           | Archivo with its width axis, tabular figures                                                              |
| Card grids for everything                                      | Lists with rules; sheets only for tables and documents; a tile grid only for videos, which have a picture |
| Uppercase eyebrow labels, "A · B · C" meta lines, "→" on links | Sentence case, commas, separate lines, plain link text                                                    |
| Sparkle icons for the auto-scheduler                           | "Fill open shifts", with a reason for every suggestion                                                    |
| Coloured left-border bars on cards and selected rows           | Full tinted callouts with an icon; selected rows get a tint and an outline                                |
| "Welcome back, Danny!"                                         | Today's date and what needs you                                                                           |
| Keyboard shortcut hints on every nav item                      | One search box; the command palette is still there on Ctrl+K                                              |

## Navigation by role

| Owner    | Manager  | Team leader           | Employee     |
| -------- | -------- | --------------------- | ------------ |
| Today    | Today    | Today                 | Today        |
| Roster   | Roster   | Roster                | Roster       |
| Requests | Requests | Requests (floor team) | Swaps        |
| People   | People   | Swaps                 | Availability |
| Policies | Policies | Availability          | Policies     |
| Training | Training | Policies              | Training     |
| Settings | Settings | Training              | Settings     |
| Billing  |          | Settings              |              |

Phone tab bars:

- **Owner and manager:** Today, Roster, Requests, People, More.
- **Team leader:** Today, Roster, Requests, Swaps, More.
- **Employee:** Today, Roster, Swaps, Training, More.

More lists the rest in laptop-menu order, plus My profile and Sign out. Monitor appears in the menu only when `MONITOR_ENABLED` is on. A page a role can't use is left out of its menu. If someone follows an old link to one, the page says who it's for and offers a way back, instead of showing an error.

### What merged, what moved, what's new

**Trading and Bidding became Requests and Swaps.** For a manager, a swap and a pickup are both a request waiting on them, so they sit in one queue. For staff, both are ways to get a different shift, so they sit on one Swaps page. The old design had two pages, each split between staff and manager, so everyone had to work out which page they needed.

**The Auto-Scheduler moved into the Roster.** Its suggestions are only useful in the context of the week. "Fill open shifts" puts each suggestion on the grid with a reason ("Chloe bid on this shift", "Holds an RSA and is free Saturday night"). It also lists what it couldn't fill and why. The manager accepts, changes or discards each one without leaving the roster.

**Templates moved under the Roster**, where they're applied.

**Employees and HR Center became People.** A café owner thinks "my people", not "HR". Starting, Leaving and Issues are tabs, and every person has one page with their documents, policies, training and history.

**Modals & Elements became the Design system page.** It documents tokens and states instead of listing components.

**New:**

- Training.
- Requests.
- The owner setup.
- Welcome flows for each access level.
- The Getting around tour.

The **All screens** page maps every route in `router.tsx` to where it lives now.

## Page by page

### Today

- **Employee:**
  - The next shift leads: the day and how soon, the time set large in highlighter, the position, the hours and who they're working with. "Swap or give it away" and "Add to calendar" sit right under it, and any swap offer on a later shift is flagged.
  - Then a short to-do list in deadline order (answer a swap offer, sign a policy, finish a required video), the week as a 7-day strip with their shifts highlighted, open shifts they could pick up, and their hours against the monthly limit.
- **Manager:**
  - "On the floor now" is a timeline of every shift today with an ink line at the current time (not red, which is kept for breaches), plus one sentence about coverage.
  - "Needs you" is one ordered list where each row is a sentence and a single button that goes where it's fixed: swaps, pickups, the unpublished roster, unsigned policies, staff videos to check, starters and leavers.
  - "Next week at a glance" is drawn in pencil, because staff can't see it yet.
- **Owner:** the manager's Today plus one modest Business section: the plan and next payment in one sentence, and people against the plan's cap.
- **Team leader:**
  - Their team's timeline first, with a switch to everyone.
  - Only the floor-team swaps they can approve.
  - Their own shifts. Sam's own request to give his Saturday open to Grace is shown as blocked by the rest rule, with "Offer it to someone else".
- **No stat tiles.** The counts are in the sentences.

### Roster

- **Pencil until published, ink after.**
  - Next week is a draft. Every shift has a dashed outline and the header says "In pencil until published".
  - Publishing says exactly what it will do ("Publish and notify 15 people") and turns the week to ink.
  - A roster that breaks a rule can't be published. The breach comes with a one-click fix (swap Josh and Leo on Saturday).
- **Open shifts have their own hatched row per position**, so they read as holes.
- **Monthly hours sit under each name**: a small bar against the 152-hour limit, which turns amber near it.
- **Fill open shifts** pencils suggestions onto the grid in blue (waiting on your decision), each with a reason, and lists what it couldn't fill.
- **Real dates appear in the column headers**: Labour Day and the daylight saving change.
- **Views:** day (a timeline), week, and month (counts, open shifts and breaches per day, for spotting which weeks still need work). On a phone the week grid becomes a day strip and a list.
- **Templates** are weeks without names. Applying one adds every shift in pencil, all open, and Fill open shifts does the rest.
- **Team leaders** edit but don't publish, and the page says so instead of showing a disabled button.
- **Staff see My shifts first**, each with who they're working with and a Swap button, then the whole team's published week with their own row highlighted. Next week appears the moment it's published. Until then the page says when to expect it.

### Requests (owner, manager, team leader)

- **Tabs:** Swaps, Open shift pickups and History.
- **Every swap shows:**
  - both shifts as roster blocks
  - the requester's note
  - the checks it passed, in plain words, including the hours it adds against the monthly limit
  - a tracker showing whose turn it is
- **A swap that breaks a rule can't be approved.** The page says why in one line, makes "Decline and explain" the primary action with the reason filled in, and offers someone who could take the shift instead ("Ask Priya instead"). A dead end becomes a suggestion.
- **Pickups list everyone who asked**, ranked, each with a note: hours that week, or that their last day is before the shift.
- **Swaps still waiting on staff** sit in a quiet list, so the manager knows they're coming.
- **Team leaders' swaps approve themselves when every check passes.** A floor-team swap that passes every check is approved straight away and listed under "Approved automatically". The team leader is told and can reverse it until the shift starts. Only swaps that need judgement, or that the team leader is part of, wait for a person. The rest go to Jordan.

### Swaps (employee, team leader)

- **Offers waiting on you come first.** Each shows what you give and what you get, the effect on your hours, the other person's note and the checks.
- **Then your own requests**, with a tracker.
- **Then open shifts you can pick up.** A clash is shown with its reason rather than hidden ("Can't take this: clashes with your open, 6:30am to 2:30pm"). Asking for a shift explains that Jordan chooses and you'll get a notification either way.
- **Posting a swap:** pick the shift, give it away or swap for one of theirs, choose who sees it, add a message. The rule checks show before you post, so staff don't send requests that will be refused.

### Availability

- **Staff paint a weekly pattern by dragging** across a 7-day by 17-hour grid, with three states: available, prefer not and can't. "Prefer not" is new, and it gives the scheduler room to be kind.
  - It repeats every week or every fortnight.
  - A live sentence sums it up ("About 56 hours a week, mostly mornings and afternoons").
  - Date exceptions sit underneath for exams and weddings.
  - Every cell is keyboard operable.
- **The page explains that published shifts don't move**, and points to Swaps instead.
- **Managers see team availability for next week by day**: bars for each person, pencilled-in shifts outlined on top, and a list of who's out and why. A shift pencilled in for someone who's out is called out.

### People (owner, manager)

- **Everyone:** one table with position, employment type, access level, hours this week, October hours against the 152 limit, status (active, starting with progress, leaving) and certificates about to expire. It sits under a search box and a position filter, and the plan cap is stated in words. Invites not yet accepted sit underneath, with Send again and Cancel invite.
- **Invite:** first name, email (or a mobile), position, employment type and start date. Each access level describes what it can do before you choose one, so nobody makes a casual a manager by accident. An email gets a link straight away. With only a mobile, the link is copied so the manager can send it in their usual messaging app. Minishift sends no texts. A code that expires in 24 hours and pasting a list also work.
- **Starting:** onboarding reduced to one line per person: ready to roster, or not, and exactly what's missing. Only required items block rostering; the RSA card is required only for bar shifts.
- **Leaving:** a checklist (exit chat, keys, final pay, removing access). It's honest that Minishift records that access was removed elsewhere; it doesn't remove it for you.
- **Issues:** the "unified violation feed" from the HR spec. Rule breaches, blocked swaps, expiring certificates and unsigned policies sit in one place, each linking to where it's fixed, and can be marked resolved with a note.
- **A person's page:** contact details you can copy, an Actions menu, and tabs for Overview, Documents, Policies, Training, Availability and History.

### Policies

These were asked for specifically, so they get the most depth.

- **Two ways in, one result.** Write it in the editor, upload a PDF, or start from a template written as a starting point for Australian hospitality. All three lead to the same publish settings and the same read receipts.
- **The editor looks like the result.** You write on the serif page staff will read. The toolbar has only what a policy needs:
  - paragraph, heading and subheading
  - bold, italic and underline
  - bulleted and numbered lists
  - a link
  - an Important box
  - a divider
  - undo and redo

  There are no fonts or colours, so every policy reads the same way on a phone. It saves as you type, counts words and reading time, and has a phone preview for checking length.

- **Publish settings sit beside the text:**
  - who it's for: everyone, some positions, or new starters only
  - read only, or read and sign
  - a due date
  - automatic reminders
  - whether it goes into onboarding
- **Updating a live policy asks one question: everyone signs again, or a small fix that keeps signatures.** Changing a rule needs fresh signatures. Fixing a phone number shouldn't notify 17 people. A "what changed" note goes to staff, old signatures stay on record against their version, and Versions shows every version with a comparison.
- **PDFs get a two-line summary and are shown page by page.** PDFs are hard to read on a phone. Replacing a PDF is a new version with the same re-sign choice.
- **Read receipts record four steps, not one tick: sent, opened, read to the end, and signed.** Each step has a time and a device. Selecting a name shows that person's full trail, including reminders. "I never saw that policy" gets answered with what actually happened. The page leads with one number (9 of 17 signed), splits the rest into opened and not opened (they need different follow-ups), and puts "Remind 8 people" next to it. The signing record downloads as a CSV.
- **Staff get a to-do list, not a library.** Each item shows what to read, by when, and how long it takes. An updated policy moves back to the top with the manager's note about what changed, and the changed section is marked in the reader.
- **Signing unlocks at the end.** A progress bar fills as you read, and signing unlocks when you reach the end. A tick plus a typed full name is a clearer record than an "I agree" button, and the receipt shows when, as whom and which version. While an account is paused, signing is paused and the page says so.

### Training

- **Anyone can upload.** In a café the best teacher is the head barista, not the owner.
  - Phones open the camera straight from "Record or choose a video".
  - Uploads have a title, topic, description, chapters, who should watch, an optional one-question quick check and a poster frame.
  - Uploads are capped at 5 minutes. A staff member's first two uploads go to a manager to check. After two are approved, their videos go live straight away (Sara's already do). Both rules can be changed in Settings.
- **The library is the one tile grid in the product**, because videos have a picture. Each poster is typographic rather than a stock photo: the title on a muted panel, its duration, and a watched tick or a progress bar. Staff see "Required for you" first, and every video shows who made it.
- **The player:**
  - Chapters, with the current one highlighted (where you are).
  - Watching to the end marks a video as watched.
  - An unmarked quick check.
  - A questions-and-tips thread.
  - A link to the related policy (the allergen video goes with the allergen policy).
- **Managers get:**
  - a review queue: publish, publish and make required, ask for changes, or decline
  - a progress matrix of who has watched what, with dates, percentages, "not required" cells and a Remind button for anyone overdue

### Me

- **Personal details** (including optional pronouns), emergency contact, documents and certificates. Expiries are amber within 30 days and red when expired.
- **Employment details are read-only** and say who to ask, because they come from the employment agreement.
- **Your records:** shifts, policies signed, training watched, availability.
- **Signed-in devices and sign-out**, and a plain account of what Minishift keeps about you, who sees it, and how to download it.
- **It says plainly that pay, tax and super are handled by payroll, not Minishift.**

### Settings

- **Owners and managers have four groups:**
  - **Your business:** business, opening hours, rules and limits, positions.
  - **How things work:** swaps and approvals, new starters, training, permissions.
  - **Just you:** notifications, calendar, your account.
  - **Account** (owner only): data and account.
- **Rules and limits** explains each number in a sentence. It checks this week and next against your changes as you type, and flags any breach.
- **Permissions** is a fixed matrix rather than custom roles, so four access levels stay easy to explain.
- **Staff only see how they hear about things:**
  - notifications by event and by channel (app or email), with quiet hours. There's no SMS, so it costs nothing to send
  - a calendar subscription link with steps for Google, Apple and Outlook
  - their account

### Billing

See "Billing states" below. Staff who open Billing see who handles it. When the account is paused they also see what that means for them: what they can still do, and what's paused until the owner restarts it.

### Public pages

- **Home:** the in-app `/` page shows the product's real moment instead of an illustration: a floor-team roster where a swap that breaks the 10-hour rest rule is caught in red pen. Below it are what it does as a short list, the two plans, a short FAQ and a footer. There are no stats or testimonials it can't back up.
- **Sign in:** with a wrong-password state that says what to do.
- **Create a business:** password rules tick as you type, under "14 days free. No card needed."
- **Join with a code:** the code comes pre-filled from the invite link. The page confirms the business, the position and who invited you before you make an account. An expired code says when it expired, that codes last 24 hours, and who to ask.

### Monitor (behind `MONITOR_ENABLED`)

- **It's transparent to the employee.** The employee sees exactly what their manager sees about them, and the manager has "See what Priya sees".
- **Capture happens only inside scheduled remote shifts.** The week view draws capture against shifts, so café shifts and evenings are visibly empty.
- **There's no productivity score.** Time is split into active, idle, paused and on a flagged site, because a single number invites the wrong conclusions.
- **Screenshots are blurred by default.** Revealing one asks for a reason and is logged, and the employee sees the log.
- **Data is kept for 30 days**, then deleted automatically.
- **The blocklist is plain patterns** with a severity. A flag never does anything by itself.
- **The employee can** pause, download their data, ask for deletion and withdraw consent. These stay available even if the business stops paying.
- **When the flag is off**, the page explains why Monitor is switched off. It never appears on the price list.

### Everywhere

- **Search and the command palette:** pages, people, policies and videos.
- **Notifications:** opened from the bell, each with an Open link, plus a link to notification settings.
- **The design system page** documents the tokens, shift states and components. The index maps every route.

## Onboarding and the tour

**Owner:**

- Creating a business leads into a five-step setup: your business, opening hours, positions, your team, first roster. A live preview of the week fills in beside the form as you answer, with hatched open shifts sized to your hours. "Finish later" is always there.
- Then a checklist of real tasks:
  - invite your team
  - check the rules
  - fill next week's open shifts
  - publish the roster
  - add your first policy
  - check billing

**Manager:**

- A short welcome from the owner that says what a manager can and can't do.
- Then the checklist:
  - see who's on today
  - fill open shifts
  - approve or decline a swap
  - see who hasn't signed a policy
  - check a video a staff member uploaded

**Team leader:**

- A welcome that explains they can edit the roster, that floor-team swaps passing every check approve themselves (and they can reverse one), and that a manager publishes.
- Then the checklist:
  - your team today
  - see what was approved for your team
  - swap one of your own shifts
  - upload a training video

**New starter:**

- A phone checklist that starts with the owner's own welcome message, their start date and which door to use.
- One honest status line: "You can't be put on the roster yet. 4 things left." It explains that everything marked "Needed before your first shift" must be done first.
- Items link straight into the real reader, player and availability pages. The RSA card is listed, but it only matters for bar shifts.
- When everything required is done, the page says Jordan can now roster them.

**Employee:**

- Find your next shift.
- Answer Alex's swap offer.
- Tell us when you can work.
- Read and sign the allergen policy.
- Watch a required video.
- Choose how you hear about changes.

**How the tour works:**

- **"Show me" opens the right screen and rings the control in highlighter.** It shows a short hint with Got it and Not now.
- **The step ticks itself off when you do the thing.** Approving the swap or signing the policy counts. Clicking Next doesn't.
- **It never covers what it points at.**
  - On phones and for large targets, the hint docks at the bottom. It takes the place of the checklist pill while it's up, and the page gains room to scroll clear of it.
  - Taps on the hint's text pass through to the page; only Got it and Not now catch them.
  - Steps that need a press ring the control itself (the Accept and Decline row, the Publish buttons), not the whole card.
  - On phones the checklist starts as a small pill.
- **It's always available.** It can be minimised or hidden, and brought back from the help button.

People skip slideshow tours. They finish checklists of real work.

## Billing states

The page leads with a sentence, not a pricing grid, and the sentence and its main button change with the state.

| State          | The sentence says                                                                            | Main action                         |
| -------------- | -------------------------------------------------------------------------------------------- | ----------------------------------- |
| Pro            | "You're on Pro. $69 a month. Next payment Wed 14 Oct 2026 on Visa ending 4242."              | Update card                         |
| Small          | "You're on Small", with people against the 25 cap, amber near it, and what Pro adds          | Upgrade to Pro                      |
| Free trial     | Days left, the end date, and that no card is needed yet                                      | Choose a plan                       |
| Payment failed | The declined amount and date, and when Stripe retries. Nothing changes for staff until then. | Update card (retries straight away) |
| Cancelled      | When it ended, that everything is read-only and nothing is deleted                           | Restart subscription                |

On every state:

- **Plans:** Small and Pro sit side by side with their real differences. There's no Premium column, because a tier that can't legally ship doesn't belong on a price list (#90). "No lock-in. Change or cancel any time." is said once.
- **Payment method and billing details:** the card, business name, ABN and billing email. Card changes open Stripe's page, and the page says so.
- **Invoices:** the full list, with each invoice's status.
- **GST:** one sentence explains that Minishift isn't registered for GST yet, so invoices don't include it.
- **Cancelling is as easy to find as upgrading.** The flow says when access ends, that staff can still see published shifts, and that nothing is deleted. It asks for an optional reason. There are no guilt trips.

Everyone else sees a banner on every page that matches the state. In a cancelled account, policies and training stay readable (they were paid for), and every change is paused with a reason.

## Accessibility

**Contrast**, measured with the WCAG formula. Every text pair passes 4.5:1 in both themes:

| Pair                            | Day    | Night  |
| ------------------------------- | ------ | ------ |
| Ink on ground                   | 14.6:1 | 15.3:1 |
| Secondary text on sheet         | 8.1:1  | 8.6:1  |
| Tertiary text on ground         | 4.9:1  | 6.1:1  |
| Tertiary text on sheet          | 5.4:1  | 5.5:1  |
| Highlighter text on highlighter | 13.3:1 | 11.6:1 |
| Red pen on sheet                | 5.6:1  | 6.6:1  |
| Red pen on its tint             | 4.8:1  | 5.9:1  |
| Green on its tint               | 5.1:1  | 7.0:1  |
| Amber on its tint               | 4.9:1  | 7.6:1  |
| Blue on its tint                | 6.2:1  | 6.6:1  |
| Button text on primary button   | 16.1:1 | 14.9:1 |

A crawl of all 394 reachable screens, in both themes on laptop and phone and in every account state, checks the computed colour of every piece of text against its background. None fall below 4.5:1.

**Targets (WCAG 2.2, 2.5.8):**

- On a laptop, buttons are 36px tall and small buttons 30px.
- On a phone, buttons are 42px and small buttons 36px, the tab bar is 56px, and More page rows are 48px.
- Toggles are 40 by 24px.
- Checkbox rows, text buttons, breadcrumbs, the wordmark and links that stand on their own line are at least 24px.
- The only smaller targets are names and titles linked inside text or inside well-spaced table rows, which the spacing exception covers.
- An audit of every screen at both widths found nothing else.

**Focus:**

- Every control shows a visible 2px focus ring.
- Dialogs move focus in and Escape closes them.
- The tour hint and toasts never cover the control in use (2.4.11, focus not obscured).

**Structure:**

- Real buttons, links and labels throughout, with `aria-label` on icon-only buttons and `aria-pressed` or `aria-selected` on toggles.
- Read-receipt bars and meters carry a text equivalent.

**Motion:** there are no ambient animations. The few transitions follow an action and switch off under `prefers-reduced-motion`.

**Language:** plain words at a reading level that suits casual staff, with times written the way people say them (6:30am).

## Trends adopted and rejected

I checked what well-regarded SaaS and workforce tools are doing in 2025 to 2026, and kept a trend only if it helps shift workers and managers and fits the marked-up-roster concept.

| Trend                                                                               | Decision                  | Why                                                                                                                                                        |
| ----------------------------------------------------------------------------------- | ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mobile-first for frontline staff, with the critical information on the first screen | Adopted                   | Staff live on their phones; the next shift is the first thing on Today                                                                                     |
| Bottom tab bar on phones, kept short (Material 3 Expressive)                        | Adopted                   | Thumb reach. Five targets, about 56px tall                                                                                                                 |
| Bottom sheets for dialogs on phones                                                 | Adopted                   | Reachable, and they keep context                                                                                                                           |
| Dark mode as a full theme                                                           | Adopted, not as default   | Late-close checking. Light suits the paper concept and daytime use                                                                                         |
| Progressive disclosure: one answer first, then detail                               | Adopted                   | Today, read receipts and billing all lead with one sentence or number                                                                                      |
| Checklist-launched, user-triggered tours of five steps or fewer                     | Adopted                   | Tours launched from a checklist complete far more often than auto-played ones (Chameleon 2025). Each "Show me" is a one-step tour                          |
| A quieter sidebar, so content leads (Linear's 2025 to 2026 refresh)                 | Adopted                   | A text-only rail on the ground colour                                                                                                                      |
| Tables as the primary surface for managers                                          | Adopted                   | People, receipts, training progress and invoices are real tables                                                                                           |
| Command palette                                                                     | Adopted, quietly          | Ctrl+K and the search box, without shortcut hints everywhere                                                                                               |
| WCAG 2.2 target size and "focus not obscured"                                       | Adopted                   | Most SaaS sites fail these. Checked across every screen                                                                                                    |
| No-email sign-in for frontline staff                                                | Adopted                   | Invites go as a link (emailed, or copied into the manager's own messaging app) or a code; staff never need a work email                                    |
| AI summaries and suggested actions                                                  | Partly                    | "Fill open shifts" gives deterministic suggestions with reasons. No generative summaries or sparkle buttons, which add cost and doubt to a compliance tool |
| Liquid Glass and translucency (iOS 26)                                              | Rejected                  | It hurts legibility in sunlight and on busy backgrounds, and glass is an AI-design tell                                                                    |
| Dark-first chrome                                                                   | Rejected                  | Wrong for a paper metaphor, and most use happens in daylight                                                                                               |
| Collapsible sidebar                                                                 | Rejected                  | Eight short words fit in 220px; collapsing adds a control without saving much                                                                              |
| Floating toolbars on mobile                                                         | Rejected                  | The tab bar already holds navigation; page actions stay in the header where they're expected                                                               |
| Feed-style "social" home for frontline apps                                         | Rejected                  | A feed buries the next shift; Minishift isn't a comms tool                                                                                                 |
| Customisable navigation                                                             | Rejected                  | A fixed menu per role is easier to teach a new casual on day one                                                                                           |
| Bento grids and big KPI cards                                                       | Rejected                  | Decorative; they don't lead to a decision                                                                                                                  |
| In-app chat between staff                                                           | Rejected for now          | Swaps carry a note each way. A group chat is a separate product with its own moderation load                                                               |
| Offline access for frontline apps                                                   | Recommended for the build | The design doesn't depend on it, but caching the published roster on the phone would help in basements and cool rooms                                      |

Sources:

- [Chameleon onboarding benchmark 2025](https://www.chameleon.io/benchmark-report)
- [Chameleon onboarding UX patterns](https://www.chameleon.io/blog/onboarding-ux-patterns)
- [Linear: a calmer interface](https://linear.app/now/behind-the-latest-design-refresh)
- [NN/g on Liquid Glass](https://www.nngroup.com/articles/liquid-glass/)
- [9to5Google on Material 3 Expressive navigation](https://9to5google.com/2025/05/14/material-3-expressive-navigation/)
- [WCAG 2.2 new criteria (Deque)](https://dequeuniversity.com/resources/wcag-2.2/)
- [SaaSFrame 2026 dashboard patterns](https://www.saasframe.io/blog/the-anatomy-of-high-performance-saas-dashboard-design-2026-trends-patterns)
- [Flip on frontline apps](https://www.getflip.com/blog/frontline-app/)
- [Connecteam's comparison of scheduling apps](https://connecteam.com/online-employee-scheduling-apps/)

## How this was checked

The prototype was tested with scripted Chromium runs.

- **Crawls:** every reachable screen (394 of them) was crawled at laptop and phone width, in Day and Night, in all five account states and with Monitor on. Each crawl checks for:
  - console errors
  - broken links and buttons with no action
  - design notes that point at nothing
  - sideways scrolling
  - text cut off inside its box
  - contrast below 4.5:1
- **Click-through:** every distinct action was pressed once per screen and role (about 245 in each run), in every account state. So was every button in the dialogs they open, and every form was submitted, at both widths.
- **Tour:** each role's checklist was completed end to end at both widths by doing the real task for each step.
- **Changes carry across screens:** 24 checks confirm that an action on one screen shows up on the others:
  - approving a swap
  - accepting an offer
  - signing a policy
  - watching a video
  - publishing the roster
  - sending an invite
  - changing the account state
- **Real inputs:** files were uploaded for real (a PDF policy, a video whose local preview plays, a certificate photo, an RSA card). Availability was painted by dragging, and every editor tool was pressed.

Not verified:

- the published artifact in the claude.ai viewer
- real iPhones and Android phones, including touch dragging
- Firefox and Safari
- screen readers
- 200% zoom

## What the build would need

These are the places the design asks for more than the current code or specs provide.

1. **Managers can publish policies** (decided). `HR_MODULE.md` makes `POST /hr/policies` and `/publish` admin-only, so the role check needs widening.
2. **Read receipts need events, not just acknowledgements.** `policy_acknowledgements` stores the signature only. The receipts need:
   - sent time
   - opened time
   - reading progress or read to the end
   - device
   - reminders
   - typed signature name

   A `policy_receipts` table keyed by policy, profile and version would hold them, plus a CSV export.

3. **Versions need a re-sign flag and a change note.** The diff between versions can be computed from stored bodies.
4. **PDF policies need the storage layer** that `HR_MODULE.md` leaves as TBD, plus a page count and a summary field.
5. **Training is a new module, hosted for free:**
   - tables for videos, chapters, assignments, progress, comments, quick-check answers and review status, including who has had two videos approved
   - videos stored on Cloudflare R2's free tier: 10 GB a month at no charge and no fees for streaming them out
   - videos converted on the Pi with ffmpeg, which is free, to 720p H.264 MP4 so they play on every phone
   - uploads capped at 5 minutes, about 30 to 60 MB each, so the free tier holds a lot of training before it costs anything. Past 10 GB, storage is US$0.015 per GB a month.

6. **Availability gains a "prefer not" state and fortnightly patterns.** Today's availabilities are windows of "available", so the scheduler would need a soft constraint for the new state.
7. **Fill open shifts needs reasons.** The OR-Tools service returns assignments. The suggestion text ("bid on this shift", "11 hours rest after Saturday dinner") needs a small explanation step in the Node layer, plus the list of shifts it couldn't fill with the binding constraint for each.
8. **Team-leader auto-approval** needs the team-scoped check that `USER_FLOWS.md` flags as future work in `rbac.middleware.ts`, plus an automatic approval when every check passes and a reversal window that closes when the shift starts.
9. **Swap alternatives** ("Ask Priya instead") need a query for people who are free, eligible and within the rules for a given shift. It's the same check the scheduler already runs.
10. **Notifications without SMS.** Everything goes as an in-app notification (free web push, including iPhones once the app is added to the home screen) and by email. A transactional email service's free tier covers a small business.
11. **Calendar subscription** needs a per-person iCal feed endpoint with a revocable token.
12. **Onboarding gating** (can't be rostered until required items are done) needs to be enforced by the scheduler and by manual assignment, not just shown.
13. **Pronouns** need an optional field on `profiles`.
14. **Tour progress** should be stored per user, so it follows them across devices.
15. **A cancelled account stays readable.** The `402` paywall should block writes only, so staff can still read published shifts and signed policies.
16. **The client theme.** The tokens in `design/assets/app.css` map onto `client/src/theme/colors.ts` and the MUI theme. Archivo can ship through `@fontsource-variable/archivo`. Container queries replace the media queries for the phone layout.

## Decisions

The open questions are settled:

| Question                                 | Decision       | What it changed                                                                                                       |
| ---------------------------------------- | -------------- | --------------------------------------------------------------------------------------------------------------------- |
| Training on Pro only?                    | Yes            | Training stays a Pro feature, locked with an explanation on Small and the trial                                       |
| Texts (SMS)?                             | No             | Notifications are in-app and by email. Invites go by email, or as a link the manager sends in their own messaging app |
| Managers publish policies?               | Yes            | Kept. The backend role check needs widening                                                                           |
| Video hosting?                           | Something free | Cloudflare R2's free tier, conversion on the Pi, and a firm 5-minute cap on uploads                                   |
| Team leaders auto-approve passing swaps? | Yes            | Floor swaps that pass every check approve themselves and can be reversed until the shift starts. It's on in Settings  |
| Skip review after two approved uploads?  | Yes            | On in Settings. Sara's uploads already go live straight away                                                          |
