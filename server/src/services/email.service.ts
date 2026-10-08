import { logger } from '../utils/logger';

/**
 * Outbound email, behind a transport that is switched off by default.
 *
 * Everything that should send a message -- a roster going out, a password
 * reset link, an invite code -- builds it and hands it to this service, so
 * switching providers only changes the transport.
 *
 * Transports, chosen by EMAIL_TRANSPORT:
 *   - `log` (the default): nothing leaves the machine. Each message is logged
 *     as a single line naming its kind and a masked recipient. Outside
 *     production the text body is logged too, so a developer can follow a
 *     reset link locally. In production the body never reaches the log,
 *     because a reset link is a credential and log storage is a copy of data.
 *   - `memory`: kept in an in-process outbox for tests.
 *   - `resend`: the chosen provider (#73, decided 8 October 2026). Sends
 *     through Resend's HTTP API from EMAIL_FROM, a sender under a domain that
 *     is verified in Resend, with RESEND_API_KEY. See docs/DEPLOY.md §9.
 * Any other value fails at boot rather than silently dropping mail.
 */

/** What a message is for. Logged instead of the body in production. */
export type EmailKind =
  'roster_published' | 'password_reset' | 'staff_invite' | 'notification';

export interface EmailContent {
  subject: string;
  /** Plain text only. No HTML, so there is nothing to sanitise or render. */
  text: string;
}

export interface EmailMessage extends EmailContent {
  kind: EmailKind;
  to: string;
}

export interface EmailSendResult {
  /** True only when a transport handed the message to a real provider. */
  delivered: boolean;
  /** False when the address was skipped (sample staff, reserved domains). */
  accepted: boolean;
  transport: EmailTransportName;
}

export type EmailTransportName = 'log' | 'memory' | 'resend';

export interface EmailTransport {
  readonly name: EmailTransportName;
  /** Whether messages reach a real inbox. Only `resend` does. */
  readonly delivers: boolean;
  send(_message: EmailMessage): Promise<void>;
}

/** `sara@example.com` -> `s***@example.com`, so logs do not carry addresses. */
export function maskAddress(address: string): string {
  const at = address.lastIndexOf('@');
  if (at <= 0) return '***';
  return `${address[0]}***${address.slice(at)}`;
}

/**
 * Whether an address may be sent to at all. `.invalid` is reserved by
 * RFC 2606 as a name that can never resolve, and the sample week's staff use
 * `@sample.minishift.invalid` precisely so they never receive mail.
 */
export function isDeliverableAddress(address: string): boolean {
  const trimmed = address.trim().toLowerCase();
  const at = trimmed.lastIndexOf('@');
  if (at <= 0 || at === trimmed.length - 1) return false;
  const domain = trimmed.slice(at + 1);
  return domain !== 'invalid' && !domain.endsWith('.invalid');
}

export class LogOnlyTransport implements EmailTransport {
  readonly name = 'log' as const;
  readonly delivers = false;

  private readonly includeBody: boolean;

  constructor(includeBody: boolean) {
    this.includeBody = includeBody;
  }

  async send(message: EmailMessage): Promise<void> {
    const line = {
      email: {
        kind: message.kind,
        to: maskAddress(message.to),
        subject: message.subject,
        ...(this.includeBody ? { text: message.text } : {}),
      },
    };
    logger.info(line, 'email not sent: log-only transport');
  }
}

export class MemoryTransport implements EmailTransport {
  readonly name = 'memory' as const;
  readonly delivers = false;
  readonly outbox: EmailMessage[] = [];

  async send(message: EmailMessage): Promise<void> {
    this.outbox.push(message);
  }

  clear(): void {
    this.outbox.length = 0;
  }
}

/** Where Resend accepts a message. */
export const RESEND_API_URL = 'https://api.resend.com/emails';

/** The request body Resend expects; `reply_to` is Resend's own field name. */
interface ResendEmailRequest {
  from: string;
  to: string[];
  subject: string;
  text: string;
  reply_to?: string;
}

/** Resend's error body: `{ statusCode, name, message }`. */
interface ResendErrorBody {
  statusCode?: number;
  name?: string;
  message?: string;
}

/** The slice of a fetch response the transport reads. */
export interface ResendHttpResponse {
  ok: boolean;
  status: number;
  text(): Promise<string>;
}

export interface ResendHttpRequest {
  method: 'POST';
  headers: Record<string, string>;
  body: string;
  signal: AbortSignal;
}

/** The slice of fetch the transport uses, so a test can hand in a fake. */
export type ResendFetch = (
  _url: string,
  _init: ResendHttpRequest,
) => Promise<ResendHttpResponse>;

export interface ResendTransportOptions {
  apiKey: string;
  /**
   * The sender, e.g. `Minishift <minishift@campsitestudios.net>`. Resend
   * refuses a sender whose domain it has not verified, so this is checked
   * once at boot by sending nothing: a bad value shows on the first send.
   */
  from: string;
  /** Where replies go, if not to the sender. */
  replyTo?: string;
  fetchImpl?: ResendFetch;
  /** How long one API call may take before it is abandoned. */
  timeoutMs?: number;
}

/**
 * Only the provider's error *name* (`validation_error`, `missing_api_key`)
 * goes into the thrown error. Its free-text message can echo the recipient,
 * and the error ends up in the log, which never carries addresses.
 */
function describeResendError(body: string): string {
  try {
    const parsed = JSON.parse(body) as ResendErrorBody;
    if (parsed && typeof parsed.name === 'string') return parsed.name;
  } catch {
    // Not JSON: an HTML error page from a proxy, for example.
  }
  return 'unknown_error';
}

/** Sends through Resend's HTTP API. Nothing is retried; Resend queues. */
export class ResendTransport implements EmailTransport {
  readonly name = 'resend' as const;
  readonly delivers = true;

  private readonly apiKey: string;
  private readonly from: string;
  private readonly replyTo: string | undefined;
  private readonly fetchImpl: ResendFetch;
  private readonly timeoutMs: number;

  constructor(options: ResendTransportOptions) {
    const apiKey = options.apiKey.trim();
    const from = options.from.trim();
    if (!apiKey) throw new Error('ResendTransport needs an API key.');
    if (!from) throw new Error('ResendTransport needs a sender.');
    this.apiKey = apiKey;
    this.from = from;
    this.replyTo = options.replyTo?.trim() || undefined;
    this.fetchImpl = options.fetchImpl ?? ((url, init) => fetch(url, init));
    this.timeoutMs = options.timeoutMs ?? 10_000;
  }

  async send(message: EmailMessage): Promise<void> {
    const payload: ResendEmailRequest = {
      from: this.from,
      to: [message.to],
      subject: message.subject,
      text: message.text,
      ...(this.replyTo ? { reply_to: this.replyTo } : {}),
    };
    const response = await this.fetchImpl(RESEND_API_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(this.timeoutMs),
    });
    if (!response.ok) {
      const name = describeResendError(await response.text());
      throw new Error(
        `Resend refused the message: HTTP ${response.status} (${name}).`,
      );
    }
  }
}

export function createTransport(
  env: NodeJS.ProcessEnv = process.env,
): EmailTransport {
  const name = (env.EMAIL_TRANSPORT ?? 'log').trim().toLowerCase();
  if (name === '' || name === 'log') {
    return new LogOnlyTransport(env.NODE_ENV !== 'production');
  }
  if (name === 'memory') return new MemoryTransport();
  if (name === 'resend') {
    const apiKey = (env.RESEND_API_KEY ?? '').trim();
    const from = (env.EMAIL_FROM ?? '').trim();
    const missing = [
      ...(apiKey ? [] : ['RESEND_API_KEY']),
      ...(from ? [] : ['EMAIL_FROM']),
    ];
    if (missing.length > 0) {
      throw new Error(
        `EMAIL_TRANSPORT=resend needs ${missing.join(' and ')}. ` +
          'See docs/DEPLOY.md §9.',
      );
    }
    return new ResendTransport({ apiKey, from, replyTo: env.EMAIL_REPLY_TO });
  }
  throw new Error(
    `EMAIL_TRANSPORT=${name} is not supported. Use "log" (the default), ` +
      '"memory" or "resend".',
  );
}

let transport: EmailTransport | null = null;

const current = (): EmailTransport => (transport ??= createTransport());

export const EmailService = {
  /** Replace the transport (tests). Returns the one it replaced. */
  setTransport(next: EmailTransport): EmailTransport | null {
    const previous = transport;
    transport = next;
    return previous;
  },

  /** Whether sending actually reaches people. False until a provider exists. */
  enabled(): boolean {
    return current().delivers;
  },

  /**
   * Send one message. Never throws: every caller sends as a side effect of
   * something that has already succeeded (a publish, a reset request), and a
   * mail failure must not undo it or tell an anonymous caller anything.
   */
  async send(message: EmailMessage): Promise<EmailSendResult> {
    const t = current();
    if (!isDeliverableAddress(message.to)) {
      return { delivered: false, accepted: false, transport: t.name };
    }
    try {
      await t.send(message);
      return { delivered: t.delivers, accepted: true, transport: t.name };
    } catch (err) {
      logger.error(
        { err, email: { kind: message.kind, to: maskAddress(message.to) } },
        'email send failed',
      );
      return { delivered: false, accepted: false, transport: t.name };
    }
  },
};
