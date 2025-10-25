import { Request, Response } from 'express';
import { UserService } from '../services/user.service';

export async function changeUserRole(req: Request, res: Response) {
  try {
    const user_id = req.params.id;
    const { role } = req.body;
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

export async function getEmployees(req: Request, res: Response) {
  try {
    const { companyId, userId } = req.query;
    if (!companyId || !userId) {
      return res.status(400).json({
        success: false,
        message: 'Missing companyId or userId',
      });
    }
    const employees = await UserService.getEmployees(
      companyId as string,
      userId as string,
    );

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
