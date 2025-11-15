import {
  getTemplateFromStatus,
  getPublishFromStatus,
  postShiftTemplate,
  postRosterTemplate,
  postTemplate,
  getRoster,
  getShift,
  patchRoster,
  patchShift,
  publishDraft,
  getTemplate,
  archiveTemplate,
  deleteShift,
  deleteRoster,
  deleteTemplate,
} from '../data-access/template.repository';

export class TemplateService {
  static async getTemplateFromStatus(
    companyId: string,
    status: string,
    created_by: string,
  ) {
    if (status === 'Published') {
      return await getPublishFromStatus(companyId as string, status as string);
    } else {
      return await getTemplateFromStatus(
        companyId as string,
        status as string,
        created_by as string,
      );
    }
  }

  static async getRoster(id: string) {
    return await getRoster(id as string);
  }

  static async getShift(id: string) {
    return await getShift(id as string);
  }

  static async postShiftTemplate(
    timeStart: string,
    timeEnd: string,
    role: string,
  ) {
    return await postShiftTemplate(
      timeStart as string,
      timeEnd as string,
      role as string,
    );
  }

  static async postRosterTemplate(name: string, shifts: number[]) {
    return await postRosterTemplate(name as string, shifts as number[]);
  }

  static async postTemplate(
    company_id: string,
    name: string,
    status: string,
    roster: number[],
    created_by: string,
  ) {
    return await postTemplate(
      company_id as string,
      name as string,
      status as string,
      roster as number[],
      created_by as string,
    );
  }

  static async patchRoster(id: string, currentTemplateId: string) {
    return await patchRoster(id as string, currentTemplateId as string);
  }

  static async patchShift(id: string, rosterId: string) {
    return await patchShift(id as string, rosterId as string);
  }

  static async publishDraft(id: string, role: string) {
    return await publishDraft(id as string, role as string);
  }

  static async getTemplate(id: string) {
    return await getTemplate(id as string);
  }

  static async archiveTemplate(id: string, role: string) {
    return await archiveTemplate(id as string, role as string);
  }

  static async deleteShift(id: string, rosterId: string) {
    return await deleteShift(id as string, rosterId as string);
  }

  static async deleteRoster(id: string, templateId: string) {
    return await deleteRoster(id as string, templateId as string);
  }

  static async deleteTemplate(id: string) {
    return await deleteTemplate(id as string);
  }
}
