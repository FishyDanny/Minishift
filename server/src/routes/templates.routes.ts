import { Router } from 'express';
import { requireAuth } from '../middleware/auth.middleware';
import {
    getTemplateFromStatus,
    postShiftTemplate,
    postRosterTemplate,
    postTemplate,
    getRoster,
    getShift,
    patchRoster,
    patchShift,
    publishDraft,
    getTemplate,
} from '../controllers/template.controller';

const router = Router();

router.get('/get-from-status', requireAuth, getTemplateFromStatus);
router.post('/make-shift', requireAuth, postShiftTemplate);
router.post('/make-roster', requireAuth, postRosterTemplate);
router.post('/make-template', requireAuth, postTemplate);
router.get('/get-roster', requireAuth, getRoster);
router.get('/get-shift', requireAuth, getShift);
router.get('/get-template', requireAuth, getTemplate);
router.patch('/patch-roster', requireAuth, patchRoster);
router.patch('/patch-shift', requireAuth, patchShift);
router.patch('/publish-draft', requireAuth, publishDraft);



export default router;
