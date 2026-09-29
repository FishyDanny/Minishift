import { logger } from '../utils/logger';

/**
 * Outbound email, behind a transport that is switched off by default.
 *
 * Minishift has no email provider or sending domain yet (#73; both need the
 * owner). Everything that should send a message -- a roster going out, a
 * password reset link, an invite code -- still builds it and hands it to this
 * service, so the day a provider is chosen only the transport changes.
 *
 * Transports, chosen by EMAIL_TRANSPORT:
 *   - `log` (the default): nothing leaves the machine. Each message is logged
 *     as a single line naming its kind and a masked recipient. Outside
 *     production the text body is logged too, so a developer can follow a
 *     reset link locally. In production the body never reaches the log,
 *     because a reset link is a credential and log storage is a copy of data.
 *   - `memory`: kept in an in-process outbox for tests.
 * Any other value fails at boot rather than silently dropping mail.
 */

/** What a message is for. Logged instead of the body in production. */
export type EmailKind = 'roster_published' | 'password_reset' | 'staff_invite';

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

export type EmailTransportName = 'log' | 'memory';

export interface EmailTransport {
  readonly name: EmailTransportName;
  /** Whether messages reach a real inbox. Neither built-in transport does. */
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

export function createTransport(
  env: NodeJS.ProcessEnv = process.env,
): EmailTransport {
  const name = (env.EMAIL_TRANSPORT ?? 'log').trim().toLowerCase();
  if (name === '' || name === 'log') {
    return new LogOnlyTransport(env.NODE_ENV !== 'production');
  }
  if (name === 'memory') return new MemoryTransport();
  throw new Error(
    `EMAIL_TRANSPORT=${name} is not supported. Use "log" (the default) or ` +
      '"memory". A real provider has not been chosen yet (see #73).',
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
