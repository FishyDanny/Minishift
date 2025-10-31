import { Router } from 'express';
import { getAvailabilitiesForMonth } from '../controllers/availability.controller';
import { requireAuth } from '../middleware/auth.middleware';

const router = Router();

router.get('/month', requireAuth, getAvailabilitiesForMonth);

export default router;
