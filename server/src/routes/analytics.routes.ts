import { Router } from 'express';
import type { Response } from 'express';
import { requireAuth } from '../middleware/auth.middleware';
import { requireRole } from '../middleware/rbac.middleware';
import { requireActiveSubscription } from '../middleware/subscription.middleware';
import { asyncHandler } from '../middleware/error.middleware';
import { Role } from '../../../shared/types/user.types';
import type { AuthRequest } from '../types/auth-request';
import { AnalyticsService } from '../services/analytics.service';
import { badRequest } from '../utils/errors';

/**
 * The manager analytics dashboard (#8), read-only. Managers and the owner:
 * it shows every person's hours. The company comes from the session. Session
 * auth only, like /roster-week.
 */
const router = Router();

router.get(
  '/overview',
  requireAuth,
  requireActiveSubscription,
  requireRole(Role.Manager, Role.Admin),
  asyncHandler<AuthRequest>(async (req: AuthRequest, res: Response) => {
    const companyId = req.user?.company_id;
    if (!companyId) throw badRequest('No company on this account');
    const overview = await AnalyticsService.overview(
      companyId,
      req.query.weeks,
    );
    return res.status(200).json({ success: true, data: overview });
  }),
);

export default router;
