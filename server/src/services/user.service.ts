import { pool } from '../utils/database';
import { findUser } from '../utils/find';

export class UserService {
  static async changeUserRole(userId: string, newRole: string) {
    const user = await findUser('profiles', userId);
    if (user.role === newRole) {
      throw new Error(`Error: User already has this role`);
    } else if (user.role === 'admin') {
      throw new Error(`Error: Admins can not be demoted`);
    }
    const result = await pool.query(
      `UPDATE profiles SET role = $1 WHERE id = $2`,
      [newRole, userId],
    );

    if (result.rowCount === 0) {
      throw new Error(`Error: User could not be updated`);
    }
  }

  /**
   * Everyone in the company except `excludeId`. It is null for an API key,
   * which has no profile of its own to leave out.
   */
  static async getEmployees(companyId: string, excludeId: string | null) {
    // Exclude password_hash — it lives on profiles now and must not be
    // returned to the client (this endpoint returns a raw array).
    const { rows } = await pool.query(
      `SELECT id, email, first_name, last_name, role, employment_type,
              company_id, created_at
       FROM profiles
       WHERE company_id = $1 AND ($2::uuid IS NULL OR id <> $2::uuid)`,
      [companyId, excludeId],
    );

    return rows;
  }
}
