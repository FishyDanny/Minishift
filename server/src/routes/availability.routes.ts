import { Router } from 'express';
import {
  getAvailabilitiesForMonth,
  createAvailability,
} from '../controllers/availability.controller';
import { requireAuth } from '../middleware/auth.middleware';

const router = Router();

router.get('/month', requireAuth, getAvailabilitiesForMonth);
router.post('/', requireAuth, createAvailability);

export default router;
