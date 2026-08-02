import { Router } from 'express';
import {
  getAvailabilitiesForMonth,
  createAvailability,
  getAvailabilities,
  deleteAvailability,
  updateAvailability,
} from '../controllers/availability.controller';
import { requireApiAuth } from '../middleware/unified-auth.middleware';
import { requireActiveSubscription } from '../middleware/subscription.middleware';

const router = Router();

router.get(
  '/month',
  requireApiAuth,
  requireActiveSubscription,
  getAvailabilitiesForMonth,
);
router.post('/', requireApiAuth, requireActiveSubscription, createAvailability);
router.get('/', requireApiAuth, requireActiveSubscription, getAvailabilities);
router.delete(
  '/:id',
  requireApiAuth,
  requireActiveSubscription,
  deleteAvailability,
);
router.patch(
  '/:id',
  requireApiAuth,
  requireActiveSubscription,
  updateAvailability,
);

export default router;
