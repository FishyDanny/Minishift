import { Router } from 'express';
import {
  getAvailabilitiesForMonth,
  createAvailability,
  getAvailabilities,
  deleteAvailability,
  updateAvailability,
} from '../controllers/availability.controller';
import { requireAuth } from '../middleware/auth.middleware';
import { requireActiveSubscription } from '../middleware/subscription.middleware';

const router = Router();

router.get(
  '/month',
  requireAuth,
  requireActiveSubscription,
  getAvailabilitiesForMonth,
);
router.post('/', requireAuth, requireActiveSubscription, createAvailability);
router.get('/', requireAuth, requireActiveSubscription, getAvailabilities);
router.delete(
  '/:id',
  requireAuth,
  requireActiveSubscription,
  deleteAvailability,
);
router.patch(
  '/:id',
  requireAuth,
  requireActiveSubscription,
  updateAvailability,
);

export default router;
