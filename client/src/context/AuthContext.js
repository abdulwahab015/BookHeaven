import { createContext } from 'react';

export const AuthContext = createContext(null);

export function decodeJwtPayload(token) {
  const base64Url = token.split('.')[1];
  if (!base64Url) throw new Error('Invalid JWT format');

  const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
  const json = atob(base64);
  return JSON.parse(json);
}

