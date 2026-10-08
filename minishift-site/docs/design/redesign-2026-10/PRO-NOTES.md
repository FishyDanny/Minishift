# Minishift marketing site: professional version (7 October 2026)

Branch `design/professional-2026-10-07`, from `origin/main`. Screenshots in this folder, desktop 1440 and mobile 390, full page, for home, early access at `/pricing/`, privacy and the 404 page. They are the same pages and widths as the world redesign's `after-*` files, so `pro-home-desktop.png` pairs with `after-home-desktop.png` and so on.

## The direction

The site is a calm, ruled report: a cool near-white page, one petrol-blue accent and one grotesk (Schibsted Grotesk, self-hosted), with every section set under a hairline on a strict grid. It leads with the plainest statement of what the product does, shows the real working roster check refusing a roster, explains the week and the five things the product does, then says where it stops in the scope note and the two open "what it does not do" answers. Colour is rationed: the accent carries every action and the three limit figures, and green and red appear only inside the roster check, always beside a word and an icon.

## Why it fits this audience

Owners and managers of small venues (cafes, restaurants, retail) are being asked to trust software with the one thing they fear getting wrong. A quiet, ordered page that names the three limits, lets them move a shift and watch the 10-hour rule decide, and states plainly that this is not award interpretation reads as credible workforce software, not as a pitch. Nothing is decorative, so the disclaimers are the loudest thing on the page.

## What was kept

- All copy, claims, disclaimers and links, apart from the one change below. The check keeps "Illustration of the documented solver limits, not legal or award interpretation." and the scope note keeps "not an award interpretation service".
- Routes, anchors (`#product`, `#features`, `#pricing`, `#faq`), the `/pricing/` path, sitemap, canonical and Open Graph metadata, structured data, page titles, the three-state primary action (register interest by email, a walkthrough, or free early access), the fixed mobile action bar, and the strict CSP in `public/_headers`. No third-party scripts or font CDNs; the font ships from the bundle, and from `public/fonts/` for the static 404.
- The three existing smoke tests, lint, typecheck, unit tests, `build` and `check:generic`, unchanged and green.

## The one copy change

The quote "Distribution is the bottleneck, not the product." (attributed to the Minishift product roadmap) is left out. It is an internal strategy note shown on the live page, not customer-facing copy, so the professional version does not carry it. The world version still keeps it. A new smoke test asserts it is absent.

## Things to know

- **The slider demo is not on `main`.** The brief says the live site has a working 10-hour rest-rule demo with a slider. `main` only has a static "Refused" card; the working check was written on the world branch (commit `9ba38dc`). Its rule module `src/rosterCheck.ts` and its unit tests were brought over unchanged, and the interface (`RosterCheck`) was rebuilt in this version's style, so all three versions can be compared. A new smoke test covers the rule in the browser: refused at 6:30am, still refused at 8:00am, proposed at 9:30am.
- **Labels kept, with a known defect.** The small lines that used to sit above headings ("The compliance wedge", "Before you try it" and so on) are existing copy, so they stay, as margin labels on large screens. On small screens a label sits over its heading and reads as an eyebrow, which the craft floor refuses. It is recorded in `DESIGN.md` as a defect this build carries, not a pattern to repeat.
- **Header and nav.** The same header is used on every page, with the four links and the action. On a phone the header action is hidden (the fixed bottom bar carries it) and the links sit in a row under the lockup. The home header action reads "Register interest", "Get in touch" or "Start free" by the same rule as the other pages. "Australian shift-work teams" moved into the logo lockup.
- **Questions.** The two answers about what Minishift does not do (awards, payroll and time clocks) start open; the rest are closed.
- **Lists.** Feature numerals (01 to 05) are not shown; the privacy clauses keep theirs, because they are referred to by number.
- **404.** The copy is unchanged, including "verified plans", under the one-copy-change rule. It carries its own copy of the font in `public/fonts/` because a static page cannot reach the hashed bundle files.
- **Share image.** `public/og.png` was rendered again from `pro-og-source.html` in this folder, in the same palette, using only existing copy.
- **Tests.** Two smoke tests were added (the roster check, and the roadmap quote's absence). No existing test was changed.
- **Product context.** `PRODUCT.md` was written from the repo's own material and the brief, not confirmed in an interview (no question tool was available). The finish review and the documentation pass ran in-thread, because the brief forbids subagents.
- **Playwright.** `@playwright/test` is not in `package.json`. The suite was run against the Campsite Platform copy (1.62.1, chromium build 1234) through an ignored junction in `node_modules`; no browser was downloaded.
