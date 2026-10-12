import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { headerActionLabel, primaryAction } from './config.ts';

const read = (path: string): string =>
  readFileSync(new URL(path, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

/** Every deployment state the call to action can be built in. */
const STATES: readonly {
  name: string;
  live: boolean;
  contact: string | null;
}[] = [
  { name: 'sign-up live', live: true, contact: null },
  { name: 'walkthrough', live: false, contact: 'mailto:someone@example.test' },
  { name: 'register interest', live: false, contact: null },
];

describe('the call to action', () => {
  // WCAG 2.5.3 Label in Name: a voice-control user says what they see, so an
  // accessible name that replaces the visible words must still contain them.
  for (const state of STATES) {
    it(`keeps its visible words in its accessible name (${state.name})`, () => {
      const action = primaryAction(state.live, state.contact);
      const header = headerActionLabel(state.live, state.contact);
      const name = (action.ariaLabel ?? action.label).toLowerCase();
      assert.ok(name.includes(action.label.toLowerCase()), name);
      if (action.ariaLabel !== undefined) {
        assert.ok(name.includes(header.toLowerCase()), `${name} / ${header}`);
      }
    });
  }

  it('keeps the name the smoke test selects while registering interest', () => {
    assert.equal(
      primaryAction(false, null).ariaLabel,
      'Register interest in Minishift',
    );
  });
});

describe('the skip link', () => {
  it('is the first thing the header renders, and points at main', () => {
    const header = read('./components/SiteHeader.tsx');
    assert.match(header, /return \(\s*<>\s*<SkipLink \/>\s*<header/);
    assert.match(read('./components/SkipLink.tsx'), /href="#main"/);
  });

  it('lands on the main element of every page', () => {
    for (const page of [
      './App.tsx',
      './EarlyAccessPage.tsx',
      './PrivacyPage.tsx',
    ]) {
      assert.match(read(page), /<SiteHeader \/>\s*<main id="main">/, page);
    }
  });

  it('is on the not-found page too, before its header', () => {
    const notFound = read('../public/404.html');
    assert.match(
      notFound,
      /<body>\s*<a class="skip-link" href="#main">Skip to content<\/a>\s*<header/,
    );
    assert.match(notFound, /<main id="main">/);
  });
});

describe('the privacy clauses', () => {
  const page = read('./PrivacyPage.tsx');

  it('keep list semantics in Safari, which drops them from an unstyled list', () => {
    assert.match(page, /<ol\s+role="list"/);
  });

  it('show their number at every width, since clause 01 refers to section 05', () => {
    const number = page.match(/<span className="tnum[^"]*">/)?.[0] ?? '';
    assert.ok(number.length > 0);
    assert.doesNotMatch(number, /\bhidden\b/);
  });
});
