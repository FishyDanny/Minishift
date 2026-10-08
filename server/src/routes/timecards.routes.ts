import { Router } from 'express';
import type { Response } from 'express';
import { requireAuth } from '../middleware/auth.middleware';
import { requireActiveSubscription } from '../middleware/subscription.middleware';
import { asyncHandler } from '../middleware/error.middleware';
import type { AuthRequest } from '../types/auth-request';
import { TimecardService, type Actor } from '../services/timecard.service';
import { badRequest } from '../utils/errors';
import { UTF8_BOM } from '../utils/csv';

/**
 * Timecards (#9). Session auth only, never an API key: a clock-in is a person
 * at a device, and the time is always the server's. Every role clocks itself in
 * and out and sees its own cards; managers and the owner see, correct, approve
 * and export everyone's (the service enforces it). The company and the person
 * come from the session; the body carries no time for a punch.
 */
const router = Router();
const guard = [requireAuth, requireActiveSubscription];

const actorOf = (req: AuthRequest): Actor => {
  const u = req.user;
  if (!u?.id || !u.company_id) throw badRequest('No company on this account');
  return {
    id: u.id,
    companyId: u.company_id,
    role: u.role,
    name: `${u.first_name ?? ''} ${u.last_name ?? ''}`.trim() || 'Unknown',
  };
};
const ok = (res: Response, data: unknown, status = 200) =>
  res.status(status).json({ success: true, data });
const h = asyncHandler<AuthRequest>;

router.get(
  '/me',
  ...guard,
  h(async (req, res) => {
    const actor = actorOf(req);
    return ok(res, {
      open: await TimecardService.myOpenCard(actor),
      recent: await TimecardService.listMine(actor),
    });
  }),
);
router.post(
  '/clock-in',
  ...guard,
  h(async (req, res) =>
    ok(res, await TimecardService.clockIn(actorOf(req)), 201),
  ),
);
router.post(
  '/clock-out',
  ...guard,
  h(async (req, res) =>
    ok(res, await TimecardService.clockOut(actorOf(req), req.body?.note)),
  ),
);

router.get(
  '/',
  ...guard,
  h(async (req, res) =>
    ok(res, await TimecardService.listForManager(actorOf(req), req.query)),
  ),
);
router.get(
  '/export',
  ...guard,
  h(async (req, res) =>
    sendCsv(
      res,
      await TimecardService.exportCsv(actorOf(req), req.query, false),
    ),
  ),
);
router.post(
  '/export',
  ...guard,
  h(async (req, res) =>
    sendCsv(
      res,
      await TimecardService.exportCsv(actorOf(req), req.body ?? {}, true),
    ),
  ),
);
router.patch(
  '/:id',
  ...guard,
  h(async (req, res) =>
    ok(
      res,
      await TimecardService.edit(actorOf(req), req.params.id, req.body ?? {}),
    ),
  ),
);
router.post(
  '/:id/approve',
  ...guard,
  h(async (req, res) =>
    ok(
      res,
      await TimecardService.approve(
        actorOf(req),
        req.params.id,
        req.body?.reason,
      ),
    ),
  ),
);
router.post(
  '/:id/reject',
  ...guard,
  h(async (req, res) =>
    ok(
      res,
      await TimecardService.reject(
        actorOf(req),
        req.params.id,
        req.body?.reason,
      ),
    ),
  ),
);
router.post(
  '/:id/reopen',
  ...guard,
  h(async (req, res) =>
    ok(
      res,
      await TimecardService.reopen(
        actorOf(req),
        req.params.id,
        req.body?.reason,
      ),
    ),
  ),
);

function sendCsv(res: Response, out: { csv: string; filename: string }) {
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="${out.filename}"`,
  );
  res.setHeader('Cache-Control', 'no-store');
  return res.send(UTF8_BOM + out.csv);
}

export default router;
