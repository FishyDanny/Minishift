import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  COMPARED_PRODUCTS,
  COMPARISON_ROWS,
  FIT_GUIDANCE,
  MINISHIFT_FIT,
  NOT_STATED,
  PRICES_CHECKED_ON,
  PRICES_CHECKED_ON_ISO,
  type ComparedProduct,
} from './compare.ts';
import { pageKindForPath } from './routes.ts';

// The same wording content.test.ts keeps off the rest of the site: Minishift is
// a free early access build, so its own column must not read like a price list.
const SALES_WORDING =
  /A\$|\$\d|\bupgrade\b|checkout|billing portal|planned pricing|\btrial\b|\bPro\b|\bSmall\b|per month|\/month/i;

// Comparative claims that would need more proof than a vendor's own page, or
// that run another product down. Facts go in the table; verdicts do not.
const UNSUPPORTED_COMPARATIVES =
  /\bunlike\b|better than|worse than|cheaper than|\bthe only\b|\bbest\b|#1|\bleading\b|\bfails?\b|\blacks?\b|\bclunky\b|\boutdated\b/i;

// Wording the smoke test bans on every route (see tests/smoke.spec.ts).
const BANNED_ON_EVERY_ROUTE =
  /Premium|Monitor|enforces award|your award|award compliance/i;

const minishift: ComparedProduct | undefined = COMPARED_PRODUCTS.find(
  (product) => product.isMinishift,
);
const competitors = COMPARED_PRODUCTS.filter((product) => !product.isMinishift);

/** Every visible string in the comparison, labelled with where it lives. */
function allCopy(): [string, string][] {
  const copy: [string, string][] = [];
  for (const product of COMPARED_PRODUCTS) {
    copy.push([`${product.name} name`, product.name]);
    for (const row of COMPARISON_ROWS) {
      copy.push([`${product.name} ${row.id}`, product.cells[row.id].text]);
    }
  }
  for (const row of COMPARISON_ROWS) copy.push([`row ${row.id}`, row.label]);
  for (const point of MINISHIFT_FIT) {
    copy.push([`fit ${point.title}`, `${point.title} ${point.detail}`]);
  }
  for (const item of FIT_GUIDANCE) {
    copy.push([`guidance ${item.need}`, `${item.need} ${item.detail}`]);
  }
  return copy;
}

function hostMatches(url: string, domains: readonly string[]): boolean {
  const { hostname, protocol } = new URL(url);
  if (protocol !== 'https:') return false;
  return domains.some(
    (domain) => hostname === domain || hostname.endsWith(`.${domain}`),
  );
}

describe('comparison page data', () => {
  it('lists Minishift first, once, followed by the other products', () => {
    assert.ok(minishift, 'Minishift must be in the table');
    assert.equal(COMPARED_PRODUCTS[0]?.isMinishift, true);
    assert.equal(
      COMPARED_PRODUCTS.filter((product) => product.isMinishift).length,
      1,
    );
    assert.ok(competitors.length >= 3, 'compare with at least three products');
  });

  it('gives every product a value for every row', () => {
    for (const product of COMPARED_PRODUCTS) {
      for (const row of COMPARISON_ROWS) {
        const cell = product.cells[row.id];
        assert.ok(cell, `${product.name} has no value for ${row.id}`);
        assert.ok(
          cell.text.trim().length > 0,
          `${product.name} has an empty value for ${row.id}`,
        );
      }
    }
  });

  it("sources every claim about another product to that vendor's own site", () => {
    for (const product of competitors) {
      assert.ok(
        product.vendorDomains.length > 0,
        `${product.name} needs its own domains listed`,
      );
      for (const row of COMPARISON_ROWS) {
        const cell = product.cells[row.id];
        const where = `${product.name} ${row.id}`;
        if (cell.text === NOT_STATED) {
          assert.equal(
            cell.sources,
            undefined,
            `${where}: "${NOT_STATED}" cannot carry a source`,
          );
          continue;
        }
        assert.ok(
          cell.sources && cell.sources.length > 0,
          `${where} makes a claim with no source; use "${NOT_STATED}"`,
        );
        assert.equal(
          new Set(cell.sources).size,
          cell.sources.length,
          `${where} lists a source twice`,
        );
        for (const url of cell.sources) {
          assert.ok(
            hostMatches(url, product.vendorDomains),
            `${where} is sourced to ${url}, not the vendor's own site`,
          );
        }
      }
    }
  });

  it('shows no price, plan or trial for Minishift while it is free early access', () => {
    assert.ok(minishift);
    const own: ComparedProduct = minishift;
    for (const row of COMPARISON_ROWS) {
      const cell = own.cells[row.id];
      assert.doesNotMatch(cell.text, SALES_WORDING, `Minishift ${row.id}`);
      assert.equal(cell.sources, undefined);
    }
    assert.doesNotMatch(JSON.stringify(MINISHIFT_FIT), SALES_WORDING);
    assert.match(own.cells.price.text, /Free during early access/);
  });

  it('never presents Minishift as interpreting awards, notifying staff or hosting in Australia', () => {
    assert.ok(minishift);
    assert.match(minishift.cells.awards.text, /^No\b/);
    assert.match(minishift.cells.hosting.text, /Not yet published/);
    const copy = JSON.stringify([minishift, MINISHIFT_FIT, FIT_GUIDANCE]);
    assert.doesNotMatch(copy, /award-compliant|labour[- ]law compliant/i);
    assert.doesNotMatch(copy, /hosted in Australia|Australian-hosted/i);
  });

  it('keeps verdicts and banned wording out of the copy', () => {
    for (const [where, text] of allCopy()) {
      assert.doesNotMatch(text, UNSUPPORTED_COMPARATIVES, where);
      assert.doesNotMatch(text, BANNED_ON_EVERY_ROUTE, where);
    }
  });

  it('dates the comparison', () => {
    assert.equal(PRICES_CHECKED_ON, '4 October 2026');
    assert.equal(PRICES_CHECKED_ON_ISO, '2026-10-04');
  });

  it('routes /compare/ to the comparison page', () => {
    assert.equal(pageKindForPath('/compare'), 'compare');
    assert.equal(pageKindForPath('/compare/'), 'compare');
  });
});
