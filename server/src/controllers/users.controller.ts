import { Request, Response } from 'express';
import { UserService } from "../services/user.service";

export async function changeUserRole(req: Request, res: Response) {
  try {
  const user_id = req.params.id;
  const { new_role } = req.body;

  const updated_user = await UserService.changeUserRole(user_id, new_role)
  return res.status(200).json({
    success: true,
    data: updated_user,
    message: "User role updated successfully",
  });
  } catch (error: any) {
  
    return res.status(500).json({
      success: false,
      message: "Failed to update user role",
      error: error.message,
    });
  }
}