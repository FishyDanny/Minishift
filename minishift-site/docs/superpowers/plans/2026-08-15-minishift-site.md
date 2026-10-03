# Minishift Marketing Site Implementation Plan

> **Status, 4 October 2026: executed.** This plan was carried out in the standalone `FishyDanny/minishift-site` repo in August 2026 and is kept here, with the site, for the record. Steps are ticked where there is evidence:
>
> - Task 1: `dcc8359` copied the scaffold. Step 4 (baseline build) left no record of its own.
> - Task 2: `53f9146` added the content tests and typed content together, so the separate RED run (Step 2) is not recorded.
> - Task 3: `efc076a` (sections, SEO assets, anti-generic scanner, README and launch kit) and `e79320c` (pricing and privacy routes).
> - Task 4: the site is live at https://s72-minishift-site.pages.dev; `91cea6a` added the smoke test and CI; `93a9777` and `1118b4d` the screenshots. On 4 October the repo was private, and `robots.txt`, `sitemap.xml` and `og.png` returned 200.
> - Task 5: ship72 `a76b73d` and `ca23db0` recorded the shipped site.
>
> Since then the site was merged into the Minishift repo's `minishift-site/` (`add5c99`, 17 August 2026), switched to free early access (1 October 2026), and took in the standalone repo's last change, registering interest by email (`6fbd45e`, 23 September 2026). Paths below are relative to the old standalone repo.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

The ship72 runbook forbids delegating the core build, so this slot must use inline execution.

**Goal:** Deploy an accurate, accessible Minishift marketing and pricing site that takes visitors to the verified existing registration route.

**Architecture:** Copy the existing Vite/React/Tailwind scaffold out of the read-only Minishift repository into this private repository, then keep the single-page six-section structure. Centralise verified commercial content and link construction in typed modules so unit tests can protect it, while browser tests cover the public CTA journey.

**Tech Stack:** React 18, TypeScript 5.6 strict mode, Vite 6, Tailwind CSS 4, Vitest, ESLint, Playwright, Cloudflare Pages.

## Global Constraints

- Never write, build, test, commit or migrate inside `C:\Users\danny\Documents\Projects\Minishift`.
- Never use explicit `any`; enable `noUncheckedIndexedAccess`.
- Use Australian spelling in identifiers and user-facing copy.
- Use only Trial free for 14 days without a card, Small A$29/month up to 25 staff, and Pro A$69/month up to 100 staff with HR and reporting.
- Do not mention Premium, Monitor, invented customers, testimonials, user counts or unverified legal assurances.
- Production signup base URL is `https://minishift-zeta.vercel.app`; append `/register` for the CTA.
- The site is proprietary and this repository remains private.
- Push after every meaningful step.

---

### Task 1: Copy and harden the existing scaffold

**Files:**

- Copy: read-only `Minishift/minishift-site/{src,public,index.html,package.json,package-lock.json,tsconfig.json,vite.config.ts,.env.example}`
- Create: `.gitignore`
- Create: `LICENSE`
- Modify: `package.json`
- Modify: `tsconfig.json`

**Interfaces:**

- Consumes: existing six-section React scaffold.
- Produces: private, installable project with `test`, `lint`, `typecheck`, `build` and `check:generic` scripts.

- [x] **Step 1: Copy only the named scaffold files into this repository**

  Exclude `.git`, `.env`, `node_modules` and `dist`. Confirm `git status` shows no secret-bearing file.

- [x] **Step 2: Add strict and verification configuration**

  Add `"noUncheckedIndexedAccess": true` to `compilerOptions`. Add Vitest, ESLint and Playwright development dependencies and these scripts:

  ```json
  {
    "scripts": {
      "test": "vitest run",
      "typecheck": "tsc --noEmit",
      "lint": "eslint .",
      "build": "tsc -b && vite build",
      "check:generic": "node scripts/check-generic.mjs"
    }
  }
  ```

- [x] **Step 3: Install with the copied lockfile as the starting point**

  Run: `npm install`

  Expected: dependencies install and `package-lock.json` records the added verification tools.

- [ ] **Step 4: Run the baseline build once in the private copy**

  Run: `npm run build`

  Expected: the copied source builds outside the protected Minishift repository. Any source defect is now safe to fix here.

- [x] **Step 5: Commit and push**

  ```powershell
  git add -- . ':!.env'
  git commit -m "chore(minishift-site): copy read-only marketing scaffold"
  git push
  ```

### Task 2: Protect verified content with failing tests

**Files:**

- Create: `src/content.ts`
- Create: `src/config.ts`
- Create: `src/content.test.ts`
- Modify: `src/sections/Pricing.tsx`
- Modify: `src/sections/Features.tsx`
- Modify: `src/sections/FAQ.tsx`
- Modify: `src/sections/Hero.tsx`

**Interfaces:**

- Produces: `PRICING_TIERS: readonly PricingTier[]`, `COMPLIANCE_LIMITS: readonly ComplianceLimit[]`, `FEATURES: readonly ProductFeature[]`, `FAQS: readonly FaqItem[]`, and `registrationUrl(baseUrl?: string): string`.
- Consumes: components render these typed exports without re-declaring product claims.

- [x] **Step 1: Write the content tests before the typed modules exist**

  ```typescript
  import { describe, expect, it } from 'vitest';
  import { COMPLIANCE_LIMITS, PRICING_TIERS } from './content';
  import { registrationUrl } from './config';

  describe('verified commercial content', () => {
    it('offers only the documented tiers and prices', () => {
      expect(
        PRICING_TIERS.map(({ name, monthlyPrice }) => [name, monthlyPrice]),
      ).toEqual([
        ['Trial', null],
        ['Small', 29],
        ['Pro', 69],
      ]);
    });

    it('contains the three documented solver limits', () => {
      expect(COMPLIANCE_LIMITS.map(({ value }) => value)).toEqual([
        '12h',
        '152h',
        '10h',
      ]);
    });

    it('links to the registration route', () => {
      expect(registrationUrl('https://example.test/')).toBe(
        'https://example.test/register',
      );
    });
  });
  ```

- [ ] **Step 2: Verify RED**

  Run: `npm test -- src/content.test.ts`

  Expected: FAIL because `content.ts` and `config.ts` do not exist.

- [x] **Step 3: Implement typed content and URL construction**

  Define explicit interfaces for every exported content shape. Strip a trailing slash before appending `/register`, and default to `import.meta.env.VITE_APP_URL` with the verified Vercel app URL as a safe public fallback.

- [x] **Step 4: Verify GREEN and render from the tested data**

  Run: `npm test -- src/content.test.ts`

  Expected: PASS. Then replace inline arrays in Hero, Features, Pricing and FAQ with the typed exports.

- [x] **Step 5: Commit and push**

  ```powershell
  git add -- src
  git commit -m "feat(minishift-site): enforce verified product content"
  git push
  ```

### Task 3: Finish the page, SEO and launch assets

**Files:**

- Modify: `src/App.tsx`
- Modify: `src/index.css`
- Modify: `src/components/Button.tsx`
- Modify: `src/sections/*.tsx`
- Modify: `index.html`
- Create: `public/404.html`
- Create: `public/robots.txt`
- Create: `public/sitemap.xml`
- Create: `public/og.png`
- Create: `scripts/check-generic.mjs`
- Create: `README.md`
- Create: `launch/README.md`
- Create: `launch/bookkeepers.md`
- Create: `launch/local-seo.md`
- Create: `launch/community.md`

**Interfaces:**

- Consumes: typed content and `registrationUrl()` from Task 2.
- Produces: responsive public site and truthful private-repository documentation.

- [x] **Step 1: Implement the approved visual system and six sections**

  Use the warm-paper/eucalyptus/signal-orange tokens, left-aligned hero, visible limit strip, three pricing columns, mobile sticky CTA and semantic headings. Remove all Premium and Monitor content.

- [x] **Step 2: Add legal, support and completion states**

  State that the marketing site has no form or account and stores no visitor data; Cloudflare serves requests and may retain ordinary logs. State the solo support expectation without promising an SLA. The CTA's destination is visibly identified as Minishift registration.

- [x] **Step 3: Add SEO and discovery assets**

  Add canonical, Open Graph, Twitter and JSON-LD metadata without ratings or fabricated proof. Create reachable `robots.txt`, `sitemap.xml`, custom `404.html` and a 1200x630 `og.png`.

- [x] **Step 4: Add the anti-generic scanner and prove it detects a planted violation**

  The scanner must reject banned phrases, purple/blue gradient patterns, `backdrop-filter: blur`, gradient text, generator metadata, source maps, served agent files, console logging and heading emoji. Run it once against a temporary planted banned phrase and observe failure, remove the phrase, then observe success.

- [x] **Step 5: Write README and launch kit**

  Document the live URL after deployment, screenshot path, exact three-command setup, proprietary licence, source documentation, privacy statement and the lack of a currently hosted product backend. Draft only for bookkeepers/accountants, local SEO and relevant Australian small-business communities; explicitly exclude Product Hunt and do not post anything.

- [x] **Step 6: Run static verification and commit**

  Run: `npm test && npm run typecheck && npm run lint && npm run build && npm run check:generic`

  Expected: all commands exit 0 with no TypeScript, ESLint or anti-generic errors.

  Commit: `feat(minishift-site): finish truthful marketing and pricing site`

### Task 4: Deploy and prove the public happy path

**Files:**

- Create: `tests/smoke.spec.ts`
- Create: `playwright.config.ts`
- Create: `.github/workflows/ci.yml`
- Create: `docs/screenshot.png`
- Modify: `README.md`

**Interfaces:**

- Consumes: production `dist` and verified registration destination.
- Produces: Cloudflare Pages URL, deployed Playwright proof and CI result.

- [x] **Step 1: Create the Cloudflare Pages project if absent and deploy once**

  Run: `npx wrangler pages project create s72-minishift-site --production-branch master` only if the project does not exist.

  Run: `npx wrangler pages deploy dist --project-name s72-minishift-site --branch master --commit-dirty=true`

- [x] **Step 2: Write the deployed smoke test**

  ```typescript
  import { expect, test } from '@playwright/test';

  test('visitor sees verified pricing and reaches registration', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      '3 labour limits',
    );
    await expect(page.getByText('A$29')).toBeVisible();
    await expect(page.getByText('A$69')).toBeVisible();
    await page
      .getByRole('link', { name: /start.*trial/i })
      .first()
      .click();
    await expect(page).toHaveURL(/minishift-zeta\.vercel\.app\/register/);
    expect(errors).toEqual([]);
  });
  ```

- [x] **Step 3: Run smoke and capture screenshot**

  Run: `PLAYWRIGHT_BASE_URL=<pages-url> npx playwright test`

  Expected: one passing desktop test and no console errors. Capture the hero/pricing view to `docs/screenshot.png`.

- [x] **Step 4: Wire and run CI**

  CI runs install, tests, typecheck, lint, build, generic scan and deployed smoke. Push, then wait for the workflow to finish green.

- [x] **Step 5: Audit repository visibility and live assets**

  Confirm the GitHub repository reports `PRIVATE`; the Pages URL, `robots.txt`, `sitemap.xml`, `og.png` and `404.html` return successful responses; and the registration CTA reaches the existing route.

### Task 5: Close the ship72 slot truthfully

**Files:**

- Modify in ship72 only: `README.md`
- Modify in ship72 only: `RUN-STATE.md`

**Interfaces:**

- Consumes: deployed URL, private repository commit and passing CI run.
- Produces: terminal X1 slot record without copying proprietary source into the public monorepo.

- [x] **Step 1: Add only the public marketing URL and one-line description to the ship72 index**

  Do not copy source, screenshots, licence text or private repository links into the public monorepo.

- [x] **Step 2: Update the X1 slot record**

  Mark `shipped` only if every DoD item is evidenced. Record the public URL, private repository commit, tests, CI run and any known limitation. Otherwise mark `abandoned` with the exact unmet criterion.

- [x] **Step 3: Commit and push both repositories**

  Use conventional commits, verify both worktrees are clean and push before the absolute slot deadline.
