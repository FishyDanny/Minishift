import { Router } from 'express';
import { autogenerateSchedule } from '../controllers/schedule.controller';
import { requireAuth } from '../middleware/auth.middleware';

const router = Router();

router.post('/generate-schedule', requireAuth, autogenerateSchedule);

export default router;
