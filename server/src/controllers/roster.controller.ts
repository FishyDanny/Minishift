import { Response } from 'express';
import { AuthRequest } from '../types/auth-request';
import { RosterService } from '../services/roster.service';
import { RosterPublishService } from '../services/roster-publish.service';
import { badRequest } from '../utils/errors';
import { allInCompany, inCompany } from '../data-access/tenancy.repository';
import { actorOf, requireCompany, respondNotFound } from '../utils/tenant';

const companyOf = (req: AuthRequest): string => {
  const companyId = req.user?.company_id;
  if (!companyId) throw badRequest('No company on this account');
  return companyId;
};

/**
 * What publishing this week would commit.
 *
 * The company is taken from the session, never from the query string: the
 * preview reports who is over their hours, and accepting a caller-supplied
 * company id would hand one venue another venue's roster.
 */
export async function previewPublish(req: AuthRequest, res: Response) {
  const preview = await RosterPublishService.preview(
    companyOf(req),
    req.query.weekStart,
  );
  res.status(200).json({ success: true, data: preview });
}

export async function publishWeek(req: AuthRequest, res: Response) {
  const userId = req.user?.id;
  if (!userId) throw badRequest('No user on this request');

  const result = await RosterPublishService.publish(
    companyOf(req),
    userId,
    (req.body ?? {}).weekStart,
  );
  res.status(200).json({ success: true, data: result });
}

// Every handler here acts for the caller's own company. A companyId or
// createdBy in the request is ignored, and a roster or shift id from another
// company is answered exactly as a missing one.

export async function getMyRoster(req: AuthRequest, res: Response) {
  const companyId = requireCompany(req, res);
  if (!companyId) return;
  const { date } = req.query;

  try {
    const roster = await RosterService.getRoster(date as string, companyId);
    res.status(200).json({ success: true, data: roster });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message });
  }
}

export async function getMyRosterFromId(req: AuthRequest, res: Response) {
  const companyId = requireCompany(req, res);
  if (!companyId) return;
  const { id } = req.query;

  try {
    if (!(await inCompany('rosters', id as string, companyId))) {
      return respondNotFound(res, 'Roster not found');
    }
    const roster = await RosterService.getRosterFromId(id as string);
    res.status(200).json({ success: true, data: roster });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message });
  }
}

export async function createNewRoster(req: AuthRequest, res: Response) {
  const companyId = requireCompany(req, res);
  if (!companyId) return;
  const { date, rosterName, shifts, assigned } = req.body;
  const shiftIds: number[] = Array.isArray(shifts) ? shifts : [];

  try {
    if (!(await allInCompany('shifts', shiftIds, companyId))) {
      return respondNotFound(res, 'Shift not found');
    }
    const newRoster = await RosterService.createRoster(
      date as string,
      rosterName as string,
      shiftIds,
      companyId,
      actorOf(req),
      assigned as number,
    );
    res.status(200).json({ success: true, data: newRoster });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message });
  }
}

export async function updateRoster(req: AuthRequest, res: Response) {
  const companyId = requireCompany(req, res);
  if (!companyId) return;
  const { shiftId, rosterId } = req.body;

  try {
    const [shiftOk, rosterOk] = await Promise.all([
      inCompany('shifts', shiftId, companyId),
      inCompany('rosters', rosterId, companyId),
    ]);
    if (!shiftOk || !rosterOk) return respondNotFound(res);

    const changeRoster = await RosterService.updateRoster(
      shiftId as number,
      rosterId as number,
    );
    res.status(200).json({ success: true, data: changeRoster });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message });
  }
}

export async function deleteRoster(req: AuthRequest, res: Response) {
  const companyId = requireCompany(req, res);
  if (!companyId) return;
  const { id } = req.query;

  try {
    if (!(await inCompany('rosters', id as string, companyId))) {
      return respondNotFound(res, 'Roster not found');
    }
    await RosterService.deleteRoster(id as string);
    res.status(200).json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message });
  }
}
