import { supabase } from '../utils/database';

export const getTemplateFromStatus = async (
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
