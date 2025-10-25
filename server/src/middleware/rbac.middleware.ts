import { Request, Response, NextFunction } from 'express';

type Role = 'employee' | 'team_leader' | 'manager' | 'admin';

export function requireRole(...allowed: Role[]) {
	return (req: Request, res: Response, next: NextFunction) => {
		const role = req.user?.role as Role | undefined;
		if (!role || !allowed.includes(role)) {
			return res.status(403).json({ error: 'Forbidden' });
		}
		next();
	};
}
