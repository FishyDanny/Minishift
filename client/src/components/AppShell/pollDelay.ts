/**
 * How long the bell waits before asking for the unread count again.
 *
 * The server's general limit is 600 requests a minute per address
 * (API_RATE_LIMIT_MAX), and a venue's staff often share one address on the
 * shop Wi-Fi. At one request a minute, 25 people with the app open cost 25 a
 * minute, about 4 percent of that budget, and the rest of it is for the pages
 * themselves. So this is a minute by default and must not be lowered without
 * redoing that arithmetic. After a failure (including a 429) the wait doubles,
 * to at most ten minutes, so a struggling server is not made worse.
 */
export const POLL_MS = 60_000;
export const MAX_POLL_MS = 10 * 60_000;

export function nextPollDelay(
  failures: number,
  base: number = POLL_MS,
): number {
  return Math.min(base * 2 ** Math.min(failures, 10), MAX_POLL_MS);
}
