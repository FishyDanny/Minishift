import type { EmailContent } from './email.service';

/**
 * The words in every email Minishift sends, as typed builders.
 *
 * Plain text on purpose: no HTML to sanitise, nothing that renders differently
 * in each mail client, and it reads fine on a phone lock screen.
 */

/** Where links in emails point. APP_URL is the public origin of the client. */
export function appUrl(env: NodeJS.ProcessEnv = process.env): string {
  const raw = env.APP_URL || env.CORS_ORIGIN || 'http://localhost:3000';
  return raw.replace(/\/+$/, '');
}

export interface RosterNoticeShift {
  /** e.g. "Mon 5 Oct" on the venue's calendar. */
  day: string;
  /** e.g. "06:00". */
  start: string;
  end: string;
}

export interface RosterPublishedEmailParams {
  firstName: string;
  venueName: string;
  /** e.g. "Mon 5 Oct". */
  weekLabel: string;
  shifts: readonly RosterNoticeShift[];
  appUrl: string;
}

export function rosterPublishedEmail(
  p: RosterPublishedEmailParams,
): EmailContent {
  const count = p.shifts.length === 1 ? '1 shift' : `${p.shifts.length} shifts`;
  const lines = p.shifts.map((s) => `  ${s.day}  ${s.start} to ${s.end}`);
  return {
    subject: `${p.venueName}: your shifts for the week of ${p.weekLabel}`,
    text: [
      `Hi ${p.firstName},`,
      '',
      `${p.venueName} has published the roster for the week of ${p.weekLabel}. You have ${count}:`,
      '',
      ...lines,
      '',
      `Times are local to the venue. See the full roster, swap a shift or update your availability at ${p.appUrl}/dashboard`,
      '',
      'Minishift',
    ].join('\n'),
  };
}

export interface NotificationEmailParams {
  firstName: string;
  venueName: string;
  title: string;
  /** About the recipient's own shift, trade or bid, and no one else's. */
  body: string;
  appUrl: string;
  /** An in-app path such as /shift-trading, or null for the dashboard. */
  link: string | null;
}

export function notificationEmail(p: NotificationEmailParams): EmailContent {
  return {
    subject: `${p.venueName}: ${p.title}`,
    text: [
      `Hi ${p.firstName},`,
      '',
      p.body,
      '',
      `Open Minishift: ${p.appUrl}${p.link ?? '/dashboard'}`,
      '',
      'You get a message like this when something changes about your own shifts, trades or bids.',
      '',
      'Minishift',
    ].join('\n'),
  };
}

export interface PasswordResetEmailParams {
  firstName: string;
  resetUrl: string;
  expiresInMinutes: number;
}

export function passwordResetEmail(p: PasswordResetEmailParams): EmailContent {
  return {
    subject: 'Reset your Minishift password',
    text: [
      `Hi ${p.firstName},`,
      '',
      'Someone asked to reset the password for this Minishift account. If that was you, choose a new password here:',
      '',
      `  ${p.resetUrl}`,
      '',
      `The link works once and expires in ${p.expiresInMinutes} minutes. Resetting signs you out everywhere else.`,
      '',
      'If you did not ask for this, ignore this email. Your password has not changed.',
      '',
      'Minishift',
    ].join('\n'),
  };
}

export interface StaffInviteEmailParams {
  venueName: string;
  inviterName: string;
  code: string;
  /** Readable role, e.g. "team leader". */
  roleLabel: string;
  registerUrl: string;
  /** e.g. "Thu 1 Oct, 21:15". */
  expiresLabel: string;
}

export function staffInviteEmail(p: StaffInviteEmailParams): EmailContent {
  return {
    subject: `${p.inviterName} invited you to ${p.venueName} on Minishift`,
    text: [
      'Hi,',
      '',
      `${p.inviterName} has invited you to join ${p.venueName} on Minishift as a ${p.roleLabel}, so you can see your shifts and enter your availability.`,
      '',
      'Create your account here:',
      '',
      `  ${p.registerUrl}`,
      '',
      `Or enter this code when you register: ${p.code}`,
      '',
      `The code works once and expires ${p.expiresLabel}.`,
      '',
      'Minishift',
    ].join('\n'),
  };
}
