# Minishift marketing site: October 2026 redesign (second world)

Branch `design/impeccable-2026-10`. Screenshots in this folder, desktop 1440 and mobile 390, full page, for home, early access at `/pricing/`, privacy and the 404 page:

- `before-*` is `main` as of 5 October 2026 (forest green, cream, serif).
- `superseded-*` is the first redesign on this branch (commit `8bbe579`), a duplicate docket book. It is kept so all three can be compared. It was replaced because NoticeKit already owns the carbon-duplicate receipt book, and it fits NoticeKit better.
- `after-*` is the current branch.

`og-source.html` is the source of `public/og.png` (rendered from it with Playwright; no image-generation tool was used).

## The world

The site is one working day seen as sky: every hour of the day is its own flat colour, the way a roster legend colours early, day, late and night shifts, and the page is that legend taken to full scale. A shift is a lit white bar laid over the sky, rest is the dark that has to stay clear after it, and the solver refusing a roster is the one place the sky is switched off, drawn as ink hatching with white lines. Sections are full-bleed fields in the order the day passes (dawn, morning, noon, afternoon, dusk) and the page ends at night.

## Why it fits

The buyer builds next week's roster by hand on a Sunday night, and the breach they fear is a clopen: closing late one night and opening early the next day, with too little dark in between. Shift work is already described by when in the day it falls, and rosters already colour shifts that way, so a sky of hours is the buyer's own legend rather than a metaphor borrowed from somewhere else. The 10-hour rest rule becomes a literal night: the check shows a close at 11:30pm and an open at 6:30am with 7 hours of dark between them, and the shift that steals the other 3 hours is hatched out until the visitor drags the sun disc far enough for the full night to stand. None of the sibling sites' worlds (duplicate books, scorebook, binders, statistical release, die-cut tags, press proof, timetable, survey plan) uses colour as the clock.

## What changed

- **Home.** Dawn field with a two-line H1 in Jost 800, the supporting copy and the one action beneath it, then the roster check as a full-bleed ribbon: 32 hours of sky from Tuesday noon, Tuesday close and Wednesday open as lit bars, the dashed 10-hour keep-clear window, the hatched stolen hours at the same x in both lanes, measures above and below, an hour axis, and a sun-disc thumb on a rail aligned to the axis (a stalk joins it to the start of Wednesday's bar). The three limits are drawn in counted hour cells: a 12-cell bar with the thirteenth hatched, 152 cells in 19 columns of 8 with one column hatched, and ten dark cells between two shifts. The features list is five lit bars, each only as wide as its title, so it reads as a roster of shifts. Then early access (amber), the FAQ (dusk) and the night footer.
- **Early access and privacy.** Same header, footer and fields, in the same day order (early access: dawn, morning, noon, night; privacy: dawn, noon, night), and a lit-bar callout for availability.
- **404.** A night page: the headline in dawn, a 24-hour ribbon with the last four cells hatched, and the label "404 - no shift here" as a caption under the ribbon. It carries its own copy of the latin Jost file in `public/fonts/` because a static page cannot reach the hashed bundle fonts.
- **System.** Colour tokens in oklch, one self-hosted family (`@fontsource-variable/jost`), no shadows, blur or gradients. Jost was chosen after finding that five sibling sites already use Archivo and others use League Gothic, Barlow and Atkinson Hyperlegible. New favicon (two offset bars) and a new `og.png`. `DESIGN.md` and `.impeccable/design.json` record the system; `PRODUCT.md` gained one line on the superseded world.
- **Responsive.** The ribbon keeps the same 32-hour scale on a phone; the times move out of the bars (below 1024px) into a text record under the rail, axis labels thin to every eight hours (below 768px), and the rail runs full width under the axis. The header becomes a logo row over a four-cell link strip.
- **Motion.** One authored moment: the sky is swept in left to right on load, and the hatching is ruled in from the left whenever a refusal appears. Everything else is a colour step. `prefers-reduced-motion` shows the finished state at once.
- **New and removed code.** New: `src/sky.ts` (the hour-to-colour map), `Field`, `DayStrip`, a rebuilt `RosterCheck` and `LimitDiagram`. Removed: `Sheet` and the League Gothic, Public Sans and Courier Prime packages.

## Deliberately kept

- All copy, claims, disclaimers and links. The check keeps "Illustration of the documented solver limits, not legal or award interpretation." and is also labelled "illustration" beside its title. The refused-state wording ("Refused", "This roster is not proposed. Adjust the next shift and run it again.") and the states added in the first redesign ("Proposed", "This roster can be proposed.", "10h or more") are unchanged.
- The working 10-hour rest-rule demo: `src/rosterCheck.ts` is untouched, and its tests pass unchanged (the only edit is one test title that said "docket", reworded; no assertion changed).
- Routes, anchors (`#product`, `#features`, `#pricing`, `#faq`), the `/pricing/` path, sitemap, canonical and Open Graph metadata, structured data, `theme-color` (now the dawn colour).
- The three-state primary action (register interest by email by default, a walkthrough when `VITE_CONTACT_URL` is set, free early access when `VITE_BACKEND_LIVE=true`), the mobile action bar, and the strict CSP in `public/_headers`. No third-party scripts or font CDNs.
- The Playwright smoke suite, lint, typecheck and `check:generic` pass without changes to their assertions.

## Small copy and structure decisions to review

- The text record under the rail ("Tue 3:00pm-11:30pm. Wed 6:30am-2:30pm. Rest 7h, 10h needed.") is new on desktop; it existed on mobile only before. It is derived from the check's numbers and moves with the slider. It is what carries the times when the bars are too narrow to hold them.
- The title row of the check reads "Candidate roster" with "Solver check - illustration" trailing it on the same line, not stacked above it, to keep a small label from announcing a heading.
- Carried over from the first redesign and still open for the owner: the home nav button reads "Start free", "Get in touch" or "Register interest" by one rule; the 404 says "the product and current availability" instead of "verified plans"; list numerals are no longer shown; the eyebrow labels above headings stay removed.
- The quote "Distribution is the bottleneck, not the product." attributed to the Minishift product roadmap is kept in the problem section exactly as before. It reads as internal strategy on a public page; that is the owner's call.
- Colour is never the only carrier of state: the refusal is the word, the hatching and the icon, and every hour colour sits beside numerals. Rose and violet appear only as the 6pm and 7pm cells of the sky, never as a warning colour.

## How this was made

There was no one to answer a direction round in this unattended run, so the direction the concept roll dealt (a time-of-day colour system, candidate 5 of 7 grounded options) was built, and `PRODUCT.md` stays marked unconfirmed. Subagents were not used: the finish review and the documentation pass were run in-thread, from the skill's inline instructions. Verification was one batched capture round and one confirm round.
