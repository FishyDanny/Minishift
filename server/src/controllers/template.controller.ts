import { Response } from 'express';
import { AuthRequest } from '../types/auth-request';
import { TemplateService } from '../services/template.service';
import {
  allInCompany,
  inCompany,
  TenantId,
  TenantTable,
} from '../data-access/tenancy.repository';
import { actorOf, requireCompany, respondNotFound } from '../utils/tenant';

// Templates are built from three tables -- templates hold template_roster ids,
// which hold template_shifts ids. Every id a handler is given is checked
// against the caller's company before it is read or changed, and a foreign id
// is answered exactly as a missing one.

type Check = [TenantTable, TenantId | null | undefined];

/** True when every (table, id) pair belongs to `companyId`. */
async function allOwned(checks: Check[], companyId: string): Promise<boolean> {
  const results = await Promise.all(
    checks.map(([table, id]) => inCompany(table, id, companyId)),
  );
  return results.every(Boolean);
}

export async function getTemplateFromStatus(req: AuthRequest, res: Response) {
  const companyId = requireCompany(req, res);
  if (!companyId) return;
  try {
    const { status, created_by } = req.query;
    const template = await TemplateService.getTemplateFromStatus(
      companyId,
      status as string,
      created_by as string,
    );

    res.status(200).json({ success: true, data: template });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : 'An unexpected error occurred';
    res.status(400).json({ success: false, error: message });
  }
}

export async function getRoster(req: AuthRequest, res: Response) {
  const companyId = requireCompany(req, res);
  if (!companyId) return;
  try {
    const { id } = req.query;
    if (!(await inCompany('template_roster', id as string, companyId))) {
      return respondNotFound(res, 'Roster not found');
    }
    const roster = await TemplateService.getRoster(id as string);

    res.status(200).json({ success: true, data: roster });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : 'An unexpected error occurred';
    res.status(400).json({ success: false, error: message });
  }
}

export async function getShift(req: AuthRequest, res: Response) {
  const companyId = requireCompany(req, res);
  if (!companyId) return;
  try {
    const { id } = req.query;
    if (!(await inCompany('template_shifts', id as string, companyId))) {
      return respondNotFound(res, 'Shift not found');
    }
    const shift = await TemplateService.getShift(id as string);
    res.status(200).json({ success: true, data: shift });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : 'An unexpected error occurred';
    res.status(400).json({ success: false, error: message });
  }
}

export async function getTemplate(req: AuthRequest, res: Response) {
  const companyId = requireCompany(req, res);
  if (!companyId) return;
  try {
    const { id } = req.query;
    if (!(await inCompany('templates', id as string, companyId))) {
      return respondNotFound(res, 'Template not found');
    }

    const template = await TemplateService.getTemplate(id as string);
    res.status(200).json({ success: true, data: template });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : 'An unexpected error occurred';
    res.status(400).json({ success: false, error: message });
  }
}

export async function patchRoster(req: AuthRequest, res: Response) {
  const companyId = requireCompany(req, res);
  if (!companyId) return;
  try {
    const { id, templateId } = req.body;
    const owned = await allOwned(
      [
        ['template_roster', id],
        ['templates', templateId],
      ],
      companyId,
    );
    if (!owned) return respondNotFound(res);

    const roster = await TemplateService.patchRoster(
      id as string,
      templateId as string,
    );
    res.status(200).json({ success: true, data: roster });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : 'An unexpected error occurred';
    res.status(400).json({ success: false, error: message });
  }
}

export async function patchShift(req: AuthRequest, res: Response) {
  const companyId = requireCompany(req, res);
  if (!companyId) return;
  try {
    const { id, rosterId } = req.body;
    const owned = await allOwned(
      [
        ['template_shifts', id],
        ['template_roster', rosterId],
      ],
      companyId,
    );
    if (!owned) return respondNotFound(res);

    const shift = await TemplateService.patchShift(
      id as string,
      rosterId as string,
    );
    res.status(200).json({ success: true, data: shift });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : 'An unexpected error occurred';
    res.status(400).json({ success: false, error: message });
  }
}

export async function publishDraft(req: AuthRequest, res: Response) {
  const companyId = requireCompany(req, res);
  if (!companyId) return;
  try {
    const { id, role } = req.body;
    if (!(await inCompany('templates', id, companyId))) {
      return respondNotFound(res, 'Template not found');
    }
    const draft = await TemplateService.publishDraft(
      id as string,
      role as string,
    );
    res.status(200).json({ success: true, data: draft });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : 'An unexpected error occurred';
    res.status(400).json({ success: false, error: message });
  }
}

export async function postShiftTemplate(req: AuthRequest, res: Response) {
  const companyId = requireCompany(req, res);
  if (!companyId) return;
  try {
    const { time_start, time_end, role } = req.body;

    const [h, m] = time_start.split(':').map(Number);
    const start = h * 60 + m;
    const [h2, m2] = time_end.split(':').map(Number);
    const end = h2 * 60 + m2;

    let diff = end - start;

    if (diff < 0) diff += 1440;

    const hours = diff / 60;

    if (hours > 12) {
      return res.status(400).json({
        error: 'Shifts can not exceed 12 hours',
      });
    }

    const shiftTemplate = await TemplateService.postShiftTemplate(
      time_start as string,
      time_end as string,
      role as string,
      companyId,
    );
    res.status(200).json({ success: true, data: shiftTemplate });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : 'An unexpected error occurred';
    res.status(400).json({ success: false, error: message });
  }
}

export async function postRosterTemplate(req: AuthRequest, res: Response) {
  const companyId = requireCompany(req, res);
  if (!companyId) return;
  try {
    const { name, shifts } = req.body;
    const shiftIds: number[] = Array.isArray(shifts) ? shifts : [];
    if (!(await allInCompany('template_shifts', shiftIds, companyId))) {
      return respondNotFound(res, 'Shift not found');
    }

    const rosterTemplate = await TemplateService.postRosterTemplate(
      name as string,
      shiftIds,
      companyId,
    );
    res.status(200).json({ success: true, data: rosterTemplate });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : 'An unexpected error occurred';
    res.status(400).json({ success: false, error: message });
  }
}

export async function postTemplate(req: AuthRequest, res: Response) {
  const companyId = requireCompany(req, res);
  if (!companyId) return;
  try {
    const { name, status, roster } = req.body;
    const rosterIds: number[] = Array.isArray(roster) ? roster : [];
    if (!(await allInCompany('template_roster', rosterIds, companyId))) {
      return respondNotFound(res, 'Roster not found');
    }

    const template = await TemplateService.postTemplate(
      companyId,
      name as string,
      status as string,
      rosterIds,
      actorOf(req),
    );
    res.status(200).json({ success: true, data: template });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : 'An unexpected error occurred';
    res.status(400).json({ success: false, error: message });
  }
}

export async function archiveTemplate(req: AuthRequest, res: Response) {
  const companyId = requireCompany(req, res);
  if (!companyId) return;
  try {
    const { id, role } = req.body;
    if (!(await inCompany('templates', id, companyId))) {
      return respondNotFound(res, 'Template not found');
    }
    const template = await TemplateService.archiveTemplate(
      id as string,
      role as string,
    );
    res.status(200).json({ success: true, data: template });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : 'An expected error occured';
    res.status(400).json({ success: false, error: message });
  }
}

export async function deleteShift(req: AuthRequest, res: Response) {
  const companyId = requireCompany(req, res);
  if (!companyId) return;
  try {
    const { id, rosterId } = req.query;
    const owned = await allOwned(
      [
        ['template_shifts', id as string],
        ['template_roster', rosterId as string],
      ],
      companyId,
    );
    if (!owned) return respondNotFound(res);

    await TemplateService.deleteShift(id as string, rosterId as string);
    res.status(200).json({ success: true });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : 'An expected error occured';
    res.status(400).json({ success: false, error: message });
  }
}

export async function deleteRoster(req: AuthRequest, res: Response) {
  const companyId = requireCompany(req, res);
  if (!companyId) return;
  try {
    const { id, templateId } = req.query;
    const owned = await allOwned(
      [
        ['template_roster', id as string],
        ['templates', templateId as string],
      ],
      companyId,
    );
    if (!owned) return respondNotFound(res);

    await TemplateService.deleteRoster(id as string, templateId as string);
    res.status(200).json({ success: true });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : 'An expected error occured';
    res.status(400).json({ success: false, error: message });
  }
}

export async function deleteTemplate(req: AuthRequest, res: Response) {
  const companyId = requireCompany(req, res);
  if (!companyId) return;
  try {
    const { id } = req.query;
    if (!(await inCompany('templates', id as string, companyId))) {
      return respondNotFound(res, 'Template not found');
    }

    await TemplateService.deleteTemplate(id as string);
    res.status(200).json({ success: true });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : 'An expected error occured';
    res.status(400).json({ success: false, error: message });
  }
}
