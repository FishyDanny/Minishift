/**
 * The shape the central error handler emits. Existing controllers keep their
 * own response shapes; this is what an *unhandled* failure looks like, and it
 * is the only response guaranteed to carry a request id.
 */
export interface ApiErrorBody {
  success: false;
  /** Human-readable. Replaced with a generic string in production for 5xx. */
  error: string;
  /** Correlates the response with the server log line. Safe to quote in a support ticket. */
  requestId: string;
  /** Field-level or contextual detail. Only ever set for errors we chose to expose. */
  details?: unknown;
}

/** Header carrying the correlation id, both inbound and on every response. */
export const REQUEST_ID_HEADER = 'x-request-id';
