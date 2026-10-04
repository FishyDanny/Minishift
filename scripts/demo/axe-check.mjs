// axe-core (WCAG 2.2 AA tags) over the signed-in core screens.
//   PLAYWRIGHT=<playwright dir> AXE=<path to axe.min.js> WEEK=2026-10-05
//   node scripts/demo/axe-check.mjs <email> <password> [base]
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const { chromium } = await import(
  process.env.PLAYWRIGHT
    ? pathToFileURL(join(process.env.PLAYWRIGHT, 'index.mjs')).href
    : 'playwright'
);
const axe = readFileSync(process.env.AXE, 'utf8');
const [email, password, base = 'http://localhost:5200'] = process.argv.slice(2);
const b = await chromium.launch();
// bypassCSP: axe is injected as an inline script, which the nginx CSP
// (client/nginx-security-headers.conf) rightly refuses. Only this test
// harness skips it; the pages are still served with their real headers.
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, locale: 'en-AU', timezoneId: 'Australia/Sydney', bypassCSP: true });
const p = await ctx.newPage();
await p.goto(`${base}/login`);
await p.getByLabel('Email').fill(email);
await p.getByLabel('Password').fill(password);
await p.getByRole('button', { name: 'Sign in' }).click();
await p.waitForURL('**/dashboard');
const results = {};
for (const path of ['/dashboard', `/roster?week=${process.env.WEEK ?? ''}`, '/scheduler', '/employees', '/settings', '/billing', '/availability']) {
  await p.goto(base + path, { waitUntil: 'networkidle' });
  await p.waitForTimeout(800);
  if (path === '/scheduler') {
    await p.getByRole('button', { name: 'Fill open shifts' }).first().click();
    await p.getByText(/still open|Nothing more/).first().waitFor({ timeout: 60000 });
  }
  await p.addScriptTag({ content: axe });
  const r = await p.evaluate(async () => {
    const out = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } });
    return out.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length, sample: v.nodes.slice(0, 2).map((n) => n.target.join(' ') + ' :: ' + (n.failureSummary || '').split('\n')[1]) }));
  });
  results[path] = r;
  console.log(path, r.length === 0 ? 'no violations' : JSON.stringify(r, null, 1));
}
await b.close();
const total = Object.values(results).reduce((n, r) => n + r.length, 0);
console.log(`${total} violation rules across ${Object.keys(results).length} screens`);
process.exit(total ? 1 : 0);
