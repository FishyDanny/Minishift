import { supabase } from "../utils/database";
import { findUser } from "../utils/find";

export class UserService {
  static async changeUserRole(userId: string, newRole: string) {
    const user = await findUser("profiles", userId);
    if (user.role === newRole) {
      throw new Error(`Error: User already has this role`);
    } else if (user.role === "admin") {
      throw new Error(`Error: Admins can not be demoted`);
    }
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