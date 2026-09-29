import { pool } from '../utils/database';
import {
  hashPassword,
  verifyPassword,
  issueAccessToken,
  createSession,
} from '../utils/auth';
import { getAssignableUsers } from '../data-access/auth.repository';
import { OnboardingService } from './hr.service';
import { randomBytes } from 'crypto';

export class AuthService {
  static async register(
    email: string,
    password: string,
    firstName: string,
    lastName: string,
    companyName?: string,
    inviteCode?: string,
  ) {
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;
    if (!passwordRegex.test(password)) {
      throw new Error(
        'Password must be at least 8 characters long and include uppercase, lowercase, and a number.',
      );
    }

    let companyId: string | null = null;
    let role: string = '';

    const client = await pool.connect();
    try {
      if (companyName) {
        // creating new company — start a 14-day no-card trial (M1 billing).
        // plan/trial_ends_at are set inline so the trial is committed with the
        // company in the same transaction. See docs/PRICING.md §3.
        const company = await client.query(
          `INSERT INTO companies (name, plan, trial_ends_at, subscription_status)
           VALUES ($1, 'trial', NOW() + INTERVAL '14 days', 'trialing')
           RETURNING *`,
          [companyName],
        );
        companyId = company.rows[0].id;
        role = 'admin';
      } else if (inviteCode) {
        const codeRow = await client.query(
          `SELECT company_id, is_valid, expires_at, role
           FROM codes WHERE code = $1`,
          [inviteCode],
        );
        const code = codeRow.rows[0];
        if (
          codeRow.rows.length === 0 ||
          !code ||
          !code.is_valid ||
          (code.expires_at && new Date(code.expires_at) < new Date())
        ) {
          throw new Error('Invalid or expired code');
        }
        if (!code.role) throw new Error('Invite code missing role');

        companyId = code.company_id;
        role = code.role;
      } else {
        throw new Error('Must provide companyName or inviteCode');
      }

      const passwordHash = await hashPassword(password);

      // Create the profile (single identity table — supersedes the old
      // auth.users + handle_new_user() trigger flow).
      // The person creating the venue is its owner, not a casual (#124).
      // People joining by invite keep the column's default.
      const profile = await client.query(
        `INSERT INTO profiles
           (email, password_hash, first_name, last_name, role, company_id,
            employment_type)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING id`,
        [
          email,
          passwordHash,
          firstName,
          lastName,
          role,
          companyId,
          companyName ? 'full-time' : 'casual',
        ],
      );
      const userId = profile.rows[0].id;

      // Invalidate invite code
      if (inviteCode) {
        await client.query(
          `UPDATE codes SET is_valid = false, used_by = $1, used_at = NOW()
           WHERE code = $2`,
          [userId, inviteCode],
        );
        // M3: seed the onboarding checklist for a new join. Idempotent —
        // re-running for an existing profile returns the same tasks. See
        // docs/HR_MODULE.md (integration points). Fire-and-forget: a failure
        // here must not block signup; the checklist is regenerated on first
        // GET /hr/onboarding/:profileId anyway.
        try {
          await OnboardingService.generate(userId, companyId as string);
        } catch (err) {
          console.error('Onboarding seed failed (non-blocking):', err);
        }
      }

      return { userId, companyId, role };
    } finally {
      client.release();
    }
  }

  static async login(email: string, password: string) {
    const { rows } = await pool.query(
      `SELECT id, email, password_hash, role FROM profiles WHERE email = $1`,
      [email],
    );

    if (rows.length === 0) {
      throw new Error('Invalid email or password');
    }

    const profile = rows[0];
    const ok = await verifyPassword(password, profile.password_hash);
    if (!ok) {
      throw new Error('Invalid email or password');
    }

    // Issue a JWT and record a Redis session keyed by its jti.
    const { token, jti } = issueAccessToken({
      id: profile.id,
      email: profile.email,
      role: profile.role,
    });
    await createSession(profile.id, jti);

    return {
      user: { id: profile.id, email: profile.email },
      session: { access_token: token },
    };
  }

  static async getAssignableUsers(
    role: string[],
    companyId: string,
    startTime: string,
    endTime: string,
  ) {
    return await getAssignableUsers(
      role as string[],
      companyId as string,
      startTime as string,
      endTime as string,
    );
  }

  static async generateInviteCode(userId: string, role: string) {
    const profile = await pool.query(
      `SELECT id, role, company_id FROM profiles WHERE id = $1`,
      [userId],
    );

    if (profile.rows.length === 0) throw new Error('User not found');
    if (profile.rows[0].role !== 'admin')
      throw new Error('Only admins can generate codes');

    const code = randomBytes(4).toString('hex').toUpperCase();
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 24);

    const inserted = await pool.query(
      `INSERT INTO codes (code, company_id, expires_at, role)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [code, profile.rows[0].company_id, expiresAt.toISOString(), role],
    );

    return { code: inserted.rows[0].code, expiresAt };
  }

  static async getProfile(userId: string) {
    // Joins companies for the company_name field (replaces the old
    // PostgREST FK-embedded select 'company:companies!...'). Exclude
    // password_hash — it lives on profiles now (was in auth.users before)
    // and must never reach the client.
    const { rows } = await pool.query(
      `SELECT p.id, p.email, p.first_name, p.last_name, p.role,
              p.employment_type, p.company_id, p.created_at,
              c.name AS company_name
       FROM profiles p
       LEFT JOIN companies c ON p.company_id = c.id
       WHERE p.id = $1`,
      [userId],
    );

    if (rows.length === 0) throw new Error('Profile not found');

    // Match the old shape: flat profile + company_name, no nested company.
    return rows[0];
  }
}
