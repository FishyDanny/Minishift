export type SessionUser = {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  role?: 'employee' | 'team_leader' | 'manager' | 'admin';
  company_id?: string | null;
  company_name?: string;
};

const KEY = 'user';

export const getUser = (): SessionUser | null => {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as SessionUser) : null;
  } catch {
    return null;
  }
};

export const setUser = (u: SessionUser | null) => {
  if (!u) {
    localStorage.removeItem(KEY);
  } else {
    localStorage.setItem(KEY, JSON.stringify(u));
  }
};

export const isLoggedIn = () => Boolean(getUser());
