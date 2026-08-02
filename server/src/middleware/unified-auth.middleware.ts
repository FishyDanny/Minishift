import { Response, NextFunction } from 'express';
import { AuthRequest } from '../types/auth-request';
import { requireAuth } from './auth.middleware';
import { requireApiKey } from './api-key.middleware';

/**
 * Unified authentication middleware that accepts either:
 * 1. A session JWT (HttpOnly cookie or Bearer header) — delegates to requireAuth
 * 2. An API key (Bearer msk_...) — delegates to requireApiKey
 *
 * On success, attaches either req.user (Employee) or req.apiKey (ApiKeyAuth).
 * Use this in place of requireAuth on all routes that should support both
 * browser-based and headless/agent access.
 */
export async function requireApiAuth(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const header = req.headers.authorization;

  // If the Authorization header starts with "msk_", it's an API key
  if (header && header.startsWith('Bearer msk_')) {
    await requireApiKey(req, res, next);
    return;
  }

  // Otherwise, delegate to the existing session-auth middleware
  await requireAuth(req, res, next);
}
