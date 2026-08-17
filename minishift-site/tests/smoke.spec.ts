import { expect, test } from '@playwright/test';

const deployedUrl = 'https://s72-minishift-site.pages.dev';
const registrationUrl = 'https://minishift-zeta.vercel.app/register';

test('visitor sees the verified offer and reaches Minishift registration', async ({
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
    'The deployed home page should return a successful response',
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

  const pricing = page.locator('#pricing');
  await expect(
    pricing.getByRole('heading', { name: 'Trial', exact: true }),
  ).toBeVisible();
  await expect(
    pricing.getByRole('heading', { name: 'Small', exact: true }),
  ).toBeVisible();
  await expect(
    pricing.getByRole('heading', { name: 'Pro', exact: true }),
  ).toBeVisible();
  await expect(pricing.getByText('A$29', { exact: true })).toHaveCount(1);
  await expect(pricing.getByText('A$69', { exact: true })).toHaveCount(1);
  await expect(page.getByText(/Premium|Monitor/i)).toHaveCount(0);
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

  await page.setViewportSize({ width: 390, height: 844 });
  const mobileAction = page
    .getByRole('link', { name: 'Open Minishift registration' })
    .last();
  await expect(mobileAction).toBeVisible();
  await expect(mobileAction).toHaveAttribute('href', registrationUrl);
  expect(
    consoleErrors,
    `Console errors observed on the deployed home page:\n${consoleErrors.join('\n')}`,
  ).toEqual([]);

  for (const asset of ['robots.txt', 'sitemap.xml', 'og.png']) {
    const assetResponse = await request.get(`${deployedUrl}/${asset}`);
    expect(assetResponse.ok(), `${asset} should be publicly reachable`).toBe(
      true,
    );
  }
  const robots = await (await request.get(`${deployedUrl}/robots.txt`)).text();
  expect(robots).toContain(`Sitemap: ${deployedUrl}/sitemap.xml`);
  const sitemap = await (
    await request.get(`${deployedUrl}/sitemap.xml`)
  ).text();
  expect(sitemap).toContain(`<loc>${deployedUrl}/</loc>`);

  const missingResponse = await page.goto('/smoke-test-missing-page');
  expect(
    missingResponse?.status(),
    'An unknown route should return HTTP 404',
  ).toBe(404);
  await expect(page).toHaveTitle('Page not found | Minishift');
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    'content',
    'The requested Minishift page was not found. Return to the product overview, verified plans and current availability.',
  );
  await expect(
    page.getByRole('heading', { name: 'This page is off the roster.' }),
  ).toBeVisible();
  await expect(
    page.getByRole('link', { name: /Back to Minishift/i }),
  ).toHaveAttribute('href', '/');

  const pricingResponse = await page.goto('/pricing/');
  expect(
    pricingResponse?.ok(),
    'The pricing route should return a successful response',
  ).toBe(true);
  await expect(page).toHaveTitle(
    'Pricing | Minishift rostering for Australian shift teams',
  );
  await expect(page.getByRole('heading', { level: 1 })).toContainText(
    'Start with the roster',
  );
  await expect(page.getByText('A$29', { exact: true })).toHaveCount(1);
  await expect(page.getByText('A$69', { exact: true })).toHaveCount(1);

  const privacyResponse = await page.goto('/privacy/');
  expect(
    privacyResponse?.ok(),
    'The privacy route should return a successful response',
  ).toBe(true);
  await expect(page).toHaveTitle('Privacy | Minishift marketing site');
  await expect(page.getByRole('heading', { level: 1 })).toContainText(
    'almost nothing',
  );
  await expect(
    page.getByText(/Cloudflare Web Analytics is not enabled/i),
  ).toBeVisible();

  expect(sitemap).toContain(`<loc>${deployedUrl}/pricing/</loc>`);
  expect(sitemap).toContain(`<loc>${deployedUrl}/privacy/</loc>`);

  // A deliberately requested 404 is expected to produce a browser resource error.
  consoleErrors.length = 0;
  await page.goto('/');
  await page
    .getByRole('link', { name: 'Open Minishift registration' })
    .first()
    .click();
  await expect(page).toHaveURL(registrationUrl);
  await expect(
    page.getByRole('button', { name: 'Start free trial' }),
  ).toBeVisible();
});
