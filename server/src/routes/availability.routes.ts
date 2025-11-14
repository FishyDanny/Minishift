import { Router } from 'express';
import {
  getAvailabilitiesForMonth,
  createAvailability,
  getAvailabilities,
  deleteAvailability,
  updateAvailability,
} from '../controllers/availability.controller';
import { requireAuth } from '../middleware/auth.middleware';

const router = Router();

router.get('/month', requireAuth, getAvailabilitiesForMonth);
router.post('/', requireAuth, createAvailability);
router.get('/', requireAuth, getAvailabilities);
router.delete('/:id', requireAuth, deleteAvailability);
router.patch('/:id', requireAuth, updateAvailability);

export default router;
