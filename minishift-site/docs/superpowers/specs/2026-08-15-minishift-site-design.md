# Minishift Marketing Site Design

## Outcome

Ship a fast, accessible marketing and pricing site for Minishift that sends an Australian small-business operator to the existing registration route. The site must accurately describe the current product and commercial offer without invented proof, customers, legal assurances or roadmap promises.

## Approved basis

This design implements the unattended run specification in `RUN-PROMPT.md` and the X1 checklist. The owner explicitly directed the run to continue without questions, so those documents and the read-only Minishift product documents are the approval source for this design.

## Audience and message

The first-fit visitor is an Australian hospitality, retail, gym or clinic owner who manages 5–25 shift workers and still builds rosters in a spreadsheet or paper chart. The message order is:

1. Minishift's solver refuses to propose a roster that exceeds the documented 12-hour daily cap, 152-hour monthly cap or 10-hour rest requirement.
2. Auto-rostering replaces manual weekly roster construction.
3. Staff can manage availability, swaps and open shifts without a group-chat chain.
4. Pro adds the verified HR and reporting features.

The recommended hero headline is **"Stop risky rosters: 3 labour limits enforced automatically"**. It scored 70/100 in the bundled headline scorer and is supported by the product documentation. The subheading names the three limits and explains that the solver refuses an invalid proposal.

## Page structure

- A compact navigation bar with paths for the home, pricing and privacy pages, plus the primary trial action.
- A left-aligned hero with the compliance wedge, exact limits, a 14-day/no-card note and a product-interface illustration built from semantic HTML and CSS rather than fabricated screenshots.
- A problem section focused on spreadsheet failure modes without claiming unverified legal outcomes.
- A feature section covering compliant auto-rostering, availability and shift trading, role-scoped access, invite-code onboarding, and Pro HR/reporting. Premium and Monitor never appear.
- A dedicated `/pricing/` route and home-page pricing section containing only Trial, Small and Pro. Prices are AUD per company per month. The tax note says "GST not applicable" in line with `docs/PRICING.md`.
- An FAQ answering trial expiry, award handling boundaries, staff shift swaps, teams larger than 25, and data location. Answers must distinguish documented product behaviour from items that need owner confirmation.
- A dedicated `/privacy/` route covering marketing-site data, Cloudflare delivery and the boundary with the separate product app.
- A final call to action and footer containing the plain-language privacy and support notes.

## Visual direction

Use an Australian utility/editorial character rather than the previous generic blue card grid: warm paper, dark eucalyptus, signal orange and muted sage; Fraunces-style display typography with a system sans fallback; square-to-soft corners; fine rule lines; asymmetric layouts and visible numbered constraints. No purple/blue gradient, gradient text, glassmorphism or stock icon grid.

## Links and runtime behaviour

All trial actions use `VITE_APP_URL`, whose production value is the live checked URL `https://minishift-zeta.vercel.app`. The registration destination is `${VITE_APP_URL}/register`; it returned HTTP 200 on 2026-08-15. The planned `minishift.app` and `app.minishift.app` domains did not resolve and must not be used.

The marketing site has no form, account, database or local storage. It sends no product data. Cloudflare serves the static files and may retain ordinary request logs. No third-party analytics or cookie tracker is added without a verified configuration token.

## SEO and public assets

Every route includes an AU-specific title and description, canonical URL, Open Graph metadata and relevant structured data. The deployment also includes `robots.txt`, a three-route `sitemap.xml`, a 1200x630 `og.png`, a custom `404.html` and a mobile sticky trial action. Structured data contains only verified pricing and product features, with no aggregate rating or customer claims.

## Verification

- Unit tests protect the source-of-truth constraints: only Trial/Small/Pro, exact prices and caps, exact compliance limits, no Premium/Monitor copy, and a registration URL built from `VITE_APP_URL`.
- TypeScript runs in strict mode with `noUncheckedIndexedAccess`.
- ESLint, unit tests, production build and the anti-generic scan must pass.
- Playwright drives the deployed happy path: load the page without console errors, inspect the exact pricing, activate the primary CTA and reach the existing registration screen.
- The private repository's CI repeats the static checks and deployed smoke test.

## Scope boundaries

Do not change, build, test or migrate the proprietary Minishift product repository. Do not alter the product backend, billing, signup behaviour, legal position, pricing or roadmap. If the copied scaffold blocks progress for 20 minutes, replace only the new private repository's scaffold with a clean Vite implementation and keep this design.
