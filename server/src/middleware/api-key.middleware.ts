import { Request, Response, NextFunction } from 'express';
import {
  validateApiKey,
  ApiKeyAuthError,
} from '../services/api-key.service';
import type { ApiKeyAuth } from '../../../shared/types/api-key.types';

/**
 * Augment Express Request with the API key context set by requireApiKey.
 */
declare module 'express-serve-static-core' {
  interface Request {
    apiKey?: ApiKeyAuth;
  }
}

/**
 * API key authentication middleware. Extracts an msk_... token from the
 * Authorization: Bearer header, validates it against the api_keys table,
 * and attaches req.apiKey (ApiKeyAuth). No Redis session or cookie needed.
 *
 * This is the headless/agent equivalent of requireAuth — use requireApiAuth
 * (unified-auth.middleware.ts) to accept either session cookies or API keys.
 */
export async function requireApiKey(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized: Missing token' });
    return;
  }

  const token = header.slice(7);

  // Only handle msk_ tokens — let session JWTs pass through to requireAuth
  if (!token.startsWith('msk_')) {
    res.status(401).json({ error: 'Unauthorized: Missing token' });
    return;
  }

  try {
    const apiKey = await validateApiKey(token);
    req.apiKey = apiKey;
    next();
  } catch (err) {
    if (err instanceof ApiKeyAuthError) {
      res.status(401).json({ error: err.message });
      return;
    }
    res.status(500).json({ error: 'API key validation failed' });
  }
}
