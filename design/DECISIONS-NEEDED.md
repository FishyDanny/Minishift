# Redesign: decisions needed

Written 4 October 2026, on branch `design/redesign-prototype` next to [`DESIGN.md`](./DESIGN.md). `main` was at `d428816`; the live site runs `main` as rebuilt on 1 October (`5b73cbf`), which has the same UI.

`DESIGN.md` and the prototype in this folder disagree with what is on `main` and live in three places. MS-R1 (updating `DESIGN.md`) and MS-R2 (building the redesign) need an answer to each one first.

| #   | Decision                                   | Recommendation                                                                                                                        |
| --- | ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------- |
| (a) | Visual identity                            | **B:** keep `main`'s identity (#127: eucalypt and clay, Bricolage Grotesque and Inter), and adopt the prototype's structure and marks |
| (b) | Billing: which state the design leads with | **Free early access as the default state.** Keep the five paid states for when `EARLY_ACCESS` is turned off                           |
| (c) | Which design artefact is the source        | **`design/` only.** Retire the tracked `mockups/` and the `design/mockups-from-app` branch; merge `design/` into `main` after MS-R1   |

## How the screenshots were made

- **Prototype:** served with `python -m http.server 5510` from the repo root and captured with Playwright at 1440×900 and 375×812, theme Day, design notes off, tour minimised. The dark bar at the top is the prototype's own switcher, not product.
- **`main`:** the live public pages at https://minishift.campsitestudios.net (no sign-in), captured the same way on 4 October. Signed-in `main` screens are not public, so the one in-app comparison uses `docs/screenshots/billing/01-billing-trial-plans.png` from the Stripe test-mode run on 1 October. It is the only in-app screenshot taken after #127. The rest of `docs/screenshots/` is from 29 September and still shows the old indigo look.

Files are in [`screenshots/decisions/`](./screenshots/decisions/). Two more prototype screens are there for reference, with no public `main` equivalent: the owner's Today (`proto-today-owner-1440.png`) and the manager's draft Roster in pencil with a rest breach to fix (`proto-roster-manager-1440.png`).

---

## (a) Visual identity

### What each side says

| Aspect            | `main` (live)                                                                                                                                    | `DESIGN.md` and the prototype                                                                                                                    |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Concept           | "A small Australian venue's back office": warm paper and stone ink (`client/src/theme/colors.ts:1-9`)                                            | A paper roster marked up with ink, pencil, highlighter, red pen and hatching, each mark with one meaning (`DESIGN.md:45-74`)                     |
| Ground            | Warm paper `#f7f5f0` (`colors.ts:13`)                                                                                                            | Cool blue-grey `#f3f4f1`, chosen "over the warm cream that a lot of generated design defaults to" (`DESIGN.md:78`, `:90`)                        |
| Working colour    | Eucalypt `#155e63` for buttons, links, the active page and today (`colors.ts:29`)                                                                | Ink `#1b2130` for primary buttons; the only bright colour is highlighter yellow `#ffec5c`, meaning "yours, or where you are" (`DESIGN.md:82-88`) |
| Accent            | Burnt clay `#a8481f` for the brand mark and "needs you now" (`colors.ts:34`)                                                                     | None. Red pen `#c62a1d` is reserved for breaches, errors and deletes (`DESIGN.md:84`)                                                            |
| Type              | Bricolage Grotesque headings, Inter body, mono for data (`colors.ts:92-94`, `theme.ts:42-43`, `theme.ts:251-253`, `client/public/index.html:73`) | Archivo for everything, using its width axis; Source Serif 4 for policy text only; "No monospace" (`DESIGN.md:108-121`)                          |
| Navigation chrome | Icon sidebar with uppercase section labels and keyboard-shortcut hints (`Sidebar.tsx:120`, `navConfig.ts:19`, `:37`)                             | Text-only rail on the ground colour; uppercase labels and shortcut hints are listed as tells to avoid (`DESIGN.md:125-128`, `:144`, `:148`)      |
| Themes            | Light only (`colors.ts:9`)                                                                                                                       | Day and a full Night theme (`DESIGN.md:104`)                                                                                                     |

There is also a third identity: the marketing site (`minishift-site/src/index.css:4-17`) uses forest green `#18352f`, a clay `#c94b24` and a serif display face (Iowan Old Style). The launch social kit committed with this branch uses `main`'s identity (`media/social/src/kit.html:16`, `:39-40`), as does the live landing page. The share image is still the old indigo look (`client/public/og-image.png`, last changed 29 September), so it needs redoing whichever option is chosen.

### Side by side

| `main` (live)                                                  | Prototype                                                          |
| -------------------------------------------------------------- | ------------------------------------------------------------------ |
| ![main home](./screenshots/decisions/main-home-1440.png)       | ![prototype home](./screenshots/decisions/proto-home-1440.png)     |
| ![main sign-up](./screenshots/decisions/main-register-375.png) | ![prototype sign-up](./screenshots/decisions/proto-signup-375.png) |

- **Home:** `main` leads with a Bricolage headline with an italic second line, a eucalypt "Create a free account" button, "Free early access · No card to enter", and a mono strapline. The prototype leads with a condensed Archivo headline, an ink "Start a free trial" button, "14 days free. No card needed.", and a live roster where a swap breaking the 10-hour rest rule is marked in red pen.
- **Sign-up:** `main` is a centred card on warm paper with the clay mark, MUI outlined fields and a eucalypt button, and says "Free while payments are switched off. No card." The prototype is a full-width form with the yellow-highlighted wordmark, password rules that tick as you type, and "Create business and start trial".

### Options

- **A. Adopt the prototype's identity wholesale.** Replace the tokens in `colors.ts` and the MUI theme, swap the fonts to Archivo (`DESIGN.md:591`), drop mono, add the Night theme. Then redo the social kit and, for consistency, the marketing site. It is the more distinctive look, and its colours carry meaning. It undoes #127, which shipped on 1 October and was measured at AA.
- **B. Keep `main`'s identity and adopt the prototype's structure (recommended).** Keep eucalypt, clay, warm paper, Bricolage and Inter. Take the things that make the prototype good, none of which depend on its palette:
  - the mark system: pencil (dashed) for unpublished, ink for published, hatching for open shifts, red pen only for breaches, errors and deletes, and a highlighter for "yours". The highlighter yellow sits fine on warm paper.
  - the information architecture: Today, Requests and Swaps, the scheduler inside the Roster, People, Training, the per-role menus and the phone tab bar (`DESIGN.md:150-191`)
  - the anti-tell rules that are about structure rather than palette: no KPI tiles, sentence case instead of uppercase labels, no shortcut hints on every nav item
  - the Night theme, built on `main`'s tokens

  Sub-decisions for B: keep mono for data or drop it (`DESIGN.md:120`), and keep or drop the clay accent once red pen owns "something is wrong".

- **C. Keep `main` as it is and drop the redesign's visual layer.** Only the page changes in MS-R2 would be built. This is the cheapest, but it loses the mark system, which is the prototype's main idea.

**Recommendation: B.** The live product, the landing page and the launch social kit already share one identity, and the launch is close. The prototype's value is in how it uses colour and structure, not in the specific blue-grey. Separately, decide whether the marketing site moves to the same identity. It is the odd one out today.

---

## (b) Billing: which state the design leads with

### What each side says

- **`DESIGN.md` assumes a paid product with a trial.**
  - The prototype's account switcher offers Pro, Small, free trial, payment failed and cancelled, and no early access state (`DESIGN.md:16`).
  - The home page shows the two plans (`:338`), and sign-up says "14 days free. No card needed." (`:340`).
  - The billing page is built around five paid states with prices ("You're on Pro. $69 a month") (`:421-441`).
  - Training is a Pro feature, and that is recorded as decided (`:39`, `:599`).
- **`main` is a free early access build, with working billing behind a switch.**
  - `EARLY_ACCESS` (server) and `REACT_APP_EARLY_ACCESS` (client build) both default to on (`shared/types/plans.ts:22-31`). While they are on, every payment-only limit is lifted and checkout is refused.
  - `/billing` renders the early access page instead of the plans (`client/src/router.tsx:176-182`; `client/src/pages/EarlyAccess.tsx:24`: "Every feature is included while Minishift is in early access, HR included").
  - Stripe checkout, the portal, the webhook, a declined card, cancelling and a failed renewal all work in test mode (`docs/screenshots/billing/`, `docs/DEPLOY.md` §5). Turning early access off brings back the trial and plan screens.
- **The live site and launch copy say free early access.** That covers the landing page, the register page, the LinkedIn and soft-launch drafts and the social kit.

### Side by side

| `main` with early access off (test mode, 1 Oct)                         | Prototype, free trial state                                                |
| ----------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| ![main billing](../docs/screenshots/billing/01-billing-trial-plans.png) | ![prototype billing](./screenshots/decisions/proto-billing-trial-1440.png) |

With early access on (live), `main`'s `/billing` shows neither of these. It shows the early access page.

The two paid designs are close in content: a trial banner, Small at $29 and Pro at $69, and the same feature split. They differ in form. The prototype leads with one sentence and puts the plans below it (`DESIGN.md:423`). `main` leads with a "Current plan" card, uses filled eucalypt buttons on both plans, and has an uppercase TRIAL pill.

### Options

- **A. Design for early access as the default (recommended).** Add an "Early access" account state to the prototype and make it the default. Change the home and sign-up copy to match the live site ("Free early access. No card."). Keep the five paid states for the day `EARLY_ACCESS` is turned off, and show Pro locks (Training, Policies) only in those states.
- **B. Design for the paid product as the default.** Keep `DESIGN.md` as it is, and build early access as a thin variant. This only makes sense if charging is weeks away. The ABN, Stripe live mode, legal review and email delivery are all still open (`docs/AUDIT.md`, "What's left").

**Recommendation: A.** It matches what is live and what the launch copy promises, and it costs little: one new state in `assets/pages/billing.js`, copy in `assets/pages/public.js`, and the switcher in `assets/core.js`. Decide separately whether Training stays Pro-only when billing comes back (`DESIGN.md:599`). During early access everything is included.

---

## (c) Which design artefact is the source

There are three, and only one reflects current thinking.

| Artefact                                            | Where                                                               | Last change               | State                                                                                                                                                            |
| --------------------------------------------------- | ------------------------------------------------------------------- | ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `mockups/` (25 files)                               | tracked on `main`                                                   | `05cec33`, 6 July 2026    | The original static mockups. Old indigo look, pre-#127, pre-early access                                                                                         |
| `mockups/` rebuilt "from the app, with every state" | branch `design/mockups-from-app` (`ac86c7d`, `88ecd96`), not merged | `88ecd96`, 7 August 2026  | Rebuilt from the app as it was in August; Premium and the Monitor nav removed (#90). Still indigo (`mockups/styles.css:32` on that branch: `--primary: #4f46e5`) |
| `design/` (this folder)                             | branch `design/redesign-prototype`, not merged                      | `fc7375f`, 4 October 2026 | The redesign: 394 reachable screens, every role, Day and Night, the tour, and `DESIGN.md`                                                                        |

Both mockup sets predate #127 and the early access change, so neither matches `main` or the plan for it.

**Recommendation:**

1. Make `design/` the only design source.
2. Retire the other two. Delete `mockups/` from `main` in one commit; it stays in history. The `design/mockups-from-app` branch is already pushed. Tag it `archive/mockups-from-app`, push the tag, then delete the branch.
3. Merge `design/` into `main` once MS-R1 has updated `DESIGN.md` to (a) and (b), so MS-R2 builds from `main`. The social kit in `media/social/` is on the same branch and can go with it.
4. Re-record `docs/screenshots/` after MS-R2. Most of them still show the indigo look (`docs/AUDIT.md`, "What's left", item 4).

---

## Facts in `DESIGN.md` that are out of date (fix in MS-R1, no decision needed)

- **Document storage is built.** `DESIGN.md:574` says the storage layer is still TBD. `main` has local and S3-compatible adapters (#86, `server/src/services/storage.service.ts`).
- **Email is not delivered yet** (#73: log-only transport). The notification plans in `DESIGN.md:585` depend on it.
- **There is no notification centre on `main`.** `server/src/services/notification.service.ts` is an empty file on `main` (see `docs/BETTER-ROSTER-DIFF.md` there). The bell and notifications in `DESIGN.md:357` are new work, not a restyle.
- **Training as Pro-only** (`DESIGN.md:39`, `:599`) conflicts with early access's "every feature included" until billing is on. This is covered by (b).

## Decisions

The owner fills this in. MS-R1 starts from it.

| Question                                           | Decision | Notes |
| -------------------------------------------------- | -------- | ----- |
| (a) Identity: A, B or C?                           |          |       |
| (a) If B: keep mono for data?                      |          |       |
| (a) Marketing site moves to the product identity?  |          |       |
| (b) Default state: early access or paid?           |          |       |
| (b) Training Pro-only once billing is on?          |          |       |
| (c) `design/` as the only source; retire the rest? |          |       |
