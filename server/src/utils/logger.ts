import pino, { type Logger } from 'pino';

/**
 * Structured JSON logging. One line per event, machine-readable, so a hosted
 * log search can filter by requestId when a customer reports something.
 *
 * Pretty-printing is deliberately absent: it needs a transport dependency and
 * a worker thread, and `docker compose logs | jq` covers local reading.
 */

function resolveLevel(): string {
  if (process.env.LOG_LEVEL) return process.env.LOG_LEVEL;
  return process.env.NODE_ENV === 'production' ? 'info' : 'debug';
}

export const logger: Logger = pino({
  level: resolveLevel(),
  // Jest output stays readable, and no test asserts on log lines.
  enabled: process.env.NODE_ENV !== 'test',
  base: { service: 'minishift-backend' },
  formatters: {
    // Default pino emits a numeric level; a string reads better in a log
    // search and costs nothing.
    level: (label: string) => ({ level: label }),
  },
  // Belt and braces. The request serializer in logging.middleware.ts already
  // drops headers entirely, so nothing here should ever match on an access
  // log line -- but a future serializer change must not silently start
  // shipping credentials to a log aggregator, which is a copy of production
  // data held by a third party.
  redact: {
    paths: [
      'req.headers.authorization',
      'req.headers.cookie',
      'req.headers["x-agent-token"]',
      'req.headers["stripe-signature"]',
      'req.body.password',
      'req.body.newPassword',
      'req.body.currentPassword',
      // A password reset token is a credential until it is redeemed (#74).
      'req.body.token',
      'res.headers["set-cookie"]',
    ],
    remove: true,
  },
});
