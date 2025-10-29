import { supabase } from '../utils/database';

export const getAssignableUsers = async (role: string[], companyId: string) => {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .in('role', role)
    .eq('company_id', companyId);
  if (error) throw new Error(error.message);
  return data;
};

