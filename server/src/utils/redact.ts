/**
 * Keeps secrets that travel in a URL out of log lines.
 *
 * A calendar feed URL (`/api/calendar/<token>.ics`) is a credential: whoever
 * holds it can read that person's shifts. Request logs are kept, shipped and
 * searched, so the token must never reach them. Anything long enough to be a
 * token between `/calendar/` and `.ics` is replaced, with or without an
 * `/api` prefix and with or without a query string.
 */
const FEED_URL = /(\/calendar\/)[A-Za-z0-9_-]{20,}(\.ics)/g;

export function redactUrl(url: string): string {
  return url.replace(FEED_URL, '$1[redacted]$2');
}
