import { stringify } from 'querystring';
import { getAssignableUsers } from '../data-access/auth.repository';
import { supabase } from '../utils/database';
import { randomBytes } from 'crypto';

export class AuthService {
  static async register(
    email: string,
    password: string,
    firstName: string,
    lastName: string,
    companyName?: string,
    inviteCode?: string,
  ) {
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;
    if (!passwordRegex.test(password)) {
      throw new Error(
        'Password must be at least 8 characters long and include uppercase, lowercase, and a number.',
      );
    }

    let companyId: string | null = null;
    let role: string = '';

    if (companyName) {
      // creating new company
      const { data: company, error: companyErr } = await supabase
        .from('companies')
        .insert({ name: companyName })
        .select()
        .single();
      if (companyErr) throw companyErr;
      companyId = company.id;
      role = 'admin';
    } else if (inviteCode) {
      const { data: codeRow, error: codeErr } = await supabase
        .from('codes')
        .select('company_id, is_valid, expires_at, role')
        .eq('code', inviteCode)
        .single();
      if (codeErr || !codeRow || !codeRow.is_valid) {
        throw new Error('Invalid or expired code');
      }
      if (!codeRow.role) throw new Error('Invite code missing role');

      companyId = codeRow.company_id;
      role = codeRow.role;
    } else {
      throw new Error('Must provide companyName or inviteCode');
    }

    const { data: signUpData, error: signUpError } =
      await supabase.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
      });
    if (signUpError || !signUpData.user) throw signUpError;

    const userId = signUpData.user.id;

    // Update profile info
    const { error: profileErr } = await supabase
      .from('profiles')
      .update({
        first_name: firstName,
        last_name: lastName,
        role,
        company_id: companyId,
      })
      .eq('id', userId);
    if (profileErr) throw profileErr;

    // Invalidate invite code
    if (inviteCode) {
      await supabase
        .from('codes')
        .update({ is_valid: false, used_by: userId, used_at: new Date() })
        .eq('code', inviteCode);
    }

    return { userId, companyId, role };
  }

  static async login(email: string, password: string) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) throw error;
    return { user: data.user, session: data.session };
  }

  static async getAssignableUsers(
    role: string[],
    companyId: string,
    startTime: string,
    endTime: string,
  ) {
    return await getAssignableUsers(
      role as string[],
      companyId as string,
      startTime as string,
      endTime as string,
    );
  }

  static async generateInviteCode(userId: string, role: string) {
    const { data: profile, error: profileErr } = await supabase
      .from('profiles')
      .select('id, role, company_id')
      .eq('id', userId)
      .single();

    if (profileErr || !profile) throw new Error('User not found');
    if (profile.role !== 'admin')
      throw new Error('Only admins can generate codes');

    const code = randomBytes(4).toString('hex').toUpperCase();
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 24);

    const { data, error } = await supabase
      .from('codes')
      .insert({
        code,
        company_id: profile.company_id,
        expires_at: expiresAt.toISOString(),
        role,
      })
      .select()
      .single();

    if (error) throw error;
    return { code: data.code, expiresAt };
  }

  static async getProfile(userId: string) {
    const { data, error } = await supabase
      .from('profiles')
      .select(
        `
        *,
        company:companies!profiles_company_id_fkey(name)
      `,
      )
      .eq('id', userId)
      .single();

    if (error || !data) throw error || new Error('Profile not found');

    const profile = {
      ...data,
      company_name: data.company?.name ?? null,
    };
    delete profile.company;

    return profile;
  }
}
