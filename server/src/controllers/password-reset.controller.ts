import { Request, Response } from 'express';
import { PasswordResetService } from '../services/password-reset.service';
import { PASSWORD_RESET_TTL_MINUTES } from '../../../shared/types/password';

/**
 * Always the same answer, whether or not the address has an account, so the
 * form cannot be used to test which emails are registered.
 */
export async function forgotPassword(req: Request, res: Response) {
  await PasswordResetService.request(req.body?.email);
  return res.json({
    success: true,
    message: `If that email has a Minishift account, a reset link is on its way. It works once and expires in ${PASSWORD_RESET_TTL_MINUTES} minutes.`,
  });
}

export async function resetPassword(req: Request, res: Response) {
  await PasswordResetService.reset(req.body?.token, req.body?.password);
  return res.json({
    success: true,
    message: 'Your password has been changed. Sign in with the new one.',
  });
}
