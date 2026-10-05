# Minishift marketing site: October 2026 redesign

Branch `design/impeccable-2026-10`. Screenshots in this folder: `before-*` is `main` as of 5 October 2026; `after-*` is this branch (desktop 1440 and mobile 390, full page, for home, early access at `/pricing/`, privacy and the 404 page).

## The world

The site is one Australian duplicate docket book: the numbered carbonless kind a cafe owner signs a supplier's delivery in. Each section is a full-bleed sheet in canary, white or rose, joined by a scalloped perforation, printed in ink and filled in with carbon blue, and the book closes on an ink-black back cover. Minishift's one act, the solver refusing a roster that breaks a documented limit, is the red slash a bookkeeper rules through a bad docket and leaves in the book.

## Why it fits

The buyer is an owner or manager of a venue or clinic with 5 to 25 shift staff, building the roster by hand in a spreadsheet or on a wall chart, and nervous about a breach. Their back office already runs on numbered paper forms, so a docket is a record they trust, and "the roster was refused, here is the reason" reads the way a voided docket does. The old look (forest green, cream, a high-contrast serif, a clay-red accent and an offset-shadow card) was the default look of AI-made marketing pages and said nothing about rostering; this one cannot be mistaken for any neighbouring product.

## What changed

- **Home.** The headline now runs across the full width at 6rem in League Gothic capitals over one docket. The docket is a working illustration of the documented rest rule: Tuesday close and Wednesday open as ink bars on a 32-hour scale, the 10-hour rest window as a dashed outline, the hours the shift steals in red, and a slider that moves Wednesday's start. It is refused with the red slash until the rest reaches 10 hours, then it reads "Proposed". Its stub carries the copy, the action and the availability note. The three limits are now drawn (12h as a wall against a shift, 152h as shifts stacked to a cap, 10h as a rest window) instead of three big numerals. The features list is a docket ledger. Early access is a docket of fields with a ticked "Included now" list. The FAQ keeps native disclosure. The back cover holds the closing action and the three notes.
- **Early access and privacy.** Same book, same sheets: a canary intro, a white reading sheet and a rose sheet, ruled ledgers, the same header and back cover.
- **404.** A docket with the red slash through its headline. It uses a copy of the League Gothic file in `public/fonts/` because a static page cannot reach the hashed bundle fonts.
- **System.** Colour tokens, three self-hosted fonts (`@fontsource-variable/league-gothic`, `@fontsource-variable/public-sans`, `@fontsource/courier-prime`), no shadows, blur, gradients or rounded corners. New favicon (two offset shift bars) and a new `og.png` rendered from the same artwork. `DESIGN.md` records the system; `PRODUCT.md` records the product facts it was built from.
- **Motion.** One authored moment: the slash is ruled across the check, and withdrawn when the shift is moved far enough. Everything else is state colour. `prefers-reduced-motion` shows the finished state at once.
- **New code.** `src/rosterCheck.ts` (the illustration's rule, with unit tests in `src/rosterCheck.test.ts`), `RosterCheck`, `LimitDiagram`, `Sheet`, `Logo` and `SiteNav` components.

## Deliberately kept

- All copy, claims, disclaimers and links. The illustration keeps "Illustration of the documented solver limits, not legal or award interpretation." and is also labelled "illustration" in its own header. The existing refused-state wording ("Refused", "This roster is not proposed. Adjust the next shift and run it again.") is unchanged; the only new strings are the passed state of the illustration ("Proposed", "This roster can be proposed.", "10h or more") and the slider's label.
- Routes, anchors (`#product`, `#features`, `#pricing`, `#faq`), the `/pricing/` path, sitemap, canonical and Open Graph metadata, structured data.
- The three-state primary action (register interest by email by default, a walkthrough when `VITE_CONTACT_URL` is set, free early access when `VITE_BACKEND_LIVE=true`), the mobile action bar, and the strict CSP in `public/_headers`. No third-party scripts or font CDNs; the home page makes no new network requests beyond its own files.
- Every existing test. No test was changed.

## Small copy and structure decisions to review

- The home navigation button read "Get in touch" while the inner pages read "Register interest" for the same default action. Both now use one label rule (Start free, Get in touch when a contact link is set, otherwise Register interest).
- The 404 page said "verified plans", which no longer exists on a site with no plans. It now reads "the product and current availability" (the meta description too).
- The numerals on the features and privacy lists, and on the FAQ, are no longer shown. The data in `src/content.ts` is untouched.
- The quote "Distribution is the bottleneck, not the product." attributed to the Minishift product roadmap is kept in the problem section exactly as before. It reads as internal strategy on a public page; that is the owner's call.
- The small eyebrow labels above headings ("Australian shift-work teams", "The compliance wedge", "From draft to published roster", "Free early access", "Before you try it", "Make the roster check itself", "Minishift early access", "Privacy at Minishift") were removed. "Australian shift-work teams" now sits in the stub's "Made for" field; the rest were decoration.
