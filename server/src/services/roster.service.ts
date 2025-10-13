import {insertRoster, getRoster, updateRoster } from '../data-access/roster.repository';


export class RosterService {
    static async createRoster (date: string, rosterName: string, shifts: number[], assigned?: number) {
        return await insertRoster(date as string, rosterName as string, shifts as number[], assigned as number);
    }

    static async getRoster(date: string) {
        return await getRoster(date as string);
    }

    static async updateRoster(shiftId: number, rosterId: number) {
        return await updateRoster(shiftId as number, rosterId as number);
    }
}