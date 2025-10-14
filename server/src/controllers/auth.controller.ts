import { Request, Response } from 'express';
import { supabase } from '../utils/database';
import { randomBytes } from 'crypto';
import { AuthenticationService } from '../services/auth.service';

export const register = async (req: Request, res: Response) => {
  const { email, password, firstName, lastName, companyName, inviteCode } =
    req.body;

  try {
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;
    if (!passwordRegex.test(password)) {
      throw new Error(
        'Password must be at least 8 characters long and include uppercase, lowercase, and a number.'
      );
    }

    // create user in supabase auth
    const { data: signUpData, error: signUpError } =
      await supabase.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
      });
    if (signUpError || !signUpData.user) throw signUpError;

    const userId = signUpData.user.id;
    let companyId: string | null = null;
    let role: 'admin' | 'employee' = 'employee';

    // company creation or joining
    if (companyName) {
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
        .select('company_id, is_valid, expires_at')
        .eq('code', inviteCode)
        .single();
      if (codeErr || !codeRow || !codeRow.is_valid) {
        throw new Error('Invalid or expired code');
      }
      companyId = codeRow.company_id;

      // invalidate code
      await supabase
        .from('codes')
        .update({ is_valid: false, used_by: userId, used_at: new Date() })
        .eq('code', inviteCode);
    } else {
      throw new Error('Must provide companyName or inviteCode');
    }

    // update profile info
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

    return res.json({
      message: 'Registration successful',
      userId,
      companyId,
      role,
    });
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    console.error('Registration error:', errorMsg);
    return res.status(400).json({ error: errorMsg });
  }
};

export const login = async (req: Request, res: Response) => {
  const { email, password } = req.body;
  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) throw error;

    return res.json({ user: data.user, session: data.session });
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    return res.status(401).json({ error: errorMsg });
  }
};

export const generateInviteCode = async (req: Request, res: Response) => {
  const { userId } = req.body;

  try {
    // Get user's profile and ensure they are admin
    const { data: profile, error: profileErr } = await supabase
      .from('profiles')
      .select('id, role, company_id')
      .eq('id', userId)
      .single();

    if (profileErr || !profile) throw new Error('User not found');
    if (profile.role !== 'admin')
      throw new Error('Only admins can generate codes');

    // Generate random 8-character code
    const code = randomBytes(4).toString('hex').toUpperCase();

    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 24); // expires in 24 hours

    // Insert into codes table
    const { data, error } = await supabase
      .from('codes')
      .insert({
        code,
        company_id: profile.company_id,
        expires_at: expiresAt.toISOString(),
      })
      .select()
      .single();

    if (error) throw error;

    return res.json({ code: data.code, expiresAt });
  } catch (err: any) {
    console.error('Code generation failed:', err);
    return res.status(400).json({ error: err.message || JSON.stringify(err) });
  }
};

export const getProfile = async (req: Request, res: Response) => {
  const { userId } = req.body;

  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();
    if (error || !data) throw error || new Error('Profile not found');
    res.json(data);
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    res.status(400).json({ error: errorMsg });
  }
};

export async function getAssignableUsers (req: Request, res: Response) {
  try {
    const { role, companyId } = req.query;
    const profile = await AuthenticationService.getAssignableUsers(role as string, companyId as string);
    res.status(200).json({success: true, data: profile})
  } catch (err) {
    res.status(400).json({success: false, error: err.message});
  }
}