import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { FEEDBACK_EMAIL } from './content.ts';
import {
  FEEDBACK_ORIGIN,
  FEEDBACK_SITE,
  feedbackHref,
  feedbackPage,
} from './feedback.ts';

const read = (path: string): string =>
  readFileSync(new URL(path, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const flat = (text: string): string => text.replace(/\s+/g, ' ');

describe('feedbackHref', () => {
  it('names this site, and the page when there is one, on the hub the form lives on', () => {
    assert.equal(FEEDBACK_ORIGIN, 'https://hub.campsitestudios.net');
    assert.equal(FEEDBACK_SITE, 'minishift');
    assert.equal(
      feedbackHref('/pricing/'),
      'https://hub.campsitestudios.net/feedback?site=minishift&page=%2Fpricing%2F',
    );
    assert.equal(
      feedbackHref(null),
      'https://hub.campsitestudios.net/feedback?site=minishift',
    );
  });

  it("names only the site's own pages", () => {
    for (const path of ['/', '/pricing/', '/privacy/'])
      assert.equal(feedbackPage(path), path);
    for (const path of ['/register', '/app/roster', '/unknown', ''])
      assert.equal(feedbackPage(path), null, path);
  });
});

describe('the footer', () => {
  const footer = read('./sections/Footer.tsx');

  it('has one Feedback link, beside Privacy, naming the page the visitor is on, and no script, form or connection', () => {
    assert.equal((footer.match(/feedbackHref\(/g) ?? []).length, 1);
    assert.match(
      footer,
      /<a[^>]*href=\{feedbackHref\(feedbackPage\(window\.location\.pathname\)\)\}[^>]*rel="noreferrer"[^>]*>\s*Feedback\s*<\/a>/,
    );
    assert.ok(
      footer.indexOf('Privacy\n            </a>') <
        footer.indexOf('Feedback\n'),
    );
    assert.doesNotMatch(footer, /<form|<script|fetch\(/);
  });

  it('says in its privacy paragraph that the form is separate', () => {
    assert.match(
      flat(footer),
      /This marketing site has no forms, accounts, cookies or local storage\./,
    );
    assert.match(
      flat(footer),
      /The Feedback link opens a separate form on hub\.campsitestudios\.net: see the privacy page\./,
    );
  });
});

describe('the not-found page', () => {
  const notFound = read('../public/404.html');

  it('carries the same footer links as every other page, with Feedback last and naming no page', () => {
    const footer = notFound.match(/<footer[\s\S]*<\/footer>/)?.[0] ?? '';
    assert.match(
      footer,
      /<a href="\/pricing\/">Early access<\/a>[\s\S]*<a href="\/privacy\/">Privacy<\/a>[\s\S]*<a href="https:\/\/hub\.campsitestudios\.net\/feedback\?site=minishift" rel="noreferrer">Feedback<\/a>/,
    );
    assert.equal(
      feedbackHref(feedbackPage('/unknown')),
      `${FEEDBACK_ORIGIN}/feedback?site=minishift`,
    );
    assert.doesNotMatch(notFound, /<form|<script|fetch\(/);
  });
});

describe('the privacy page', () => {
  const page = flat(read('./PrivacyPage.tsx'));

  it('keeps its promises, and says the Feedback link leads to a separate page', () => {
    assert.match(
      page,
      /This marketing site has no form, account, cookies or local storage\./,
    );
    assert.match(
      page,
      /The Feedback link in the footer opens a separate page: see section 05\./,
    );
    assert.match(page, /No analytics or tracking script runs on this site\./);
    assert.match(page, /Nothing you type there passes through this site\./);
  });

  it('has a fifth section that says what the form keeps, where, for how long, who reads it, and how to have it deleted', () => {
    assert.match(page, /number: '05', title: 'Feedback'/);
    assert.match(
      page,
      /opens a separate form on hub\.campsitestudios\.net, which is not part of this site\./,
    );
    assert.match(
      page,
      /your email address only if you tick the box that lets us reply/,
    );
    assert.match(page, /for up to two days/);
    assert.match(
      page,
      /Only the founder can read feedback\. It is stored in a Cloudflare D1 database, is not shared or sold, and is deleted 12 months after you send it, or sooner if you ask: email \$\{FEEDBACK_EMAIL\}\./,
    );
    assert.match(page, /The form sets no cookies and loads no scripts\./);
    assert.match(page, /import \{ FEEDBACK_EMAIL \} from '\.\/content\.ts';/);
  });

  it("makes no claim about visit counts: this site is off the zone the hub reads, so 'no analytics' stays true", () => {
    assert.doesNotMatch(page, /referring website and country/);
  });

  it('uses the address the site already gives for feedback', () => {
    assert.equal(FEEDBACK_EMAIL, 'hello.campsitestudio@gmail.com');
  });
});
