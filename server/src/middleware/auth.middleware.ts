// server/src/middleware/auth.middleware.ts
import { Request, Response, NextFunction } from 'express';
import { supabase } from '../utils/database';
import { User } from '../models/user.model';

export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const employee_id = req.headers['x-employee-id'];

  if (!employee_id || typeof employee_id !== 'string') {
    return res
      .status(401)
      .json({ error: 'Unauthorized: Employee ID header missing or invalid' });
  }

  try {
    // Fetch the full user from database
    const { data: user, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', employee_id)
      .single();

    if (error || !user) {
      return res
        .status(401)
        .json({ error: 'Unauthorized: Invalid employee ID' });
    }

    req.user = user as User;
    next();
  } catch (error) {
    return res
      .status(500)
      .json({ success: false, error: (error as Error).message });
  }
}
