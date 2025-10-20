import { requireAuth } from '../middleware/auth.middleware';
import express from 'express';
import {
  getMyRoster,
  createNewRoster,
  updateRoster,
} from '../controllers/roster.controller';

const router = express.Router();

router.get('/my-roster', requireAuth, getMyRoster);
router.post('/my-roster', requireAuth, createNewRoster);
router.patch('/my-roster', requireAuth, updateRoster);

export default router;
