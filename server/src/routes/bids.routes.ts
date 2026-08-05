import { Router } from 'express';
import { requireApiAuth } from '../middleware/unified-auth.middleware';
import { requireActiveSubscription } from '../middleware/subscription.middleware';
import {
  deleteBid,
  getAvailable,
  getMine,
  postBid,
  postBulkBids,
  getBiddersForShift,
} from '../controllers/bids.controller';

const router = Router();

router.get(
  '/available',
  requireApiAuth,
  requireActiveSubscription,
  getAvailable,
);
router.get('/mine', requireApiAuth, requireActiveSubscription, getMine);
router.get(
  '/shift/:shiftId/bidders',
  requireApiAuth,
  requireActiveSubscription,
  getBiddersForShift,
);
router.post('/', requireApiAuth, requireActiveSubscription, postBid);
router.post('/bulk', requireApiAuth, requireActiveSubscription, postBulkBids);
router.delete(
  '/:shiftId',
  requireApiAuth,
  requireActiveSubscription,
  deleteBid,
);

export default router;
