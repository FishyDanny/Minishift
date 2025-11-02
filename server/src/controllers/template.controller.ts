import { Request, Response } from 'express';
import { TemplateService } from '../services/template.service';

export async function getTemplateFromStatus(req: Request, res: Response) {
    try {
        const {companyId, status } = req.query;
        const template = await TemplateService.getTemplateFromStatus(companyId as string, status as string);

        res.status(200).json({success: true, data: template})
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'An unexpected error occurred';
        res.status(400).json({success: false, error: message})
    }
}

export async function postShiftTemplate(req: Request, res: Response) {
    try {
        const {time_start, time_end, role } = req.body;
        const shiftTemplate = await TemplateService.postShiftTemplate(time_start as string, time_end as string, role as string);
        res.status(200).json({success: true, data: shiftTemplate});
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'An unexpected error occurred';
        res.status(400).json({success: false, error: message})
    }
}

export async function postRosterTemplate(req: Request, res: Response) {
    try {
        const { name, shifts } = req.body;
        const rosterTemplate = await TemplateService.postRosterTemplate(name as string, shifts as number[]);
        res.status(200).json({success: true, data: rosterTemplate});
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'An unexpected error occurred';
        res.status(400).json({success: false, error: message})
    }
}

export async function postTemplate(req: Request, res: Response) {
    try {
        const { company_id, name, status, roster, created_by } = req.body;
        const template = await TemplateService.postTemplate(company_id as string, name as string, status as string, roster as number[], created_by as string);
        res.status(200).json({success: true, data: template});

    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'An unexpected error occurred';
        res.status(400).json({success: false, error: message})
    }
}