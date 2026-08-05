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

// getUser is called during render all over the app, and its result is used in
// hook dependency arrays. Parsing on every call returned a fresh object each
// render, which made those deps change every time and spun effects into
// infinite fetch loops. Cache the parse against the raw string so an unchanged
// session keeps the same object identity.
let cachedRaw: string | null = null;
let cachedUser: SessionUser | null = null;

export const getUser = (): SessionUser | null => {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw === cachedRaw) return cachedUser;
    cachedRaw = raw;
    cachedUser = raw ? (JSON.parse(raw) as SessionUser) : null;
    return cachedUser;
  } catch {
    cachedRaw = null;
    cachedUser = null;
    return null;
  }
};

export const setUser = (u: SessionUser | null) => {
  if (!u) {
    localStorage.removeItem(KEY);
  } else {
    localStorage.setItem(KEY, JSON.stringify(u));
  }
  // Refresh the cache immediately so callers in the same tick see the write.
  cachedRaw = localStorage.getItem(KEY);
  cachedUser = u;
};

export const isLoggedIn = () => Boolean(getUser());
