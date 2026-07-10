import { Router } from 'express';
import { requireAuth } from '../middleware/auth.middleware';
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

router.get('/available', requireAuth, requireActiveSubscription, getAvailable);
router.get('/mine', requireAuth, requireActiveSubscription, getMine);
router.get(
  '/shift/:shiftId/bidders',
  requireAuth,
  requireActiveSubscription,
  getBiddersForShift,
);
router.post('/', requireAuth, requireActiveSubscription, postBid);
router.post('/bulk', requireAuth, requireActiveSubscription, postBulkBids);
router.delete('/:shiftId', requireAuth, requireActiveSubscription, deleteBid);

export default router;
