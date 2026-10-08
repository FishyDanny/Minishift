import pinoHttp from 'pino-http';
import { randomUUID } from 'node:crypto';
import type { Request, RequestHandler } from 'express';
import { logger } from '../utils/logger';
import { REQUEST_ID_HEADER } from '../../../shared/types/error.types';
import { redactUrl } from '../utils/redact';

/**
 * pino-http declares `req.id` as its own `ReqId` union (string | number |
 * object) rather than a string, and leaves it unset on any request that did
 * not pass through the logger -- which includes every hand-built app in the
 * test suites. Normalise both cases here so callers get a plain string.
 */
export function requestIdOf(req: Request): string {
  const id: unknown = (req as Request & { id?: unknown }).id;
  if (typeof id === 'string' && id.length > 0) return id;
  if (typeof id === 'number') return String(id);
  return 'unknown';
}

const HEALTH_PATHS = new Set(['/health', '/readyz']);

/** The fields of a request that pino-http reads. */
interface LoggedRequest {
  id?: unknown;
  method?: string;
  url?: string;
  remoteAddress?: string;
}

/**
 * What an access log line says about a request. The URL goes through
 * redactUrl: a calendar feed URL carries its secret in the path.
 */
export const serialiseRequest = (req: LoggedRequest) => ({
  id: req.id,
  method: req.method,
  url: redactUrl(req.url ?? ''),
  remoteAddress: req.remoteAddress,
});

export const httpLogger: RequestHandler = pinoHttp({
  logger,
  genReqId: (req, res) => {
    // Honour an id the proxy or client already set so a single trace survives
    // the hop; mint one otherwise. Either way it goes back on the response so
    // a customer can quote it.
    const inbound = req.headers[REQUEST_ID_HEADER];
    const id =
      typeof inbound === 'string' && inbound.length > 0
        ? inbound
        : randomUUID();
    res.setHeader(REQUEST_ID_HEADER, id);
    return id;
  },
  customLogLevel: (_req, res, err) => {
    if (err || res.statusCode >= 500) return 'error';
    if (res.statusCode >= 400) return 'warn';
    return 'info';
  },
  // pino-http's default serializers attach every request and response header
  // to the line. In practice that is ~1.5KB per request, most of it the same
  // CSP string repeated, which buries the fields anyone actually greps for and
  // costs real money at a hosted log provider. Keep what identifies the
  // request and drop the rest.
  serializers: {
    req: serialiseRequest,
    res: (res) => ({ statusCode: res.statusCode }),
  },
  autoLogging: {
    // Container health probes run every few seconds and would otherwise be
    // most of the log volume.
    ignore: (req) => HEALTH_PATHS.has((req.url ?? '').split('?')[0]),
  },
});
