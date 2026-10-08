import { createHash, randomBytes } from 'crypto';

/**
 * The secret in a calendar feed URL (#5).
 *
 * A calendar app polls the URL with no login, so the token is the whole
 * credential: 32 random bytes, written as 43 URL-safe characters. It is shown
 * to its owner once and never stored. The database keeps only its SHA-256,
 * which is enough for a secret that is already 256 bits of randomness and
 * keeps the lookup on every poll to one indexed read.
 */
const TOKEN_BYTES = 32;

/** What a token looks like: 43 characters of the base64url alphabet. */
export const FEED_TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

export function generateFeedToken(): string {
  return randomBytes(TOKEN_BYTES).toString('base64url');
}

/** Lower-case hex SHA-256, the only form a token is ever stored in. */
export function hashFeedToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

/**
 * Whether a string could be a token. Checked before any lookup, so a request
 * with a malformed one never reaches the database.
 */
export function isWellFormedFeedToken(value: string): boolean {
  return FEED_TOKEN_PATTERN.test(value);
}
