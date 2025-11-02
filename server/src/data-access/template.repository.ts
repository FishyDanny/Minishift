import { error } from 'console';
import { supabase } from '../utils/database';

export const getTemplateFromStatus = async (companyId: string, status: string) => {
    const { data, error } = await supabase.from('templates').select('*').eq('company_id', companyId).eq('template_status', status);
    if (error) throw new Error(error.message);
    return data;
};

export const postShiftTemplate = async(timeStart: string, timeEnd: string, role: string) => {
    const {data, error } = await supabase.from('template_shifts').insert({
        role: role, 
        time_start: timeStart,
        time_stop: timeEnd
    }).select();

    if (error) throw new Error(error.message);
    return data;
}

export const postRosterTemplate = async(name: string, shifts: number[]) => {
    const { data, error } = await supabase.from('template_roster').insert({
        roster_name: name, 
        shifts: shifts,
    }).select();

    if (error) throw new Error(error.message);
    return data;
}

export const postTemplate = async (company_id: string, name: string, status: string, roster: number[], created_by: string) => {
    const { data, error } = await supabase.from('templates').insert({
        company_id: company_id,
        template_name: name,
        template_status: status,
        created_by: created_by,
        rosters: roster,
    }).select();

    if (error) throw new Error(error.message);
    return data;
}