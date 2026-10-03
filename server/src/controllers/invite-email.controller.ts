import { Response } from 'express';
import { AuthRequest } from '../types/auth-request';
import { AuthService } from '../services/auth.service';
import { EmailService } from '../services/email.service';
import { appUrl, staffInviteEmail } from '../services/email-templates';
import { getVenueName } from '../data-access/roster-notice.repository';
import { getCompanySettings } from '../data-access/settings.repository';
import { badRequest } from '../utils/errors';
import { Role } from '../../../shared/types/user.types';
import type { InviteEmailResult } from '../../../shared/types/invite.types';

const INVITABLE: readonly Role[] = [
  Role.Employee,
  Role.TeamLeader,
  Role.Manager,
  Role.Admin,
];

const ROLE_LABEL: Record<Role, string> = {
  [Role.Employee]: 'team member',
  [Role.TeamLeader]: 'team leader',
  [Role.Manager]: 'manager',
  [Role.Admin]: 'admin',
};

// A local part, then dot-separated domain labels that cannot hold a dot
// themselves. The earlier /^[^\s@]+@[^\s@]+\.[^\s@]+$/ let both sides of the
// dot match dots, so a long run of "." took quadratic time to reject (CodeQL
// js/polynomial-redos). This one has a single way to match any input.
const EMAIL_SHAPE = /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/;
// RFC 5321's limit on a forward path; anything longer is not a real address.
const EMAIL_MAX_LENGTH = 254;

/** "Thu 1 Oct, 21:15" on the venue's clock. */
const expiresLabel = (expiresAt: Date, timeZone: string): string =>
  new Intl.DateTimeFormat('en-AU', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone,
  }).format(expiresAt);

/**
 * Generate an invite code and email it to the person (#73).
 *
 * The code is made for the signed-in owner's company, exactly as
 * /generate-code makes it, and the email carries a sign-up link with the code
 * filled in. The code is also returned, because until an email provider is
 * configured the message is only logged and the owner still has to share it.
 */
export async function sendInviteEmail(req: AuthRequest, res: Response) {
  const user = req.user;
  if (!user?.id || !user.company_id)
    throw badRequest('No company on this account');

  const email =
    typeof req.body?.email === 'string' ? req.body.email.trim() : '';
  const role = req.body?.role as Role;
  if (email.length > EMAIL_MAX_LENGTH || !EMAIL_SHAPE.test(email))
    throw badRequest('Enter a valid email address.');
  if (!INVITABLE.includes(role))
    throw badRequest('Choose a role to invite them as.');

  const { code, expiresAt } = await AuthService.generateInviteCode(
    user.id,
    role,
  );
  const [venueName, settings] = await Promise.all([
    getVenueName(user.company_id),
    getCompanySettings(user.company_id),
  ]);
  const inviter =
    `${user.first_name ?? ''} ${user.last_name ?? ''}`.trim() || venueName;

  const sent = await EmailService.send({
    kind: 'staff_invite',
    to: email,
    ...staffInviteEmail({
      venueName,
      inviterName: inviter,
      code,
      roleLabel: ROLE_LABEL[role],
      registerUrl: `${appUrl()}/register?code=${encodeURIComponent(code)}`,
      expiresLabel: expiresLabel(new Date(expiresAt), settings.timezone),
    }),
  });

  const result: InviteEmailResult = {
    code,
    expiresAt: new Date(expiresAt).toISOString(),
    emailed: sent.delivered,
    emailEnabled: EmailService.enabled(),
  };
  return res.status(201).json(result);
}
