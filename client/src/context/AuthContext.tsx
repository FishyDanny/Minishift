import React, { createContext, useContext, useState, useEffect } from 'react';
import { getUser, setUser, type SessionUser } from '../utils/sessionUtils';

type AuthContextType = {
  user: SessionUser | null;
  // eslint-disable-next-line no-unused-vars
  login: (u: SessionUser) => void;
  logout: () => void;
};

const AuthContext = createContext<AuthContextType>({
  user: null,
  login: () => {},
  logout: () => {},
});

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUserState] = useState<SessionUser | null>(getUser());

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'user') setUserState(getUser());
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const login = (u: SessionUser) => {
    setUser(u);
    setUserState(u);
  };

  const logout = () => {
    setUser(null);
    setUserState(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
