import { useMemo, useState } from 'react';
import { AuthContext, decodeJwtPayload } from './AuthContext';

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const token = localStorage.getItem('token');
    if (!token) return null;
    try {
      return decodeJwtPayload(token);
    } catch {
      localStorage.removeItem('token');
      return null;
    }
  });

  const login = (token) => {
    localStorage.setItem('token', token);
    try {
      setUser(decodeJwtPayload(token));
    } catch {
      localStorage.removeItem('token');
      setUser(null);
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
  };

  const value = useMemo(() => ({ user, login, logout }), [user]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

