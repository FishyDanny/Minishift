import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { COMPLIANCE_LIMITS, PRICING_TIERS } from './content.ts';
import { registrationUrl } from './config.ts';
import { pageKindForPath } from './routes.ts';

describe('verified commercial content', () => {
  it('offers only the documented tiers and monthly prices', () => {
    assert.deepEqual(
      PRICING_TIERS.map(({ name, monthlyPrice }) => [name, monthlyPrice]),
      [
        ['Trial', null],
        ['Small', 29],
        ['Pro', 69],
      ],
    );
  });

  it('presents the documented staff caps', () => {
    assert.deepEqual(
      PRICING_TIERS.map(({ name, staffCap }) => [name, staffCap]),
      [
        ['Trial', null],
        ['Small', 25],
        ['Pro', 100],
      ],
    );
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
