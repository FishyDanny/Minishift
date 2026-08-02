import { Response, NextFunction } from 'express';
import { Role } from '../../../shared/types/user.types';
import { AuthRequest } from '../types/auth-request';

export function requireRole(...allowed: Role[]) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    // Session auth: check req.user.role
    if (req.user) {
      const role = req.user.role as Role | undefined;
      if (!role || !allowed.includes(role)) {
        return res.status(403).json({ error: 'Forbidden' });
      }
      return next();
    }

    // API key auth: check req.apiKey.scopeRole
    if (req.apiKey) {
      // null scopeRole = full company access (equivalent to admin)
      if (req.apiKey.scopeRole === null) {
        return next();
      }
      const scopeRole = req.apiKey.scopeRole as Role | undefined;
      if (!scopeRole || !allowed.includes(scopeRole)) {
        return res.status(403).json({ error: 'Forbidden' });
      }
      return next();
    }

    return res.status(401).json({ error: 'Unauthorized' });
  };
}
