import { supabase } from './database';

export async function findUser(table: string, id: string) {
  const { data: userProfile, error: findError } = await supabase
    .from(table)
    .select('*')
    .eq('id', id)
    .single();

  if (findError || !userProfile) {
    throw new Error(`User not found`);
  }

  return userProfile;
}
