import { Router } from 'express';
import { requireAuth } from '../middleware/auth.middleware';
import { requireActiveSubscription } from '../middleware/subscription.middleware';
import { asyncHandler } from '../middleware/error.middleware';
import type { AuthRequest } from '../types/auth-request';
import {
  listNotifications,
  readAllNotifications,
  readNotification,
  unreadCount,
} from '../controllers/notification.controller';

/**
 * The signed-in person's own notifications (#2). Every role reads its own and
 * no role reads anyone else's: each query is `recipient_id = the session`.
 * Session auth only. The client polls `/unread-count` once a minute.
 */
const router = Router();
const guard = [requireAuth, requireActiveSubscription];

router.get('/', ...guard, asyncHandler<AuthRequest>(listNotifications));
router.get('/unread-count', ...guard, asyncHandler<AuthRequest>(unreadCount));
router.post(
  '/read-all',
  ...guard,
  asyncHandler<AuthRequest>(readAllNotifications),
);
router.post('/:id/read', ...guard, asyncHandler<AuthRequest>(readNotification));

export default router;
