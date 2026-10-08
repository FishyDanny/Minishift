import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import type { Request, Response, NextFunction, RequestHandler } from 'express';

/**
 * Security headers and abuse limits. See docs/ARCHITECTURE.md §9 for the
 * CSRF stance and the deployed proxy topology these assume.
 */

const SWAGGER_CDN = 'https://cdn.jsdelivr.net';

/**
 * Baseline headers for every response.
 *
 * The API serves JSON to a separately-hosted SPA, so the restrictive default
 * CSP costs nothing on API routes. Cross-origin resource policy is widened to
 * `cross-origin` deliberately: helmet defaults to `same-origin`, which blocks
 * the browser from using responses fetched by the client on its own origin.
 */
export const securityHeaders: RequestHandler = helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
});

/**
 * The Swagger UI page at `/api-docs` loads its bundle and stylesheet from a
 * CDN and applies an inline `<style>` block, all of which the baseline CSP
 * blocks -- the page renders blank. Mount this on that path only so the
 * relaxation does not leak onto any route that handles real data.
 */
export const apiDocsHeaders: RequestHandler = helmet.contentSecurityPolicy({
  directives: {
    defaultSrc: ["'self'"],
    scriptSrc: ["'self'", SWAGGER_CDN, "'unsafe-inline'"],
    styleSrc: ["'self'", SWAGGER_CDN, "'unsafe-inline'"],
    imgSrc: ["'self'", 'data:', SWAGGER_CDN],
    fontSrc: ["'self'", 'data:', SWAGGER_CDN],
    connectSrc: ["'self'"],
    objectSrc: ["'none'"],
    frameAncestors: ["'none'"],
  },
});

function positiveIntFromEnv(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const parsed = Number(raw);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

const WINDOW_MS = positiveIntFromEnv('AUTH_RATE_LIMIT_WINDOW_MS', 10 * 60_000);
const MAX_ATTEMPTS = positiveIntFromEnv('AUTH_RATE_LIMIT_MAX', 10);

/**
 * Brute-force and signup-abuse limit for the unauthenticated auth surface.
 *
 * Skipped entirely under NODE_ENV=test so Jest suites are not order-dependent.
 * The Cypress E2E run logs in many times from one address against a server
 * that is not in test mode, so that workflow raises AUTH_RATE_LIMIT_MAX
 * rather than relying on the env gate.
 */
export const authRateLimiter = rateLimit({
  windowMs: WINDOW_MS,
  limit: MAX_ATTEMPTS,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
  message: {
    error: 'Too many attempts. Please wait a few minutes and try again.',
  },
});

const API_WINDOW_MS = positiveIntFromEnv('API_RATE_LIMIT_WINDOW_MS', 60_000);
const API_MAX_REQUESTS = positiveIntFromEnv('API_RATE_LIMIT_MAX', 600);

/**
 * General request budget per client address, mounted in front of every route
 * except the liveness check. CodeQL (js/missing-rate-limiting) found every
 * authenticated route open to unlimited requests: a stolen session, or a
 * script stuck in a loop, could hammer the solver and the database freely.
 *
 * The default, 600 a minute, is far above what the app itself sends (a page
 * makes a handful of calls) and still holds when a venue's staff share one
 * address on the shop Wi-Fi. API_RATE_LIMIT_MAX and API_RATE_LIMIT_WINDOW_MS
 * override it. Like the auth limiter it keys on req.ip, so it relies on
 * TRUST_PROXY being right, and it is skipped under NODE_ENV=test.
 */
export const apiRateLimiter = rateLimit({
  windowMs: API_WINDOW_MS,
  limit: API_MAX_REQUESTS,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
  message: {
    error: 'Too many requests. Please wait a minute and try again.',
  },
});

const FEED_WINDOW_MS = positiveIntFromEnv(
  'FEED_RATE_LIMIT_WINDOW_MS',
  10 * 60_000,
);
const FEED_MAX_REQUESTS = positiveIntFromEnv('FEED_RATE_LIMIT_MAX', 300);

/**
 * Budget for the public calendar feed (#5), which needs no login. Calendar
 * apps poll about once an hour per device, so 300 reads in ten minutes is far
 * above any real use, even for a whole venue on one address, and still stops
 * someone trying tokens in bulk. It stacks on the general apiRateLimiter, and
 * like it keys on req.ip (so it relies on TRUST_PROXY) and is skipped under
 * NODE_ENV=test. FEED_RATE_LIMIT_MAX and FEED_RATE_LIMIT_WINDOW_MS override it.
 */
export const feedRateLimiter = rateLimit({
  windowMs: FEED_WINDOW_MS,
  limit: FEED_MAX_REQUESTS,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
  message: 'Too many requests',
});

/**
 * How many reverse-proxy hops sit in front of the app, read from TRUST_PROXY.
 *
 * This has to be exact. Left at 0 behind a proxy, every request carries the
 * proxy's address and one attacker exhausts the shared limit for everyone.
 * Set too high -- or set to the `true` that tutorials suggest -- and a client
 * can forge X-Forwarded-For to present a fresh address per request, which
 * removes the limit altogether. Default 0: correct for local and for a
 * container reached directly. #72 must set this to match what it deploys.
 */
const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

/** Origins permitted to make state-changing requests with credentials. */
function allowedOrigins(): string[] {
  return (process.env.CORS_ORIGIN || 'http://localhost:3000')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
}

/**
 * CSRF stance: same-origin enforcement, no token. Documented in
 * docs/ARCHITECTURE.md §9.
 *
 * The session cookie is HttpOnly and SameSite=Lax, so a browser already
 * refuses to attach it to a cross-site POST -- that covers the classic attack
 * on its own. This is the second layer, and it is deliberately not a
 * double-submit token: a token would need a fetch, a store on the client and
 * a rotation story, for a threat the cookie policy already blocks.
 *
 * A missing Origin is allowed through. Browsers set Origin on every
 * cross-origin request and on same-origin mutations, so an absent header
 * means a non-browser caller -- Stripe's webhook, a health probe, curl --
 * none of which can be tricked into replaying a user's cookie. Rejecting
 * those would break the webhook without closing an attack.
 */
export function enforceSameOrigin(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (!MUTATING_METHODS.has(req.method)) return next();

  const origin = req.get('origin');
  if (!origin) return next();

  if (allowedOrigins().includes(origin)) return next();

  res.status(403).json({ error: 'Cross-origin request refused' });
}

export function trustProxyHops(): number {
  const raw = process.env.TRUST_PROXY;
  if (!raw) return 0;
  const parsed = Number(raw);
  return Number.isInteger(parsed) && parsed >= 0 ? parsed : 0;
}
