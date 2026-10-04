# Minishift marketing site

The public marketing site for Minishift, an auto-rostering product for Australian small businesses with shift workers. It explains the solver's documented 12-hour daily cap, 152-hour monthly cap and 10-hour rest requirement, then sends visitors to sign up, to a walkthrough, or to register interest by email, depending on how the build is configured (see Current availability).

Live site: <https://s72-minishift-site.pages.dev>. On 4 October 2026 it still served the last build of the old standalone `FishyDanny/minishift-site` repo ("register interest", with prices labelled as planned). That repo has been merged into this folder, and the next deploy from here replaces it.

![Minishift marketing site showing the compliance-led hero](docs/screenshot.png)

## Routes

- `/` — compliance-led overview, product flow, free early access and FAQ
- `/pricing/` — the free early access page (the path is kept so existing links work), with unique metadata

Minishift is a free early access build: no billing is set up, so the site shows no prices, plan tiers or trial (changed 1 October 2026).

- `/privacy/` — plain-language marketing-site data handling and product boundary
- `/compare/` — **draft, not linked from the navigation**: Minishift next to rostering software sold in Australia, built only from claims sourced to each vendor's own pages and dated (prices checked on 4 October 2026). The research is in [`docs/COMPETITOR-COMPARISON.md`](../docs/COMPETITOR-COMPARISON.md). Do not deploy it until Minishift's IP status is resolved, the comparative claims have had a legal read (Australian Consumer Law s 18), and every vendor page has been re-checked and `PRICES_CHECKED_ON` in `src/compare.ts` updated.
- unknown paths — custom 404 with a route back to the overview

## Who it is for

Owner-operators and managers in Australian hospitality, retail, gyms and clinics who manage roughly 5–100 shift workers. The tightest first fit is a 5–25 person business still building rosters in a spreadsheet or paper chart.

## Why this site exists

The owner's private product roadmap states: **"Distribution is the bottleneck, not the product."** It names a separate marketing and pricing site as unfinished work. The source is the proprietary [Minishift README](https://github.com/FishyDanny/Minishift/blob/main/README.md), which is accessible only to authorised repository users.

The site uses only claims verified in the product's private `docs/PRICING.md`, `docs/GTM.md`, `docs/PRODUCT_OVERVIEW.md` and root `README.md`. It deliberately contains no testimonials, customer logos, user counts, Premium tier or Monitor offer.

## Current availability

The product app is live at <https://minishift.campsitestudios.net> (since 1 October 2026) as a free early access build. The old Vercel deployment at `minishift-zeta.vercel.app` is no longer the app and is not linked from here.

What the site's buttons do is a build-time choice, so the site never offers a sign-up that cannot complete:

- `VITE_BACKEND_LIVE=true`: "Get free early access" goes to `<VITE_APP_URL>/register` (default <https://minishift.campsitestudios.net/register>). Set it once a sign-up has been seen to complete end to end.
- otherwise, with `VITE_CONTACT_URL` set: "Book a 20-minute walkthrough".
- otherwise: "Register interest", an email to the feedback address with the subject "Minishift early access". This is the default.

The availability sentences on the home, early access and privacy pages follow the same setting.

## Local setup

```powershell
npm ci
Copy-Item .env.example .env.local
npm run dev
```

Every variable in `.env.example` is optional. `VITE_APP_URL` defaults to <https://minishift.campsitestudios.net>. `VITE_SITE_URL` sets the origin used in canonical tags, Open Graph URLs, `robots.txt` and `sitemap.xml` (all generated at build time by `vite.config.ts`); it defaults to <https://s72-minishift-site.pages.dev>.

## Checks

```powershell
npm test
npm run typecheck
npm run lint
npm run build
npm run check:generic
```

The Playwright smoke test (`tests/smoke.spec.ts`) builds the site and serves it locally by default; set `PLAYWRIGHT_BASE_URL` to run it against a deployment. It checks the routes, the 404 page, `robots.txt` and `sitemap.xml`, that no page shows a Premium or Monitor claim or an award-compliance claim, that no page except `/compare/` shows a price or trial, and that the main button matches the build's availability setting. `/compare/` has to quote other vendors' prices and trials, so it has its own test instead: Minishift's column carries no price, plan or trial wording, the check date and trademark note are visible, and every claim about another product links to a source. `src/compare.test.ts` checks that each of those sources is on the vendor's own domain, or that the cell reads exactly "Not stated".

CI: `.github/workflows/site.yml` at the repo root runs all of the above plus the smoke test on every push to `main` and every pull request that touches `minishift-site/`. A manual run can smoke-test a deployed URL instead. It never deploys.

The original design spec and implementation plan are in [`docs/superpowers/`](docs/superpowers/).

## Deployment follow-up

Cloudflare Web Analytics is not yet enabled. The unattended deployment token can manage Pages but does not have the required Account Settings Write permission, and no signed-in dashboard session was available. The owner can enable it under **Workers & Pages → s72-minishift-site → Metrics → Web Analytics**, then trigger one new deployment so Cloudflare injects its privacy-first beacon.

## Privacy

This static marketing site has no form, account, cookies or local storage and does not collect roster data. Cloudflare serves the files and may retain ordinary request logs. No third-party analytics or advertising tracker is included. `public/_headers` sends a strict Content-Security-Policy (which already allows Cloudflare's analytics beacon, should it be enabled), HSTS and `Cross-Origin-Opener-Policy`.

## Licence

Proprietary and confidential. Copyright 2026 Minishift. All rights reserved. See the repository [LICENSE](../LICENSE).
