// Records the Minishift demo: a fictional cafe rosters next week.
//
//   PLAYWRIGHT=<playwright package dir> node scripts/demo/record-demo.mjs \
//     http://localhost:5200 <outDir>
//   node scripts/demo/encode.mjs <outDir>/minishift-raw.webm \
//     <outDir>/minishift-raw.cues.json <videoDir> minishift-demo 30
//
// Needs a local production build with billing off (see docs/AUDIT.md for the
// stack recipe). Registers a new fictional venue every run; every person in
// it is fictional (the sample week's crew).
import { startDemo } from './recorder.mjs';

const [base = 'http://localhost:5200', outDir = 'demo-out'] =
  process.argv.slice(2);
const stamp = Date.now().toString(36);

const nextMonday = () => {
  const d = new Date();
  const dow = d.getDay();
  d.setDate(d.getDate() + (dow === 0 ? 1 : 8 - dow));
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

const demo = await startDemo({ outDir });
const { page } = demo;
// A little larger than 1:1 so the text reads at 1080p.
await page.context().addInitScript(() => {
  const apply = () => {
    if (document.documentElement) document.documentElement.style.zoom = '1.25';
  };
  apply();
  document.addEventListener('DOMContentLoaded', apply);
});

await page.goto(base, { waitUntil: 'networkidle' });
demo.begin();
demo.say('Sunday night at Laneway Coffee, a small cafe. Next week is empty.');
await demo.pause(3200);

demo.say('Create an account. There is no card to enter.');
await demo.click(
  page.getByRole('link', { name: /^(Get early access|Start free trial)$/ }).first(),
  { pauseAfter: 900 },
);
await demo.type(page.getByLabel('First name'), 'Dana', { delay: 35 });
await demo.type(page.getByLabel('Last name'), 'Reyes', { delay: 35 });
await demo.type(page.getByLabel('Email'), `dana.${stamp}@laneway.test`, {
  delay: 20,
});
await demo.type(page.getByLabel('Password'), `Laneway-${stamp}-demo`, {
  delay: 20,
});
await demo.type(page.getByLabel('Organisation Name'), 'Laneway Coffee', {
  delay: 35,
});
await demo.click(page.getByRole('button', { name: 'Create account' }), {
  pauseAfter: 400,
});
await page.waitForURL('**/dashboard');
await page.getByRole('button', { name: 'Load a sample week' }).waitFor();
demo.say('A checklist walks a new venue from sign-up to a published roster.');
await demo.pause(2600);

demo.say('Step one: the limits this venue rosters to. 12 hours a day, 152 a month, 10 hours rest.');
await demo.click(page.getByRole('button', { name: 'Open settings' }), {
  pauseAfter: 600,
});
await page.getByRole('button', { name: 'Confirm limits' }).waitFor();
await demo.scrollBy(260, { pauseAfter: 1800 });
await demo.click(page.getByRole('button', { name: 'Confirm limits' }), {
  pauseAfter: 900,
});

demo.say('To try it, load a sample week: six fictional staff, their availability, 21 open shifts.');
await page.goto(`${base}/dashboard`, { waitUntil: 'networkidle' });
await demo.click(page.getByRole('button', { name: 'Load a sample week' }), {
  pauseAfter: 400,
});
await page.getByText(/Loaded 6 sample staff/).waitFor({ timeout: 15000 });
await demo.pause(1600);

await page.goto(`${base}/roster?week=${nextMonday()}`, {
  waitUntil: 'networkidle',
});
await page.getByText('Week view').waitFor();
demo.say('Next week on the roster: open, mid and close, Monday to Sunday, nobody on them yet.');
await demo.scrollBy(330, { pauseAfter: 2600 });

demo.say('The Auto-Scheduler fills them from availability, and will not break a limit to do it.');
await page.goto(`${base}/scheduler`, { waitUntil: 'networkidle' });
await demo.pause(1200);
await demo.click(page.getByRole('button', { name: 'Fill open shifts' }).first(), {
  pauseAfter: 300,
});
await page.getByText(/still open/).first().waitFor({ timeout: 60000 });
await demo.pause(600);
demo.say('20 of 21 filled. One shift stays open, rather than breaking a rule.');
await demo.scrollBy(620, { pauseAfter: 2800 });

demo.say('And it says why: nobody else is free, and Jordan would get only 9 hours between the Saturday close and the Sunday open.');
await demo.moveTo(page.getByText(/would get only 9h rest/).first());
await demo.pause(5200);

demo.say('Hours are shared out across the team instead of piled on one person.');
await demo.scrollBy(520, { pauseAfter: 3200 });

demo.say('Back on the roster, the week is filled, with the same explanation beside the gap.');
await demo.click(page.getByRole('button', { name: 'Open the roster →' }), {
  pauseAfter: 400,
});
await page.getByText(/still open/).first().waitFor({ timeout: 20000 });
await demo.pause(1200);
await demo.scrollBy(420, { pauseAfter: 2600 });
await demo.scrollBy(-420, { pauseAfter: 400 });

demo.say('Publishing checks the week against the limits one more time.');
await demo.click(page.getByRole('button', { name: /^Publish/ }).first(), {
  pauseAfter: 400,
});
await page
  .getByRole('dialog')
  .getByText(/No shift breaks your limits/)
  .waitFor();
await demo.pause(2600);
demo.say('Then saves a receipt: who published, when, the checks and every shift.');
await demo.click(
  page.getByRole('dialog').getByRole('button', { name: /^Publish/ }),
  { pauseAfter: 400 },
);
await page
  .getByRole('dialog')
  .getByText('Checks against your limits')
  .waitFor({ timeout: 15000 });
await demo.pause(3600);
await demo.click(page.getByRole('button', { name: 'Done' }), { pauseAfter: 500 });

demo.say('Minishift is a free early access build. There is nothing to pay and no card to enter.');
await page.goto(`${base}/billing`, { waitUntil: 'networkidle' });
await page
  .getByText(/free early access build|Planned pricing/)
  .first()
  .waitFor();
await demo.pause(4200);

const { rawPath, cuesPath } = await demo.finish('minishift-raw');
console.log(rawPath);
console.log(cuesPath);
