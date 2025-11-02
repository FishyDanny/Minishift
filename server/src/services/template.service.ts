import { cp } from 'fs';
import { getTemplateFromStatus, postShiftTemplate, postRosterTemplate, postTemplate } from '../data-access/template.repository'

export class TemplateService {
    static async getTemplateFromStatus(companyId: string, status: string) {
        return await getTemplateFromStatus(companyId as string, status as string);
    }

    static async postShiftTemplate(timeStart: string, timeEnd: string, role: string) {
        return await postShiftTemplate(timeStart as string, timeEnd as string, role as string);
    }

    static async postRosterTemplate(name: string, shifts: number[]) {
        return await postRosterTemplate(name as string, shifts as number[]);
    }

    static async postTemplate(company_id: string, name: string, status: string, roster: number[], created_by: string) {
        return await postTemplate(company_id as string, name as string, status as string, roster as number[], created_by as string);
    }
}