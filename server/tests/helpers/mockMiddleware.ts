import { Request, Response, NextFunction } from 'express';
import { mockData } from './mockDatabase';
import { Employee } from '../../../shared/types/user.types';

export const mockRequireAuth = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  // Get employee ID from test header
  const employeeId = req.headers['x-employee-id'] as string;

  if (!employeeId) {
    return res.status(401).json({ error: 'Unauthorized: Missing token' });
  }

  // Look up user in mock database
  const user = mockData.profiles.get(employeeId);

  if (!user) {
    return res.status(401).json({ error: 'Unauthorized: Profile not found' });
  }

  req.user = user as Employee;
  next();
};

export const mockRequireRole = (...allowed: string[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const role = req.user?.role as string | undefined;
    if (!role || !allowed.includes(role)) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    next();
  };
};
