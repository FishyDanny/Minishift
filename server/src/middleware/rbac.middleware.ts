import { Request, Response, NextFunction } from 'express';
import { Role } from '../../../shared/types/user.types';
import { AuthRequest } from '../types/auth-request';

export function requireRole(...allowed: Role[]) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    const role = req.user?.role as Role | undefined;
    if (!role || !allowed.includes(role)) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    next();
  };
}
