import { Request, Response } from 'express';
import { TemplateService } from '../services/template.service';

export async function getTemplateFromStatus(req: Request, res: Response) {
  try {
    const { companyId, status } = req.query;
    const template = await TemplateService.getTemplateFromStatus(
      companyId as string,
      status as string,
    );

    res.status(200).json({ success: true, data: template });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : 'An unexpected error occurred';
    res.status(400).json({ success: false, error: message });
  }
}
