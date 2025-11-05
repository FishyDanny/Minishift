import { Router } from 'express';
import { requireAuth } from '../middleware/auth.middleware';
import {
  deleteBid,
  getAvailable,
  getMine,
  postBid,
  postBulkBids,
  getBiddersForShift,
} from '../controllers/bids.controller';

const router = Router();

router.get('/available', requireAuth, getAvailable);
router.get('/mine', requireAuth, getMine);
router.get('/shift/:shiftId/bidders', requireAuth, getBiddersForShift);
router.post('/', requireAuth, postBid);
router.post('/bulk', requireAuth, postBulkBids);
router.delete('/:shiftId', requireAuth, deleteBid);

export default router;
