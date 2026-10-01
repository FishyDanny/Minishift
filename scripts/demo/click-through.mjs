// Click-through of the core job against a running production build, at
// 1440x900 and 375x812, failing on any console error or sideways scroll.
//
//   PLAYWRIGHT=<path to a playwright package dir> \
//   node scripts/demo/click-through.mjs http://localhost:5200 docs/screenshots
//
// Registers a fresh fictional venue each run (Laneway Coffee, @laneway.test),
// loads the sample week, fills it, reads why the gap is open, publishes and
// opens the receipt. Screenshots are written to the output directory.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const [base = 'http://localhost:5200', outDir = 'docs/screenshots'] =
  process.argv.slice(2);
const pwDir = process.env.PLAYWRIGHT;
const { chromium } = await import(
  pwDir ? pathToFileURL(join(pwDir, 'index.mjs')).href : 'playwright'
);

mkdirSync(outDir, { recursive: true });
const stamp = Date.now().toString(36);
const owner = {
  first: 'Dana',
  last: 'Reyes',
  email: `dana.${stamp}@laneway.test`,
  password: `Laneway-${stamp}-roster`,
  venue: 'Laneway Coffee',
};

const problems = [];
const watch = (page, label) => {
  page.on('console', (msg) => {
    if (msg.type() === 'error') problems.push(`[${label}] console: ${msg.text()}`);
  });
  page.on('pageerror', (err) => problems.push(`[${label}] page error: ${err.message}`));
};

const shot = async (page, name, fullPage = false) => {
  await page.waitForTimeout(400);
  await page.screenshot({ path: join(outDir, `${name}.png`), fullPage });
  console.log('screenshot', name);
};

const noSidewaysScroll = async (page, label) => {
  const { scroll, width } = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    width: window.innerWidth,
  }));
  if (scroll > width + 1) problems.push(`[${label}] scrolls sideways: ${scroll}px in ${width}px`);
};

const nextMonday = () => {
  const d = new Date();
  const dow = d.getDay();
  d.setDate(d.getDate() + (dow === 0 ? 1 : 8 - dow));
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

const browser = await chromium.launch({ headless: true });
const desktop = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  locale: 'en-AU',
  timezoneId: 'Australia/Sydney',
});
const page = await desktop.newPage();
watch(page, 'desktop');

// Landing
await page.goto(base, { waitUntil: 'networkidle' });
await shot(page, 'landing-1440');
await shot(page, 'landing-1440-full', true);
await noSidewaysScroll(page, 'landing 1440');

// Register, which now signs straight in. The older label is kept in the
// match so the script still runs against a build from before early access.
await page
  .getByRole('link', { name: /^(Get early access|Start free trial)$/ })
  .first()
  .click();
await page.getByLabel('First name').fill(owner.first);
await page.getByLabel('Last name').fill(owner.last);
await page.getByLabel('Email').fill(owner.email);
await page.getByLabel('Password').fill(owner.password);
await page.getByLabel('Organisation Name').fill(owner.venue);
await page.getByRole('button', { name: 'Create account' }).click();
await page.waitForURL('**/dashboard', { timeout: 15000 });
await page.getByRole('button', { name: 'Load a sample week' }).waitFor();
await shot(page, 'dashboard-checklist-1440');

// Venue limits
await page.goto(`${base}/settings`, { waitUntil: 'networkidle' });
await page.getByRole('button', { name: 'Confirm limits' }).waitFor();
await shot(page, 'settings-limits-1440');
await page.getByRole('button', { name: 'Confirm limits' }).click();
await page.getByRole('button', { name: 'Save limits' }).waitFor();

// Sample week
await page.goto(`${base}/dashboard`, { waitUntil: 'networkidle' });
await page.getByRole('button', { name: 'Load a sample week' }).click();
await page.getByText(/Loaded 6 sample staff/).waitFor({ timeout: 15000 });

// The roster for next week, then a shift added through New shift
const week = nextMonday();
await page.goto(`${base}/roster?week=${week}`, { waitUntil: 'networkidle' });
await page.getByText('Week view').waitFor();
await shot(page, 'roster-open-week-1440');
await page.getByRole('button', { name: /New shift/ }).first().click();
await page.getByRole('button', { name: /^Add shift/ }).click();
await page.getByText('Shift added.').waitFor({ timeout: 10000 });

// Fill it
await page.goto(`${base}/scheduler`, { waitUntil: 'networkidle' });
await page.getByRole('button', { name: 'Fill open shifts' }).first().click();
await page.getByText(/still open/).first().waitFor({ timeout: 60000 });
await shot(page, 'scheduler-why-unfilled-1440');
await shot(page, 'scheduler-why-unfilled-1440-full', true);

// Back on the roster: filled week and the reasons
await page.getByRole('button', { name: 'Open the roster →' }).click();
await page.getByText(/still open/).first().waitFor({ timeout: 20000 });
await shot(page, 'roster-filled-why-1440');
await shot(page, 'roster-filled-why-1440-full', true);

// Publish, with the check, then the receipt
await page.getByRole('button', { name: /^Publish/ }).first().click();
await page.getByRole('dialog').getByText(/shifts assigned|No shift breaks/).first().waitFor();
await shot(page, 'publish-check-1440');
await page.getByRole('dialog').getByRole('button', { name: /^Publish/ }).click();
await page.getByRole('dialog').getByText('Checks against your limits').waitFor({ timeout: 15000 });
await shot(page, 'publish-receipt-1440');
await page.getByRole('button', { name: 'Done' }).click();

// Free early access (the /billing page)
await page.goto(`${base}/billing`, { waitUntil: 'networkidle' });
await page
  .getByText(/free early access build|Planned pricing/)
  .first()
  .waitFor();
await shot(page, 'pricing-1440');

// Keyboard: the skip link is the first tab stop on an app page
await page.goto(`${base}/roster?week=${week}`, { waitUntil: 'networkidle' });
await page.keyboard.press('Tab');
const firstFocus = await page.evaluate(() => document.activeElement?.textContent?.trim() ?? '');
console.log('first tab stop on /roster:', JSON.stringify(firstFocus));

// Phone
const state = await desktop.storageState();
const phone = await browser.newContext({
  viewport: { width: 375, height: 812 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
  locale: 'en-AU',
  timezoneId: 'Australia/Sydney',
  storageState: state,
});
const m = await phone.newPage();
watch(m, 'phone');
for (const [path, name] of [
  ['/dashboard', 'dashboard-375'],
  [`/roster?week=${week}`, 'roster-375'],
  ['/scheduler', 'scheduler-375'],
  ['/employees', 'employees-375'],
  ['/billing', 'pricing-375'],
  ['/settings', 'settings-375'],
]) {
  await m.goto(`${base}${path}`, { waitUntil: 'networkidle' });
  await m.waitForTimeout(600);
  await noSidewaysScroll(m, `${path} 375`);
  await shot(m, name);
}
await m.goto(`${base}/scheduler`, { waitUntil: 'networkidle' });
await m.getByRole('button', { name: 'Fill open shifts' }).first().click();
await m.getByText(/still open/).first().waitFor({ timeout: 60000 });
await noSidewaysScroll(m, 'scheduler result 375');
await shot(m, 'scheduler-why-unfilled-375', true);

// The whole core job again on a phone, with a second fictional venue:
// register, confirm limits, sample week, New shift, solve, why-unfilled,
// publish and receipt. Dialogs are fixed-position and never widen the page,
// so they are checked against the viewport separately.
const dialogFits = async (pg, label) => {
  const { right, width } = await pg.evaluate(() => {
    const paper = document.querySelector('.MuiDialog-paper');
    const r = paper ? paper.getBoundingClientRect() : { right: 0 };
    return { right: r.right, width: window.innerWidth };
  });
  if (right > width + 1) problems.push(`[${label}] dialog overflows: right edge ${right}px in ${width}px`);
};
const phoneFlow = await browser.newContext({
  viewport: { width: 375, height: 812 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
  locale: 'en-AU',
  timezoneId: 'Australia/Sydney',
});
const f = await phoneFlow.newPage();
watch(f, 'phone-flow');
await f.goto(`${base}/register`, { waitUntil: 'networkidle' });
await f.getByLabel('First name').fill('Priya');
await f.getByLabel('Last name').fill('Anand');
await f.getByLabel('Email').fill(`priya.${stamp}@corner-bakery.test`);
await f.getByLabel('Password').fill(`Corner-${stamp}-roster`);
await f.getByLabel('Organisation Name').fill('Corner Bakery');
await noSidewaysScroll(f, 'register 375');
await shot(f, 'register-375');
await f.getByRole('button', { name: 'Create account' }).click();
await f.waitForURL('**/dashboard', { timeout: 15000 });
await f.goto(`${base}/settings`, { waitUntil: 'networkidle' });
await f.getByRole('button', { name: 'Confirm limits' }).click();
await f.getByRole('button', { name: 'Save limits' }).waitFor();
await f.goto(`${base}/dashboard`, { waitUntil: 'networkidle' });
await f.getByRole('button', { name: 'Load a sample week' }).click();
await f.getByText(/Loaded 6 sample staff/).waitFor({ timeout: 15000 });
await f.goto(`${base}/roster?week=${week}`, { waitUntil: 'networkidle' });
await f.getByRole('button', { name: /New shift/ }).first().click();
await f.getByRole('dialog').waitFor();
await dialogFits(f, 'add shift 375');
await shot(f, 'add-shift-375');
await f.getByRole('button', { name: /^Add shift/ }).click();
await f.getByText('Shift added.').waitFor({ timeout: 10000 });
await noSidewaysScroll(f, 'roster after add 375');
await f.goto(`${base}/scheduler`, { waitUntil: 'networkidle' });
await f.getByRole('button', { name: 'Fill open shifts' }).first().click();
await f.getByText(/still open/).first().waitFor({ timeout: 60000 });
await noSidewaysScroll(f, 'scheduler flow 375');
await f.getByRole('button', { name: 'Open the roster →' }).click();
await f.getByText(/still open/).first().waitFor({ timeout: 20000 });
await noSidewaysScroll(f, 'roster filled 375');
await shot(f, 'roster-filled-375', true);
await f.getByRole('button', { name: /^Publish/ }).first().click();
await f.getByRole('dialog').getByText(/shifts assigned|No shift breaks/).first().waitFor();
await dialogFits(f, 'publish check 375');
await shot(f, 'publish-check-375');
await f.getByRole('dialog').getByRole('button', { name: /^Publish/ }).click();
await f.getByRole('dialog').getByText('Checks against your limits').waitFor({ timeout: 15000 });
await dialogFits(f, 'receipt 375');
await shot(f, 'publish-receipt-375');
await f.getByRole('button', { name: 'Done' }).click();

const anon = await browser.newContext({
  viewport: { width: 375, height: 812 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
  locale: 'en-AU',
});
const a = await anon.newPage();
watch(a, 'phone-anon');
await a.goto(base, { waitUntil: 'networkidle' });
await noSidewaysScroll(a, 'landing 375');
await shot(a, 'landing-375');
await a.goto(`${base}/login`, { waitUntil: 'networkidle' });
await noSidewaysScroll(a, 'login 375');

await browser.close();

console.log(JSON.stringify({ owner: owner.email, week }));
if (problems.length) {
  console.error('PROBLEMS:\n' + problems.join('\n'));
  process.exit(1);
}
console.log('OK: no console errors, no sideways scroll');
