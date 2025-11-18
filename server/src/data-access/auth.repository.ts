import { supabase } from '../utils/database';

export const getAssignableUsers = async (
  role: string[],
  companyId: string,
  startTime: string,
  endTime: string,
) => {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, first_name, last_name')
    .in('role', role)
    .eq('company_id', companyId);

  if (error) throw new Error(error.message);

  const avaliabilityList = await Promise.all(
    data?.map((profile) => {
      return supabase
        .from('availabilities')
        .select('employee_id')
        .lte('start', startTime)
        .gte('end', endTime)
        .eq('employee_id', profile.id);
    }),
  );

  const availableIds = avaliabilityList
    .flatMap((res) => res.data)
    .map((row) => row?.employee_id);
  const assignableUsers = data.filter((profile) =>
    availableIds.includes(profile.id),
  );

  return assignableUsers;
};
