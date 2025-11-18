import { supabase } from '../utils/database';

export const insertRoster = async (
  date: string,
  rosterName: string,
  shifts: number[],
  companyId: string,
  createdBy: string,
  assigned?: number,
) => {
  const { data, error } = await supabase
    .from('rosters')
    .insert([
      {
        date: date,
        roster_name: rosterName,
        shifts: shifts,
        assigned: assigned,
        company_id: companyId,
        created_by: createdBy,
      },
    ])
    .select();
  if (error) throw new Error(error.message);
  return data[0];
};

export const getRoster = async (date: string, companyId: string) => {
  const { data, error } = await supabase
    .from('rosters')
    .select('*')
    .eq('date', date as string)
    .eq('company_id', companyId)
    .order('created_at', { ascending: true });

  if (error) throw new Error(error.message);
  return data;
};

export const getRosterFromId = async (id: string) => {
  const { data, error } = await supabase
    .from('rosters')
    .select('*')
    .eq('id', id)
    .order('created_at', { ascending: true });

  if (error) throw new Error(error.message);
  return data;
};

export const updateRoster = async (shiftId: number, rosterId: number) => {
  const { data: roster, error } = await supabase
    .from('rosters')
    .select('shifts')
    .eq('id', rosterId as number)
    .single();

  if (error) throw new Error(error.message);

  const updatedShifts = [...(roster.shifts || []), shiftId];
  const { data, error: updateError } = await supabase
    .from('rosters')
    .update({ shifts: updatedShifts })
    .eq('id', rosterId as number)
    .select();

  if (updateError) throw new Error(updateError.message);
  return data[0];
};

export const deleteRoster = async (id: string) => {
  const { error } = await supabase.from('rosters').delete().eq('id', id);

  if (error) throw new Error(error.message);
};
