import { Router } from 'express';
import { requireAuth } from '../middleware/auth.middleware';
import { getTemplateFromStatus } from '../controllers/template.controller';

const router = Router();

router.get('/get-from-status', requireAuth, getTemplateFromStatus);

export default router;
