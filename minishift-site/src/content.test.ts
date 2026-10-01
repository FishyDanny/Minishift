import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  COMPLIANCE_LIMITS,
  EARLY_ACCESS_INCLUDES,
  EARLY_ACCESS_POINTS,
  FAQS,
  FEATURES,
} from './content.ts';
import { registrationUrl } from './config.ts';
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

  it('selects the required marketing page for each public route', () => {
    assert.equal(pageKindForPath('/'), 'home');
    assert.equal(pageKindForPath('/pricing'), 'pricing');
    assert.equal(pageKindForPath('/pricing/'), 'pricing');
    assert.equal(pageKindForPath('/privacy'), 'privacy');
    assert.equal(pageKindForPath('/privacy/'), 'privacy');
  });
});
