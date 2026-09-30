import { Response } from 'express';
import { AuthRequest } from '../types/auth-request';
import { UserService } from '../services/user.service';
import { Role } from '../../../shared/types/user.types';
import { inCompany } from '../data-access/tenancy.repository';
import { actorOf, requireCompany, respondNotFound } from '../utils/tenant';

const ROLES: ReadonlySet<string> = new Set(Object.values(Role));

export async function changeUserRole(req: AuthRequest, res: Response) {
  const companyId = requireCompany(req, res);
  if (!companyId) return;
  try {
    const user_id = req.params.id;
    const { role } = req.body;

    // The role is written straight to profiles.role, which every permission
    // check reads, so it has to be one the app knows.
    if (typeof role !== 'string' || !ROLES.has(role)) {
      return res.status(400).json({ success: false, message: 'Invalid role' });
    }
    if (!(await inCompany('profiles', user_id, companyId))) {
      return respondNotFound(res, 'User not found');
    }

    const updated_user = await UserService.changeUserRole(user_id, role);
    return res.status(200).json({
      success: true,
      data: updated_user,
      message: 'User role updated successfully',
    });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : 'An unexpected error occurred';

    return res.status(500).json({
      success: false,
      message: 'Failed to update user role',
      error: message,
    });
  }
}

/**
 * Everyone in the caller's company except the caller. A companyId or userId
 * in the query is ignored.
 */
export async function getEmployees(req: AuthRequest, res: Response) {
  const companyId = requireCompany(req, res);
  if (!companyId) return;
  try {
    const employees = await UserService.getEmployees(companyId, actorOf(req));

    return res.status(200).json(employees);
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : 'An unexpected error occurred';

    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve employees',
      error: message,
    });
  }
}
