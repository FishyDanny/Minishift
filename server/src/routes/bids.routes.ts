import { Router } from 'express';
import { requireAuth } from '../middleware/auth.middleware';
import { deleteBid, getAvailable, getMine, postBid } from '../controllers/bids.controller';

const router = Router();

router.get('/available', requireAuth, getAvailable);
router.get('/mine', requireAuth, getMine);
router.post('/', requireAuth, postBid);
router.delete('/:shiftId', requireAuth, deleteBid);

export default router;
