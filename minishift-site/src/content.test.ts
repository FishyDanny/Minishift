import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  COMPLIANCE_LIMITS,
  EARLY_ACCESS_INCLUDES,
  EARLY_ACCESS_POINTS,
  FAQS,
  FEATURES,
} from './content.ts';
import {
  INTEREST_URL,
  availabilityNote,
  primaryAction,
  registrationUrl,
} from './config.ts';
import { pageKindForPath } from './routes.ts';

// Words that would make a free early access build read like something to buy.
const SALES_WORDING =
  /A\$|\$\d|\bupgrade\b|checkout|billing portal|planned pricing|\btrial\b|\bPro\b|\bSmall\b|per month|\/month/i;

describe('free early access content', () => {
  it('says Minishift is free, with nothing to pay and every feature included', () => {
    const copy = JSON.stringify(EARLY_ACCESS_POINTS);
    assert.match(copy, /nothing to pay and no card to enter/);
    assert.match(copy, /Every feature included/);
    assert.match(copy, /may change/);
  });

  it('carries no price, tier, trial or upgrade wording anywhere', () => {
    const all = JSON.stringify([
      EARLY_ACCESS_POINTS,
      EARLY_ACCESS_INCLUDES,
      FEATURES,
      FAQS,
    ]);
    assert.doesNotMatch(all, SALES_WORDING);
  });

  it('contains the three documented solver limits', () => {
    assert.deepEqual(
      COMPLIANCE_LIMITS.map(({ value }) => value),
      ['12h', '152h', '10h'],
    );
  });

  it('normalises the product base URL before linking to registration', () => {
    assert.equal(
      registrationUrl('https://example.test/'),
      'https://example.test/register',
    );
    assert.equal(
      registrationUrl('https://example.test'),
      'https://example.test/register',
    );
  });

  it('defaults sign-up links to the live product app, not the old Vercel host', () => {
    const live = primaryAction(true, null);
    assert.equal(live.href, 'https://minishift.campsitestudios.net/register');
    assert.doesNotMatch(live.href, /vercel\.app/);
  });

  it('offers a walkthrough when sign-up is off and a contact route is set', () => {
    const action = primaryAction(false, 'mailto:someone@example.test');
    assert.equal(action.href, 'mailto:someone@example.test');
    assert.match(action.label, /walkthrough/i);
  });

  it('registers interest by email when neither sign-up nor a contact route is set', () => {
    const action = primaryAction(false, null);
    assert.equal(action.href, INTEREST_URL);
    assert.match(
      INTEREST_URL,
      /^mailto:hello\.campsitestudio@gmail\.com\?subject=/,
    );
    assert.equal(action.label, 'Register interest');
    assert.doesNotMatch(JSON.stringify(action), /\/register/);
  });

  it('describes sign-up the same way the call to action does', () => {
    assert.match(availabilityNote(true), /Accounts are open/);
    assert.match(availabilityNote(false), /Register interest/);
    assert.doesNotMatch(availabilityNote(false), /still being prepared/);
  });

  it('selects the required marketing page for each public route', () => {
    assert.equal(pageKindForPath('/'), 'home');
    assert.equal(pageKindForPath('/pricing'), 'pricing');
    assert.equal(pageKindForPath('/pricing/'), 'pricing');
    assert.equal(pageKindForPath('/privacy'), 'privacy');
    assert.equal(pageKindForPath('/privacy/'), 'privacy');
  });
});
