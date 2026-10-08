import {
  FEED_TOKEN_PATTERN,
  generateFeedToken,
  hashFeedToken,
  isWellFormedFeedToken,
} from '../../../src/utils/feed-token';

describe('generateFeedToken', () => {
  it('is 43 URL-safe characters, so it fits in a path with no encoding', () => {
    const token = generateFeedToken();
    expect(token).toHaveLength(43);
    expect(token).toMatch(FEED_TOKEN_PATTERN);
    expect(encodeURIComponent(token)).toBe(token);
  });

  it('is different every time', () => {
    const tokens = new Set(
      Array.from({ length: 200 }, () => generateFeedToken()),
    );
    expect(tokens.size).toBe(200);
  });
});

describe('hashFeedToken', () => {
  it('is the known SHA-256 of its input, in lower-case hex', () => {
    expect(hashFeedToken('abc')).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    );
  });

  it('is stable, and never contains the token', () => {
    const token = generateFeedToken();
    expect(hashFeedToken(token)).toBe(hashFeedToken(token));
    expect(hashFeedToken(token)).toMatch(/^[0-9a-f]{64}$/);
    expect(hashFeedToken(token)).not.toContain(token);
  });
});

describe('isWellFormedFeedToken', () => {
  it('accepts what generateFeedToken makes', () => {
    expect(isWellFormedFeedToken(generateFeedToken())).toBe(true);
  });

  it.each([
    ['empty', ''],
    ['too short', 'abc'],
    ['too long', 'a'.repeat(44)],
    ['a character outside the alphabet', `${'a'.repeat(42)}!`],
    ['a path trick', `${'a'.repeat(30)}/../etc`],
    ['whitespace', `${'a'.repeat(42)} `],
  ])('refuses %s', (_label, value) => {
    expect(isWellFormedFeedToken(value)).toBe(false);
  });
});
