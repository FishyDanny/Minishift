import { Router } from 'express';
import { requireAuth } from '../middleware/auth.middleware';
import { requireActiveSubscription } from '../middleware/subscription.middleware';
import { feedRateLimiter } from '../middleware/security.middleware';
import { asyncHandler } from '../middleware/error.middleware';
import type { AuthRequest } from '../types/auth-request';
import {
  createFeed,
  deleteFeed,
  getFeedStatus,
  serveFeed,
} from '../controllers/calendar-feed.controller';

/**
 * A person's iCal feed of their own shifts (#5).
 *
 * Managing the feed needs a session and is open to every role, because it
 * only ever concerns the signed-in person. Reading it needs no session: a
 * calendar app polls the URL, and the secret token in the path is the
 * credential. Ending a feed is never gated by the plan, so someone can always
 * shut off a link they no longer want.
 */
const router = Router();

router.get(
  '/feed',
  requireAuth,
  requireActiveSubscription,
  asyncHandler<AuthRequest>(getFeedStatus),
);
router.post(
  '/feed',
  requireAuth,
  requireActiveSubscription,
  asyncHandler<AuthRequest>(createFeed),
);
router.delete('/feed', requireAuth, asyncHandler<AuthRequest>(deleteFeed));

// `/feed` has no `.ics`, so it never matches this.
router.get('/:token.ics', feedRateLimiter, asyncHandler(serveFeed));

export default router;
