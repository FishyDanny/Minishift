import { getTemplateFromStatus } from '../data-access/template.repository'

export class TemplateService {
    static async getTemplateFromStatus(companyId: string, status: string) {
        return await getTemplateFromStatus(companyId as string, status as string);
    }
}