import { Request, Response } from 'express';
import { AuthRequest } from '../types/auth-request';
import { AuthService } from '../services/auth.service';
import { destroySession, verifyAccessToken } from '../utils/auth';
import { inCompany } from '../data-access/tenancy.repository';
import { companyOf, requireCompany, respondNotFound } from '../utils/tenant';

/**
 * Clear the session cookie and revoke the Redis session so the token cannot be
 * replayed. Always succeeds from the caller's point of view: a user asking to
 * sign out should end up signed out even if the token was already invalid.
 */
export async function logout(req: Request, res: Response) {
  try {
    const token = (req.cookies as Record<string, string> | undefined)?.[
      'sb-access-token'
    ];
    if (token) {
      try {
        const payload = verifyAccessToken(token);
        if (payload.jti) await destroySession(payload.jti);
      } catch {
        // Expired or malformed token — nothing to revoke.
      }
    }
  } finally {
    res.clearCookie('sb-access-token', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
    });
  }
  return res.json({ success: true });
}

export async function register(req: Request, res: Response) {
  try {
    const { email, password, firstName, lastName, companyName, inviteCode } =
      req.body;
    // validate that the user has entered all necessary inputs
    if (!email || !password || !firstName || !lastName) {
      return res.status(400).json({
        success: false,
        error: 'Email, password, first name, and last name are required.',
      });
    }

    if (!companyName && !inviteCode) {
      return res.status(400).json({
        success: false,
        error: 'You must provide either a company name or an invite code.',
      });
    }

    const result = await AuthService.register(
      email,
      password,
      firstName,
      lastName,
      companyName,
      inviteCode,
    );
    return res.json({
      message: 'Registration successful',
      ...result,
    });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : 'An unexpected error occurred';
    console.error('Registration error:', message);
    return res.status(400).json({
      success: false,
      error: message,
    });
  }
}

export async function login(req: Request, res: Response) {
  try {
    const { email, password } = req.body;
    const data = await AuthService.login(email, password);

    const accessToken = data.session?.access_token;
    if (accessToken) {
      res.cookie('sb-access-token', accessToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 1000 * 60 * 60 * 24, // 24 hours
      });
    }

    // return minimal info; token lives in HttpOnly cookie
    return res.json({ user: { id: data.user?.id, email: data.user?.email } });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : 'An unexpected error occurred';
    return res.status(401).json({
      success: false,
      error: message,
    });
  }
}

export async function getAssignableUsers(req: AuthRequest, res: Response) {
  // The caller's own staff; a companyId in the query is ignored.
  const companyId = requireCompany(req, res);
  if (!companyId) return;
  try {
    const { role, startTime, endTime } = req.query;

    const roles: string[] =
      role === 'team_leader'
        ? ['manager', 'team_leader']
        : ['manager', 'team_leader', 'employee'];

    const profile = await AuthService.getAssignableUsers(
      roles as string[],
      companyId,
      startTime as string,
      endTime as string,
    );
    res.status(200).json({ success: true, data: profile });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : 'An unexpected error occurred';
    res.status(400).json({ success: false, error: message });
  }
}

export async function generateInviteCode(req: AuthRequest, res: Response) {
  try {
    const { role } = req.body;
    const userId = req.user!.id;
    const data = await AuthService.generateInviteCode(userId, role);
    return res.json(data);
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : 'An unexpected error occurred';
    console.error('Code generation failed:', error);
    return res.status(400).json({
      success: false,
      error: message,
    });
  }
}

export async function getProfile(req: AuthRequest, res: Response) {
  try {
    // Check params (for GET), body (for POST), or fallback to authenticated user
    const userId = req.params.userId || req.body?.userId || req.user?.id;

    // The caller's own profile is how the client learns who is signed in, so
    // it never depends on a company. Anyone else's carries their name and
    // email, and is readable only within the caller's company.
    if (!userId) return respondNotFound(res, 'Profile not found');
    if (userId !== req.user?.id) {
      const companyId = companyOf(req);
      if (!companyId || !(await inCompany('profiles', userId, companyId))) {
        return respondNotFound(res, 'Profile not found');
      }
    }

    const profile = await AuthService.getProfile(userId as string);
    return res.json(profile);
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : 'An unexpected error occurred';
    return res.status(400).json({
      success: false,
      error: message,
    });
  }
}
