# Minishift marketing site

The public marketing site for Minishift, an auto-rostering product for Australian small businesses with shift workers. It explains the solver's documented 12-hour daily cap, 152-hour monthly cap and 10-hour rest requirement, then links visitors to the existing Minishift registration screen.

Live site: <https://s72-minishift-site.pages.dev>

![Minishift marketing site showing the compliance-led hero](docs/screenshot.png)

## Routes

- `/` — compliance-led overview, product flow, free early access and FAQ
- `/pricing/` — the free early access page (the path is kept so existing links work), with unique metadata

Minishift is a free early access build: no billing is set up, so the site shows no prices, plan tiers or trial (changed 1 October 2026).

- `/privacy/` — plain-language marketing-site data handling and product boundary
- unknown paths — custom 404 with a route back to the overview

## Who it is for

Owner-operators and managers in Australian hospitality, retail, gyms and clinics who manage roughly 5–100 shift workers. The tightest first fit is a 5–25 person business still building rosters in a spreadsheet or paper chart.

## Why this site exists

The owner's private product roadmap states: **"Distribution is the bottleneck, not the product."** It names a separate marketing and pricing site as unfinished work. The source is the proprietary [Minishift README](https://github.com/FishyDanny/Minishift/blob/main/README.md), which is accessible only to authorised repository users.

The site uses only claims verified in the product's private `docs/PRICING.md`, `docs/GTM.md`, `docs/PRODUCT_OVERVIEW.md` and root `README.md`. It deliberately contains no testimonials, customer logos, user counts, Premium tier or Monitor offer.

## Current availability

The product registration route at <https://minishift-zeta.vercel.app/register> returns a public page. The product backend is not yet hosted, so self-serve accounts are not production-ready. The site states that limitation rather than implying the full hosted service is available.

## Local setup

```powershell
npm ci
Copy-Item .env.example .env.local
npm run dev
```

`VITE_APP_URL` is optional. When empty, sign-up buttons use the verified public Minishift app URL.

## Checks

```powershell
npm test
npm run typecheck
npm run lint
npm run build
npm run check:generic
```

The smoke test is run against the deployed URL and follows the primary sign-up link to the existing registration screen.

## Deployment follow-up

Cloudflare Web Analytics is not yet enabled. The unattended deployment token can manage Pages but does not have the required Account Settings Write permission, and no signed-in dashboard session was available. The owner can enable it under **Workers & Pages → s72-minishift-site → Metrics → Web Analytics**, then trigger one new deployment so Cloudflare injects its privacy-first beacon.

## Privacy

This static marketing site has no form, account, cookies or local storage and does not collect roster data. Cloudflare serves the files and may retain ordinary request logs. No third-party analytics or advertising tracker is included.

## Licence

Proprietary and confidential. Copyright 2026 Minishift. All rights reserved. See [LICENSE](LICENSE).
