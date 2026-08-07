/**
 * Turn an unknown thrown value into a string safe to render.
 *
 * Every call site used to read `err.response.data.error` and assign it
 * straight to a string. TypeScript accepts that because the response body is
 * typed, but the body is whatever actually arrived on the wire, and not
 * everything that answers a request is the API:
 *
 *   - Vercel's proxy returns `{ error: { code, message } }` on a 502.
 *   - Cloudflare and nginx return an HTML page, not JSON.
 *   - A dropped connection produces no response at all.
 *
 * Assigning an object to a variable React later renders throws error #31
 * ("Objects are not valid as a React child"), which trips the error boundary.
 * The screen a user sees when the backend is merely unreachable becomes
 * "Something went wrong", with no way back. That is the failure mode this
 * exists to prevent, and it matters most on the login page, where the error
 * boundary's "Back to dashboard" is offered to someone who is not signed in.
 */

/** Shape we probe for on a rejected request. Every field is unknown by design. */
interface ErrorLike {
  response?: {
    data?: unknown;
    status?: number;
  };
  message?: unknown;
  code?: unknown;
}

/** A nested error object, as returned by proxies and some frameworks. */
interface NestedMessage {
  message?: unknown;
  detail?: unknown;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/**
 * A usable string, or null. Rejects blank strings and HTML error pages -- a
 * gateway's full HTML document is worse than the fallback.
 */
function asDisplayableString(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (trimmed === '') return null;
  if (trimmed.startsWith('<')) return null;
  return trimmed;
}

/** Unwrap a candidate that may be a string or an object carrying one. */
function unwrap(candidate: unknown): string | null {
  const direct = asDisplayableString(candidate);
  if (direct) return direct;

  if (isRecord(candidate)) {
    const nested = candidate as NestedMessage;
    return (
      asDisplayableString(nested.message) ?? asDisplayableString(nested.detail)
    );
  }
  return null;
}

/**
 * Whether the failure is the backend being unreachable rather than the
 * backend saying no. A gateway status or a total absence of a response both
 * mean the request never got an answer from the app.
 */
function isUnreachable(
  status: number | undefined,
  hasResponse: boolean,
): boolean {
  if (!hasResponse) return true;
  return status === 502 || status === 503 || status === 504;
}

/**
 * Best available message for `err`, falling back to `fallback`.
 * Guaranteed to return a string, so the result is always safe to render.
 */
export function errorMessageFrom(err: unknown, fallback: string): string {
  if (!isRecord(err)) return fallback;

  const like = err as ErrorLike;
  const status =
    typeof like.response?.status === 'number'
      ? like.response.status
      : undefined;
  const hasResponse = like.response !== undefined && like.response !== null;

  // An unreachable backend gets a plain explanation. The proxy's own wording
  // ("An error occurred with your deployment") describes someone else's
  // infrastructure and means nothing to the person trying to sign in.
  if (isUnreachable(status, hasResponse)) {
    return 'Cannot reach the server. Check your connection and try again.';
  }

  const data = like.response?.data;

  const fromBody = asDisplayableString(data);
  if (fromBody) return fromBody;

  if (isRecord(data)) {
    // `detail` is FastAPI (the Python scheduler), `details` is the Express
    // error middleware's optional field, `message` is a bare framework throw.
    const candidates = [data.error, data.detail, data.details, data.message];
    for (const candidate of candidates) {
      const message = unwrap(candidate);
      if (message) return message;
    }
  }

  return asDisplayableString(like.message) ?? fallback;
}
