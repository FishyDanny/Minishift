import { Router } from 'express';
import { requireAuth } from '../middleware/auth.middleware';
import { getTemplateFromStatus, postShiftTemplate, postRosterTemplate, postTemplate } from '../controllers/template.controller';

const router = Router();

router.get('/get-from-status', requireAuth, getTemplateFromStatus);
router.post('/make-shift', requireAuth, postShiftTemplate);
router.post('/make-roster', requireAuth, postRosterTemplate);
router.post('/make-template', requireAuth, postTemplate);


export default router;