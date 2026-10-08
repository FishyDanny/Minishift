import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import authRoutes from './routes/auth.routes';
import shiftRoutes from './routes/shift.routes';
import rosterRoutes from './routes/roster.routes';
import userRoutes from './routes/user.routes';
import schedulerRoutes from './routes/scheduler.routes';
import availabilityRoutes from './routes/availability.routes';
import templatesRoutes from './routes/templates.routes';
import bidsRoutes from './routes/bids.routes';
import billingRoutes from './routes/billing.routes';
import hrRoutes from './routes/hr.routes';
import monitorRoutes from './routes/monitor.routes';
import apiKeyRoutes from './routes/api-keys.routes';
import apiDocsRoutes from './routes/api-docs.routes';
import settingsRoutes from './routes/settings.routes';
import gettingStartedRoutes from './routes/getting-started.routes';
import rosterWeekRoutes from './routes/roster-week.routes';
import calendarRoutes from './routes/calendar.routes';
import auditRoutes from './routes/audit.routes';
import notificationRoutes from './routes/notifications.routes';
import analyticsRoutes from './routes/analytics.routes';
import timecardRoutes from './routes/timecards.routes';
import {
  registerNotificationListener,
  startNotificationRetention,
} from './services/notification.service';
import { startAuditRetention } from './services/audit-retention.job';
import {
  securityHeaders,
  apiDocsHeaders,
  apiRateLimiter,
  enforceSameOrigin,
  trustProxyHops,
} from './middleware/security.middleware';
import { httpLogger } from './middleware/logging.middleware';
import { captureWebhookRawBody } from './middleware/raw-body.middleware';
import { errorHandler, notFoundHandler } from './middleware/error.middleware';
import { logger } from './utils/logger';
import { REQUEST_ID_HEADER } from '../../shared/types/error.types';
import { loadRequiredEnv } from './utils/env';
import { runMigrations } from './utils/migrate';
import { pool, redis } from './utils/database';

const app = express();
const port = process.env.PORT || 3080;

// Rate limiting keys on req.ip, which is only meaningful once Express knows
// how many proxies to unwind. See security.middleware.ts for why this is a
// count and not a boolean.
app.set('trust proxy', trustProxyHops());

app.use(securityHeaders);
// Assigns the request id before anything can fail, so every log line and
// every error response carries the same correlator.
app.use(httpLogger);
app.use(
  cors({
    origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
    credentials: true,
    // Without this the browser hides x-request-id from client JS, so the id
    // stamped on every response could not be shown in an error message --
    // which is the whole reason for correlating it (#80).
    exposedHeaders: [REQUEST_ID_HEADER],
  }),
);
// Capture the raw body for Stripe webhook signature verification. Only the
// webhook path needs it, so we stash the buffer there and let everything
// else parse normally. See docs/ARCHITECTURE.md §6 (billing wiring) and
// raw-body.middleware.ts for why this is not inline.
app.use(express.json({ verify: captureWebhookRawBody }));
// eslint-disable-next-line
app.use(cookieParser() as any);

// Second layer behind the SameSite=Lax session cookie. Mounted after the body
// parser so the webhook's raw body is already captured, and before any route.
app.use(enforceSameOrigin);

// --- Health & readiness (mounted before auth so they're always reachable) ---
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'backend', ts: new Date().toISOString() });
});

// Everything below /health shares one per-address request budget. /readyz is
// inside it on purpose: it queries Postgres and Redis on every call.
app.use(apiRateLimiter);

app.get('/readyz', async (_req, res) => {
  // Lightweight reachability check for Postgres + Redis (replaces the
  // old Supabase GoTrue health ping). Both must be reachable for the
  // backend to serve authenticated requests.
  try {
    await Promise.all([pool.query('SELECT 1'), redis.ping()]);
    res.json({
      status: 'ready',
      service: 'backend',
      postgres: 'reachable',
      redis: 'reachable',
    });
  } catch (err) {
    res.status(503).json({
      status: 'not ready',
      reason: 'database or redis unreachable',
      detail: err instanceof Error ? err.message : String(err),
    });
  }
});

app.get('/', (_, res) => res.send('Hello world!'));
app.use('/api-docs', apiDocsHeaders, apiDocsRoutes);
app.use('/api/api-docs', apiDocsHeaders, apiDocsRoutes);
app.use('/auth', authRoutes);
app.use('/shifts', shiftRoutes);
app.use('/rosters', rosterRoutes);
app.use('/user', userRoutes);
app.use('/scheduler', schedulerRoutes);
app.use('/availabilities', availabilityRoutes);
app.use('/templates', templatesRoutes);
app.use('/bids', bidsRoutes);
app.use('/billing', billingRoutes);
app.use('/hr', hrRoutes);
// Monitor is off unless explicitly enabled. It is blocked on Privacy Act and
// Surveillance Devices Act sign-off, and its agent consent endpoint takes a
// profile and company from an unauthenticated body -- with billing off, its
// only other check, anyone could record "consent" for any staff member and
// receive an ingest token. Unmounted, every /monitor path is an ordinary 404.
const monitorEnabled = process.env.MONITOR_ENABLED === 'true';
if (monitorEnabled) app.use('/monitor', monitorRoutes);
app.use('/api-keys', apiKeyRoutes);
app.use('/settings', settingsRoutes);
app.use('/getting-started', gettingStartedRoutes);
app.use('/roster-week', rosterWeekRoutes);
app.use('/calendar', calendarRoutes);
app.use('/audit', auditRoutes);
app.use('/notifications', notificationRoutes);
app.use('/analytics', analyticsRoutes);
app.use('/timecards', timecardRoutes);

// Also mount under /api prefix for Vercel serverless deployment
app.use('/api/auth', authRoutes);
app.use('/api/shifts', shiftRoutes);
app.use('/api/rosters', rosterRoutes);
app.use('/api/user', userRoutes);
app.use('/api/scheduler', schedulerRoutes);
app.use('/api/availabilities', availabilityRoutes);
app.use('/api/templates', templatesRoutes);
app.use('/api/bids', bidsRoutes);
app.use('/api/billing', billingRoutes);
app.use('/api/hr', hrRoutes);
if (monitorEnabled) app.use('/api/monitor', monitorRoutes);
app.use('/api/api-keys', apiKeyRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/getting-started', gettingStartedRoutes);
app.use('/api/roster-week', rosterWeekRoutes);
app.use('/api/calendar', calendarRoutes);
app.use('/api/audit', auditRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/timecards', timecardRoutes);

// --- Terminal handlers. Nothing may be mounted after these. ---
app.use(notFoundHandler);
app.use(errorHandler);

// Only listen when running locally (not on Vercel)
if (!process.env.VERCEL) {
  loadRequiredEnv(); // fail fast on missing config in container/standalone boot
  // Bring the schema up to date before accepting traffic. A migration failure
  // is fatal: serving requests against a half-built schema produces the
  // "column does not exist" errors this is here to prevent.
  runMigrations()
    .then(() => {
      app.listen(port, () => logger.info({ port }, 'server listening'));
      startAuditRetention();
      registerNotificationListener();
      startNotificationRetention();
    })
    .catch((err: unknown) => {
      logger.fatal({ err }, 'schema sync failed, refusing to start');
      process.exit(1);
    });
}

export default app;
