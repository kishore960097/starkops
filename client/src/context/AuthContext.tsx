import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { getMeApi, loginApi, updateMeApi } from '../api/auth';
import { disconnectSocket } from '../api/socket';
import type { User } from '../types/auth';

interface AuthContextValue {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  updateProfile: (payload: { name?: string; title?: string }) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('starkops-token'));
  const [user, setUser] = useState<User | null>(() => {
    try {
      const raw = localStorage.getItem('starkops-user');
      return raw ? (JSON.parse(raw) as User) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState<boolean>(Boolean(localStorage.getItem('starkops-token')));

  const logout = useCallback(() => {
    localStorage.removeItem('starkops-token');
    localStorage.removeItem('starkops-user');
    disconnectSocket();
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    const onUnauthorized = () => logout();
    window.addEventListener('starkops:unauthorized', onUnauthorized);
    return () => window.removeEventListener('starkops:unauthorized', onUnauthorized);
  }, [logout]);

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }
    let active = true;
    getMeApi()
      .then((me) => {
        if (active) {
          setUser(me);
          localStorage.setItem('starkops-user', JSON.stringify(me));
        }
      })
      .catch(() => {
        if (active) logout();
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token, logout]);

  const login = async (email: string, password: string) => {
    const res = await loginApi(email, password);
    localStorage.setItem('starkops-token', res.token);
    localStorage.setItem('starkops-user', JSON.stringify(res.user));
    setToken(res.token);
    setUser(res.user);
  };

  const updateProfile = async (payload: { name?: string; title?: string }) => {
    const updated = await updateMeApi(payload);
    localStorage.setItem('starkops-user', JSON.stringify(updated));
    setUser(updated);
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, logout, updateProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
