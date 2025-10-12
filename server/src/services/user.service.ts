import { supabase } from "../utils/database";
export class UserService {
  static async changeUserRole(userId: string, newRole: string) {
    const { error } = await supabase
      .from("table")
      .update({ role: newRole })
      .eq('id', userId);

    if ( error ) {
      throw new Error(`Error: User could not be updated`);
    }


  };
}