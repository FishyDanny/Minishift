import { createHash, randomBytes } from 'crypto';
import { pool, redis } from '../utils/database';
import { destroyUserSessions, hashPassword } from '../utils/auth';
import { badRequest } from '../utils/errors';
import { EmailService } from './email.service';
import { appUrl, passwordResetEmail } from './email-templates';
import {
  isStrongPassword,
  PASSWORD_RESET_TTL_MINUTES,
  PASSWORD_RULE_MESSAGE,
} from '../../../shared/types/password';

/**
 * Forgot-password and reset (#74).
 *
 * A reset token is 32 random bytes, sent only in the email link. Redis holds
 * the SHA-256 of it, never the token itself, with a TTL, so a Redis dump or a
 * log of keys cannot be replayed. Redeeming it is an atomic GETDEL, so two
 * requests racing with the same link cannot both succeed. Each user has at
 * most one live token: asking again revokes the previous link.
 *
 * Delivery goes through EmailService, which only logs until a provider is
 * configured (#73). Until then a reset link reaches nobody in production.
 */

const TTL_SECONDS = PASSWORD_RESET_TTL_MINUTES * 60;
const tokenKey = (hash: string) => `pwreset:${hash}`;
const userKey = (profileId: string) => `pwreset-user:${profileId}`;

export const hashToken = (token: string): string =>
  createHash('sha256').update(token).digest('hex');

export const INVALID_RESET_LINK =
  'This reset link is invalid or has expired. Ask for a new one.';

interface ResetProfile {
  id: string;
  email: string;
  first_name: string;
  is_sample: boolean;
}

export class PasswordResetService {
  /**
   * Start a reset for this address. Resolves the same way whether or not an
   * account exists, so the endpoint cannot be used to find out who has one.
   * Returns the token only so tests can redeem it; the controller discards it.
   */
  static async request(emailInput: unknown): Promise<string | null> {
    if (typeof emailInput !== 'string' || emailInput.trim() === '') {
      return null;
    }
    const email = emailInput.trim();
    const { rows } = await pool.query<ResetProfile>(
      `SELECT id, email, first_name, COALESCE(is_sample, false) AS is_sample
       FROM profiles WHERE email = $1`,
      [email],
    );
    const profile = rows[0];
    if (!profile || profile.is_sample) return null;

    const token = randomBytes(32).toString('base64url');
    const hash = hashToken(token);

    // One live link per person: drop the previous one before storing this.
    const previous = await redis.get(userKey(profile.id));
    if (previous) await redis.del(tokenKey(previous));
    await redis.set(tokenKey(hash), profile.id, 'EX', TTL_SECONDS);
    await redis.set(userKey(profile.id), hash, 'EX', TTL_SECONDS);

    const resetUrl = `${appUrl()}/reset-password?token=${encodeURIComponent(token)}`;
    await EmailService.send({
      kind: 'password_reset',
      to: profile.email,
      ...passwordResetEmail({
        firstName: profile.first_name,
        resetUrl,
        expiresInMinutes: PASSWORD_RESET_TTL_MINUTES,
      }),
    });
    return token;
  }

  /**
   * Set a new password with a reset token, then sign the person out of every
   * session they had. The password rule is checked before the token is
   * consumed, so a too-weak password does not burn the link.
   */
  static async reset(tokenInput: unknown, passwordInput: unknown) {
    if (typeof tokenInput !== 'string' || tokenInput.trim() === '') {
      throw badRequest(INVALID_RESET_LINK);
    }
    if (!isStrongPassword(passwordInput)) {
      throw badRequest(PASSWORD_RULE_MESSAGE);
    }
    const hash = hashToken(tokenInput.trim());
    const profileId = await redis.getdel(tokenKey(hash));
    if (!profileId) throw badRequest(INVALID_RESET_LINK);
    await redis.del(userKey(profileId));

    const passwordHash = await hashPassword(passwordInput);
    const { rowCount } = await pool.query(
      'UPDATE profiles SET password_hash = $1 WHERE id = $2',
      [passwordHash, profileId],
    );
    if (!rowCount) throw badRequest(INVALID_RESET_LINK);

    const sessionsEnded = await destroyUserSessions(profileId);
    return { profileId, sessionsEnded };
  }
}
