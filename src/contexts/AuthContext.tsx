import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { DbProfile } from '@/lib/database';
import { registerUser, loginUser, fetchProfile } from '@/lib/database';

interface AuthContextType {
  user: DbProfile | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string, momSince?: number) => Promise<void>;
  logout: () => void;
  error: string | null;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  login: async () => {},
  register: async () => {},
  logout: () => {},
  error: null,
  clearError: () => {},
});

export function useAuth() {
  return useContext(AuthContext);
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<DbProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Restore session from localStorage
  useEffect(() => {
    const stored = localStorage.getItem('tinytrade_user_id');
    if (stored) {
      fetchProfile(stored)
        .then((profile) => setUser(profile))
        .catch(() => localStorage.removeItem('tinytrade_user_id'))
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    setError(null);
    try {
      const profile = await loginUser(email, password);
      setUser(profile);
      localStorage.setItem('tinytrade_user_id', profile.id);
    } catch (err: any) {
      setError(err.message || 'Login failed');
      throw err;
    }
  }, []);

  const register = useCallback(async (name: string, email: string, password: string, momSince?: number) => {
    setError(null);
    try {
      const profile = await registerUser(name, email, password, momSince);
      setUser(profile);
      localStorage.setItem('tinytrade_user_id', profile.id);
    } catch (err: any) {
      setError(err.message || 'Registration failed');
      throw err;
    }
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    localStorage.removeItem('tinytrade_user_id');
  }, []);

  const clearError = useCallback(() => setError(null), []);

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, error, clearError }}>
      {children}
    </AuthContext.Provider>
  );
}
