import type { Request, Response, NextFunction, RequestHandler } from 'express';
import { AppError } from '../utils/errors';
import { logger } from '../utils/logger';
import { redactUrl } from '../utils/redact';
import { requestIdOf } from './logging.middleware';
import type { ApiErrorBody } from '../../../shared/types/error.types';

/**
 * Express 4 does not catch a rejected promise from a route handler: the
 * request hangs until the client gives up, and nothing is logged. Every async
 * handler needs its rejection routed to `next` for the error handler below to
 * ever run.
 *
 * Generic over the request type so controllers taking `AuthRequest` wrap
 * without loosening their signature to `Request`.
 */
export function asyncHandler<Req extends Request = Request>(
  fn: (req: Req, res: Response, next: NextFunction) => Promise<unknown>,
): RequestHandler {
  return (req, res, next) => {
    void Promise.resolve(fn(req as Req, res, next)).catch(next);
  };
}

function messageOf(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (typeof err === 'string') return err;
  return 'An unexpected error occurred';
}

/** JSON 404 for an unrouted path, instead of Express's HTML default. */
export function notFoundHandler(req: Request, res: Response): void {
  const body: ApiErrorBody = {
    success: false,
    error: `Cannot ${req.method} ${req.path}`,
    requestId: requestIdOf(req),
  };
  res.status(404).json(body);
}

/**
 * Terminal error handler. Must keep four parameters -- Express identifies
 * error middleware by arity, and a three-parameter version is silently
 * registered as ordinary middleware and never fires.
 *
 * This does not change any existing controller's response shape. Controllers
 * that already return `{ error }` or `{ success, data }` still do; this is the
 * safety net for what would otherwise have reached Express's default handler
 * and leaked a stack trace.
 */
export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const requestId = requestIdOf(req);
  const status = err instanceof AppError ? err.statusCode : 500;

  logger.error(
    {
      err,
      requestId,
      method: req.method,
      url: redactUrl(req.originalUrl),
      status,
      companyId: (req as Request & { user?: { company_id?: string } }).user
        ?.company_id,
    },
    'request failed',
  );

  // A partially-written response cannot be turned into an error body; hand it
  // back so Express can abort the connection.
  if (res.headersSent) {
    next(err);
    return;
  }

  // Withhold the message for anything we did not deliberately raise, but only
  // in production -- locally the message is the whole point.
  const isProduction = process.env.NODE_ENV === 'production';
  const exposeMessage = err instanceof AppError ? err.expose : false;
  const showDetail = exposeMessage || !isProduction;

  const body: ApiErrorBody = {
    success: false,
    error: showDetail ? messageOf(err) : 'Internal server error',
    requestId,
  };

  if (showDetail && err instanceof AppError && err.details !== undefined) {
    body.details = err.details;
  }

  // The stack is never in the body, in any environment. It is in the log line.
  res.status(status).json(body);
}
