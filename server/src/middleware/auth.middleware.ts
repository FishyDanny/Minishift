import { Response, NextFunction } from 'express';
import { AuthRequest } from '../types/auth-request';
import { Employee } from '../../../shared/types/user.types';
import { pool } from '../utils/database';
import {
  verifyAccessToken,
  sessionExists,
} from '../utils/auth';

export async function requireAuth(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) {
  // prefer HttpOnly cookie set by server after login - allow Authorization: Bearer <token> fallback
  const bearer = req.headers.authorization?.split(' ')[1];
  const token =
    // eslint-disable-next-line
    (req as any).cookies?.['sb-access-token'] ||
    (typeof bearer === 'string' ? bearer : undefined);

  if (!token) {
    return res.status(401).json({ error: 'Unauthorized: Missing token' });
  }

  try {
    // Verify the access token locally (no GoTrue round-trip).
    const payload = verifyAccessToken(token);
    if (!payload?.sub) {
      return res.status(401).json({ error: 'Unauthorized: Invalid token' });
    }

    // Confirm the session is still alive in Redis (not revoked).
    const valid = await sessionExists(payload.jti);
    if (!valid) {
      return res
        .status(401)
        .json({ error: 'Unauthorized: Session expired or revoked' });
    }

    // Fetch full profile row (password_hash excluded).
    const { rows } = await pool.query(
      `SELECT id, email, first_name, last_name, role, employment_type,
              company_id, created_at
       FROM profiles WHERE id = $1`,
      [payload.sub],
    );

    if (rows.length === 0) {
      return res
        .status(401)
        .json({ error: 'Unauthorized: Profile not found' });
    }

    req.user = rows[0] as Employee;
    next();
  } catch (error) {
    // jwt.verify throws on malformed/expired tokens — treat as 401.
    return res.status(401).json({
      success: false,
      error: 'Unauthorized: Invalid token',
    });
  }
}