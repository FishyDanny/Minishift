// server/src/middleware/auth.middleware.ts
import { Request, Response, NextFunction } from 'express';
import { AuthRequest } from '../types/auth-request';
import { supabase } from '../utils/database';
import { Employee } from '../../../shared/types/user.types';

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
    // validate access token and get auth user
    const { data: authData, error: authErr } =
      await supabase.auth.getUser(token);
    if (authErr || !authData?.user) {
      return res.status(401).json({ error: 'Unauthorized: Invalid token' });
    }

    // fetch full profile
    const { data: profile, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', authData.user.id)
      .single();

    if (error || !profile) {
      return res.status(401).json({ error: 'Unauthorized: Profile not found' });
    }

    req.user = profile as Employee;
    next();
  } catch (error) {
    return res
      .status(500)
      .json({ success: false, error: (error as Error).message });
  }
}
