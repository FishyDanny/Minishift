import { expect, test } from '@playwright/test';

/**
 * Smoke test for the marketing site.
 *
 * By default `playwright.config.ts` builds the site and serves it locally, so
 * this asserts against the build in this repo. Point PLAYWRIGHT_BASE_URL at a
 * deployment to run the same checks against it.
 *
 * These tests were inherited from the ship72 run, where they asserted against
 * that run's Cloudflare deployment and assumed the trial call to action was
 * always present. Both assumptions are now configuration, so the suite reads
 * the state it is testing rather than hard-coding one deployment's answers.
 */

const backendLive = process.env.VITE_BACKEND_LIVE === 'true';
const siteUrl = (
  process.env.VITE_SITE_URL ?? 'https://s72-minishift-site.pages.dev'
).replace(/\/$/, '');

test('visitor sees the free early access offer and a call to action that works', async ({
  page,
  request,
}) => {
  const consoleErrors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') {
      consoleErrors.push(message.text());
    }
  });

  const response = await page.goto('/');
  expect(
    response?.ok(),
    'The home page should return a successful response',
  ).toBe(true);
  await expect(page).toHaveTitle(
    'Minishift | Compliance-enforced rostering for Australian shift teams',
  );
  await expect(page.getByRole('heading', { level: 1 })).toContainText(
    '3 labour limits enforced automatically',
  );
  await expect(
    page.getByText('Minishift builds the week and refuses proposals'),
  ).toBeVisible();

  const earlyAccess = page.locator('#pricing');
  await expect(
    earlyAccess.getByRole('heading', {
      name: 'Minishift is a free early access build.',
    }),
  ).toBeVisible();
  await expect(
    earlyAccess.getByText(/nothing to pay and no card to enter/).first(),
  ).toBeVisible();

  await expect(
    page.getByRole('heading', {
      name: /Questions an Australian operator should ask/i,
    }),
  ).toBeVisible();
  await expect(
    page.getByText(
      /This marketing site has no forms, accounts, cookies or local storage/i,
    ),
  ).toBeVisible();

  expect(
    consoleErrors,
    `Console errors observed on the home page:\n${consoleErrors.join('\n')}`,
  ).toEqual([]);

  // Returning a real 404 status for an unknown route is the host's job, and
  // `vite preview` answers 200. Assert the status only against a deployment;
  // locally, just confirm the custom 404 page shipped.
  if (process.env.PLAYWRIGHT_BASE_URL) {
    const missingResponse = await page.goto('/smoke-test-missing-page');
    expect(
      missingResponse?.status(),
      'An unknown route should return HTTP 404',
    ).toBe(404);
    await expect(page).toHaveTitle('Page not found | Minishift');
  } else {
    const notFoundPage = await request.get('/404.html');
    expect(
      notFoundPage.ok(),
      'A custom 404 page should ship with the build',
    ).toBe(true);
    expect(await notFoundPage.text()).toContain('This page is off the roster.');
  }

  // The early access page keeps the /pricing/ path so old links still work.
  const earlyAccessResponse = await page.goto('/pricing/');
  expect(
    earlyAccessResponse?.ok(),
    'The early access route should return a successful response',
  ).toBe(true);
  await expect(page).toHaveTitle(
    'Early access | Minishift rostering for Australian shift teams',
  );
  await expect(page.getByRole('heading', { level: 1 })).toContainText(
    'Free early access',
  );

  const privacyResponse = await page.goto('/privacy/');
  expect(
    privacyResponse?.ok(),
    'The privacy route should return a successful response',
  ).toBe(true);
  await expect(page).toHaveTitle('Privacy | Minishift marketing site');
  await expect(page.getByRole('heading', { level: 1 })).toContainText(
    'almost nothing',
  );

  for (const asset of ['robots.txt', 'sitemap.xml', 'og.png']) {
    const assetResponse = await request.get(`/${asset}`);
    expect(assetResponse.ok(), `${asset} should be reachable`).toBe(true);
  }

  // The origin in these files is a build-time value. Pointing a canonical or a
  // sitemap at another host asks search engines to index that host instead.
  const robots = await (await request.get('/robots.txt')).text();
  expect(robots).toContain(`Sitemap: ${siteUrl}/sitemap.xml`);
  const sitemap = await (await request.get('/sitemap.xml')).text();
  for (const path of ['/', '/pricing/', '/privacy/', '/compare/']) {
    expect(sitemap).toContain(`<loc>${siteUrl}${path}</loc>`);
  }
});

test('no page reasserts a claim the strategy docs forbid', async ({ page }) => {
  // Checked on every public route, not just the home page. The dedicated
  // early access route renders its own prose around the shared content,
  // so copy added there would be invisible to a home-page-only assertion.
  for (const route of ['/', '/pricing/', '/privacy/', '/compare/']) {
    await page.goto(route);

    // PRICING.md is explicit that a tier which cannot legally ship must not
    // appear on a price list, not even as "coming soon". Monitor is blocked
    // pending Privacy Act / Surveillance Devices Act sign-off.
    await expect(
      page.getByText(/Premium|Monitor/i),
      `A Premium or Monitor reference reappeared on ${route}`,
    ).toHaveCount(0);

    // Minishift is a free early access build with no billing set up, so no
    // page may show a price, a plan tier, a trial or an upgrade prompt.
    // The one exception is /compare/, which has to quote other vendors'
    // published prices and trials. Its own test below checks that none of
    // that wording reaches Minishift's column.
    const quotesOtherVendors = route === '/compare/';
    if (!quotesOtherVendors) {
      await expect(
        page.getByText(/A\$|\btrial\b|\bupgrade\b|planned pricing/i),
        `Price, trial or upgrade wording reappeared on ${route}`,
      ).toHaveCount(0);
    }
    expect(await page.content()).not.toMatch(
      quotesOtherVendors ? /"price": "(?!0")/ : /A\$\d|"price": "(?!0")/,
    );

    // GTM.md keeps Minishift out of the award-interpretation fight, so no page
    // may claim it enforces or interprets an award.
    await expect(
      page.getByText(/enforces award|your award|award compliance/i),
      `An award-compliance claim reappeared on ${route}`,
    ).toHaveCount(0);
  }
});

test('the primary call to action matches the deployment state', async ({
  page,
}) => {
  await page.goto('/');

  // Match on destination rather than on the visible label, because the label
  // and the accessible name both change with the deployment state.
  const allHrefs = await page
    .getByRole('link')
    .evaluateAll((links) =>
      links.map((link) => link.getAttribute('href') ?? ''),
    );

  if (backendLive) {
    // Sign-up is only offered once a registration can actually complete.
    expect(
      allHrefs.filter((value) => value.endsWith('/register')).length,
      'Sign-up should be offered once the backend is live',
    ).toBeGreaterThan(0);
    return;
  }

  // vercel.json still rewrites /api/* to backend.invalid, so /register renders
  // a form that returns 502 on submit. Sending visitors there is worse than
  // offering nothing, so no link on the page may point at it.
  expect(
    allHrefs.filter((value) => value.endsWith('/register')),
    'Found a registration link while the backend is not live',
  ).toEqual([]);

  // With no walkthrough contact configured either, every call to action
  // registers interest by email, so no button is a dead end.
  if (!process.env.VITE_CONTACT_URL) {
    const interest = page.getByRole('link', {
      name: 'Register interest in Minishift',
    });
    await expect(interest.first()).toHaveAttribute(
      'href',
      /^mailto:.+\?subject=Minishift%20early%20access$/,
    );
    await expect(
      page.getByText(/Register interest and you will get one email/).first(),
    ).toBeVisible();
  }
});

test('the comparison page is dated, sourced and keeps Minishift price-free', async ({
  page,
}) => {
  const response = await page.goto('/compare/');
  expect(
    response?.ok(),
    'The comparison route should return a successful response',
  ).toBe(true);
  await expect(page).toHaveTitle(
    'Compare | Minishift and other rostering software',
  );
  await expect(page.getByRole('heading', { level: 1 })).toContainText(
    'rostering software sold in Australia',
  );

  // Comparative claims have to be current and verifiable (Australian Consumer
  // Law s 18): the check date and the trademark note are on the page, and
  // every claim about another product links out to a vendor page.
  await expect(page.getByText(/4 October 2026/).first()).toBeVisible();
  await expect(
    page.getByText(/trademarks belong to their owners/i),
  ).toBeVisible();
  const sources = page.getByRole('link', { name: /^Source \d+ of \d+ for / });
  expect(await sources.count()).toBeGreaterThan(10);
  const sourceHrefs = await sources.evaluateAll((links) =>
    links.map((link) => link.getAttribute('href') ?? ''),
  );
  for (const href of sourceHrefs) {
    expect(href, 'Every source should be an https vendor page').toMatch(
      /^https:\/\//,
    );
  }

  // Minishift's own column carries no price, plan, trial or upgrade wording.
  const minishiftCells = page.locator('td[data-product="Minishift"]');
  expect(await minishiftCells.count()).toBeGreaterThan(5);
  for (const text of await minishiftCells.allInnerTexts()) {
    expect(text).not.toMatch(
      /A\$|\$\d|\btrial\b|\bupgrade\b|planned pricing|per month/i,
    );
  }
  await expect(minishiftCells.first()).toContainText(
    'Free during early access',
  );

  // Another vendor's published price is shown, with its source beside it.
  const deputyPrice = page.locator('td[data-product="Deputy"]').first();
  await expect(deputyPrice).toContainText('A$');
  await expect(deputyPrice.getByRole('link')).toHaveAttribute(
    'href',
    /^https:\/\/www\.deputy\.com\//,
  );
});
