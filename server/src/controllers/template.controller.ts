import { Request, Response } from 'express';
import { TemplateService } from '../services/template.service';

export async function getTemplateFromStatus(req: Request, res: Response) {
  try {
    const { companyId, status, created_by } = req.query;
    const template = await TemplateService.getTemplateFromStatus(
      companyId as string,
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

export async function getRoster(req: Request, res: Response) {
  try {
    const { id } = req.query;
    const roster = await TemplateService.getRoster(id as string);

    res.status(200).json({ success: true, data: roster });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : 'An unexpected error occurred';
    res.status(400).json({ success: false, error: message });
  }
}

export async function getShift(req: Request, res: Response) {
  try {
    const { id } = req.query;
    const shift = await TemplateService.getShift(id as string);
    res.status(200).json({ success: true, data: shift });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : 'An unexpected error occurred';
    res.status(400).json({ success: false, error: message });
  }
}

export async function getTemplate(req: Request, res: Response) {
  try {
    const { id } = req.query;

    const template = await TemplateService.getTemplate(id as string);
    res.status(200).json({ success: true, data: template });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : 'An unexpected error occurred';
    res.status(400).json({ success: false, error: message });
  }
}

export async function patchRoster(req: Request, res: Response) {
  try {
    const { id, templateId } = req.body;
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

export async function patchShift(req: Request, res: Response) {
  try {
    const { id, rosterId } = req.body;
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

export async function publishDraft(req: Request, res: Response) {
  try {
    const { id, role } = req.body;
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

export async function postShiftTemplate(req: Request, res: Response) {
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
    );
    res.status(200).json({ success: true, data: shiftTemplate });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : 'An unexpected error occurred';
    res.status(400).json({ success: false, error: message });
  }
}

export async function postRosterTemplate(req: Request, res: Response) {
  try {
    const { name, shifts } = req.body;

    const rosterTemplate = await TemplateService.postRosterTemplate(
      name as string,
      shifts as number[],
    );
    res.status(200).json({ success: true, data: rosterTemplate });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : 'An unexpected error occurred';
    res.status(400).json({ success: false, error: message });
  }
}

export async function postTemplate(req: Request, res: Response) {
  try {
    const { company_id, name, status, roster, created_by } = req.body;
    const template = await TemplateService.postTemplate(
      company_id as string,
      name as string,
      status as string,
      roster as number[],
      created_by as string,
    );
    res.status(200).json({ success: true, data: template });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : 'An unexpected error occurred';
    res.status(400).json({ success: false, error: message });
  }
}

export async function archiveTemplate(req: Request, res: Response) {
  try {
    const { id, role } = req.body;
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

export async function deleteShift(req: Request, res: Response) {
  try {
    const { id, rosterId } = req.query;

    await TemplateService.deleteShift(
      id as string,
      rosterId as string,
    );
    res.status(200).json({success: true });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message: 'An expected error occured';
      res.status(400).json({success: false, error: message});
  }
}

export async function deleteRoster(req: Request, res: Response) {
  try {
    const { id, templateId } = req.query;

    await TemplateService.deleteRoster(
      id as string,
      templateId as string,
    );
    res.status(200).json({success: true });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message: 'An expected error occured';
      res.status(400).json({success: false, error: message});
  }
}

export async function deleteTemplate(req: Request, res: Response) {
  try {
    const { id } = req.query;

    await TemplateService.deleteTemplate(
      id as string
    );
    res.status(200).json({success: true });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message: 'An expected error occured';
      res.status(400).json({success: false, error: message});
  }
}
