import { Response, NextFunction } from 'express';
import { AuthRequest } from '../types/auth-request';
import {
  createApiKey,
  listApiKeys,
  revokeApiKey,
} from '../services/api-key.service';

export async function handleCreateApiKey(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const companyId = req.user?.company_id;
    const userId = req.user?.id;

    if (!companyId || !userId) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const { label, scope_role, expires_at } = req.body;
    const result = await createApiKey(
      companyId,
      userId,
      label ?? null,
      scope_role ?? null,
      expires_at ?? null,
    );

    res.status(201).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}

export async function handleListApiKeys(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const companyId = req.user?.company_id;
    if (!companyId) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const result = await listApiKeys(companyId);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}

export async function handleRevokeApiKey(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const companyId = req.user?.company_id;
    if (!companyId) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const { id } = req.params;
    const revoked = await revokeApiKey(id, companyId);

    if (!revoked) {
      res.status(404).json({ error: 'API key not found' });
      return;
    }

    res.json({ success: true, data: { revoked: true } });
  } catch (error) {
    next(error);
  }
}
