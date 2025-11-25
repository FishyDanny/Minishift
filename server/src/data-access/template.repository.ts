import { supabase } from '../utils/database';

export const getTemplateFromStatus = async (
  companyId: string,
  status: string,
  created_by: string,
) => {
  const { data, error } = await supabase
    .from('templates')
    .select('*')
    .eq('company_id', companyId)
    .eq('template_status', status)
    .eq('created_by', created_by);

  if (error) throw new Error(error.message);
  return data;
};

export const getPublishFromStatus = async (
  companyId: string,
  status: string,
) => {
  const { data, error } = await supabase
    .from('templates')
    .select('*')
    .eq('company_id', companyId)
    .eq('template_status', status);

  if (error) throw new Error(error.message);
  return data;
};

export const getRoster = async (id: string) => {
  const { data, error } = await supabase
    .from('template_roster')
    .select('*')
    .eq('id', id);

  if (error) throw new Error(error.message);
  return data;
};

export const getShift = async (id: string) => {
  const { data, error } = await supabase
    .from('template_shifts')
    .select('*')
    .eq('id', id);

  if (error) throw new Error(error.message);
  return data;
};

export const getTemplate = async (id: string) => {
  const { data, error } = await supabase
    .from('templates')
    .select('*')
    .eq('id', id);

  if (error) throw new Error(error.message);
  return data;
};

export const publishDraft = async (id: string, role: string) => {
  const { data, error } = await supabase
    .from('templates')
    .update({ template_status: role })
    .eq('id', id);

  if (error) throw new Error(error.message);
  return data;
};

export const postShiftTemplate = async (
  timeStart: string,
  timeEnd: string,
  role: string,
) => {
  const { data, error } = await supabase
    .from('template_shifts')
    .insert({
      role: role,
      time_start: timeStart,
      time_stop: timeEnd,
    })
    .select();

  if (error) throw new Error(error.message);
  return data;
};

export const postRosterTemplate = async (name: string, shifts: number[]) => {
  const { data, error } = await supabase
    .from('template_roster')
    .insert({
      roster_name: name,
      shifts: shifts,
    })
    .select();

  if (error) throw new Error(error.message);
  return data;
};

export const postTemplate = async (
  company_id: string,
  name: string,
  status: string,
  roster: number[],
  created_by: string,
) => {
  const { data, error } = await supabase
    .from('templates')
    .insert({
      company_id: company_id,
      template_name: name,
      template_status: status,
      created_by: created_by,
      rosters: roster,
    })
    .select();

  if (error) throw new Error(error.message);
  return data;
};

export const patchRoster = async (id: string, currentTemplateId: string) => {
  const { data, error } = await supabase
    .from('templates')
    .select('rosters')
    .eq('id', currentTemplateId);
  if (error) throw new Error(error.message);

  const rosters = data[0].rosters ?? [];
  const newArray = [...rosters, id];

  const { data: updatedData, error: updatedError } = await supabase
    .from('templates')
    .update({ rosters: newArray })
    .eq('id', currentTemplateId)
    .select();

  if (updatedError) throw new Error(updatedError.message);

  return updatedData;
};

export const patchShift = async (id: string, rosterId: string) => {
  const { data, error } = await supabase
    .from('template_roster')
    .select('shifts')
    .eq('id', rosterId);
  if (error) throw new Error(error.message);

  const shifts = Array.isArray(data[0].shifts)
    ? data[0].shifts
    : JSON.parse(data[0].shifts ?? '[]');
  const newArray = [...shifts, id];
  const { data: updatedData, error: updatedError } = await supabase
    .from('template_roster')
    .update({ shifts: newArray })
    .eq('id', rosterId)
    .select();

  if (updatedError) throw new Error(updatedError.message);
  return updatedData;
};

export const archiveTemplate = async (id: string, role: string) => {
  const { data, error } = await supabase
    .from('templates')
    .update({ template_status: role })
    .eq('id', id);

  if (error) throw new Error(error.message);
  return data;
};

export const deleteShift = async (id: string, rosterId: string) => {
  const { data: rosterData, error: rosterError } = await supabase
    .from('template_roster')
    .select('*')
    .eq('id', rosterId);

  if (rosterError) throw new Error(rosterError.message);

  const newShifts = Array.isArray(rosterData[0].shifts)
    ? rosterData[0].shifts
    : JSON.parse(rosterData[0].shifts ?? '[]');

  const newTemplateShifts = newShifts.filter(
    (tempId: number) => tempId !== Number(id),
  );

  const { data: tempData, error: tempError } = await supabase
    .from('template_roster')
    .update({ shifts: newTemplateShifts })
    .eq('id', rosterId);

  if (tempError) throw new Error(tempError.message);

  const { data, error } = await supabase
    .from('template_shifts')
    .delete()
    .eq('id', id);

  if (error) throw new Error(error.message);
  return data;
};

export const deleteRoster = async (id: string, templateId: string) => {
  const { data, error } = await supabase
    .from('templates')
    .select('*')
    .eq('id', templateId);

  if (error) throw new Error(error.message);

  const newTemplateRosters = data[0].rosters.filter(
    (tempId: number) => tempId !== Number(id),
  );

  const { data: tempData, error: tempError } = await supabase
    .from('templates')
    .update({ rosters: newTemplateRosters })
    .eq('id', templateId);

  if (tempError) throw new Error(tempError.message);

  const { data: newData, error: newError } = await supabase
    .from('template_roster')
    .delete()
    .eq('id', id);

  if (newError) throw new Error(newError.message);
  return newData;
};

export const deleteTemplate = async (id: string) => {
  const { data, error } = await supabase
    .from('templates')
    .delete()
    .eq('id', id);

  if (error) throw new Error(error.message);
  return data;
};
