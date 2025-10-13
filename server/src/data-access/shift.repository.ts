import { supabase } from "../utils/database";


export const getShiftById = async (shiftId: number) => {
    const {data, error } = await supabase.from('shifts').select('*').eq('id', shiftId as number);

    if (error) throw new Error(error.message);
    return data[0];
}

export const createShift = async(shiftStart: Date, shiftEnd: Date, role: Enumerator, roster: number, userId: string, companyId: string) => {
    const {data, error } = await supabase.from('shifts').insert({time_start: shiftStart, time_end: shiftEnd, role_tag: role, roster_id: roster, created_by: userId, company_id: companyId}).select();
    if (error) throw new Error(error.message);
    return data[0];
}
