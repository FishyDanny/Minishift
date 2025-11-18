import {
  insertRoster,
  getRoster,
  updateRoster,
  getRosterFromId,
  deleteRoster,
} from '../data-access/roster.repository';

export class RosterService {
  static async createRoster(
    date: string,
    rosterName: string,
    shifts: number[],
    companyId: string,
    createdBy: string,
    assigned?: number,
  ) {
    return await insertRoster(
      date as string,
      rosterName as string,
      shifts as number[],
      companyId as string,
      createdBy as string,
      assigned as number,
    );
  }

  static async getRoster(date: string, companyId: string) {
    return await getRoster(date as string, companyId as string);
  }

  static async getRosterFromId(id: string) {
    return await getRosterFromId(id as string);
  }

  static async updateRoster(shiftId: number, rosterId: number) {
    return await updateRoster(shiftId as number, rosterId as number);
  }

  static async deleteRoster(id: string) {
    return await deleteRoster(id as string);
  }
}
