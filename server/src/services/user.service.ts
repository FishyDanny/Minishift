import { supabase } from "../utils/database";
export class UserService {
  static async changeUserRole(userId: string, newRole: string) {
    const { error } = await supabase
      .from("profiles")
      .update({ role: newRole })
      .eq('id', userId);

    if ( error ) {
      throw new Error(`Error: User could not be updated`);
    }
  };

  static async getEmployees(companyId: string, userId: string) {
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .eq('company_id', companyId)
      .neq('id', userId);
    
    if ( error ) {
      throw new Error(`Error: Employees can not be found`);
    }

    return data;
  };
}