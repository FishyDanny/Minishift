import bcrypt from 'bcryptjs';
import jwt, { SignOptions } from 'jsonwebtoken';
import { randomBytes } from 'crypto';
import { redis } from './database';

const SESSION_TTL_SECONDS = 60 * 60 * 24; // 24h, mirrors the cookie maxAge

/**
 * Password hashing (bcryptjs — pure JS, no native build step in the
 * Alpine dev image). Replaces Supabase GoTrue's password handling.
 */
export const hashPassword = (plain: string): Promise<string> =>
  bcrypt.hash(plain, 10);

export const verifyPassword = (
  plain: string,
  hash: string,
): Promise<boolean> => bcrypt.compare(plain, hash);

/**
 * JWT helpers. The access token is a self-signed JWT carrying the
 * profile id as `sub` (which requireAuth uses to load the profile).
 * A per-session `jti` is stored in Redis so sessions can be revoked
 * (e.g. a future logout endpoint) and so we can distinguish "valid
 * signature but logged out" from "never logged in".
 */
export interface AccessTokenPayload {
  sub: string;
  email: string;
  role: string;
  jti: string;
}

const getJwtSecret = (): string => {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('JWT_SECRET is not configured');
  return secret;
};

export function issueAccessToken(profile: {
  id: string;
  email: string;
  role: string;
}): { token: string; jti: string } {
  const jti = randomBytes(16).toString('hex');
  const payload: AccessTokenPayload = {
    sub: profile.id,
    email: profile.email,
    role: profile.role,
    jti,
  };
  const signOptions: SignOptions = { expiresIn: SESSION_TTL_SECONDS };
  const token = jwt.sign(payload, getJwtSecret(), signOptions);
  return { token, jti };
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  return jwt.verify(token, getJwtSecret()) as AccessTokenPayload;
}

/**
 * Redis-backed session store. A session is alive iff its jti key exists.
 */
export async function createSession(userId: string, jti: string) {
  await redis.set(`session:${jti}`, userId, 'EX', SESSION_TTL_SECONDS);
}

export async function sessionExists(jti: string): Promise<boolean> {
  const result = await redis.exists(`session:${jti}`);
  return result === 1;
}

export async function destroySession(jti: string) {
  await redis.del(`session:${jti}`);
}