import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { DbProfile } from '@/lib/database';
import { registerUser, loginUser, fetchProfile } from '@/lib/database';

interface AuthContextType {
  user: DbProfile | null;
  loading: boolean;
  needsOnboarding: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string, momSince?: number) => Promise<void>;
  logout: () => void;
  completeOnboarding: () => void;
  refreshUser: () => Promise<void>;
  error: string | null;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  needsOnboarding: false,
  login: async () => {},
  register: async () => {},
  logout: () => {},
  completeOnboarding: () => {},
  refreshUser: async () => {},
  error: null,
  clearError: () => {},
});

export function useAuth() {
  return useContext(AuthContext);
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<DbProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Restore session from localStorage — never show questionnaire on restore
  useEffect(() => {
    const stored = localStorage.getItem('tinytrade_user_id');
    if (stored) {
      fetchProfile(stored)
        .then((profile) => {
          setUser(profile);
          // Don't re-show questionnaire on page reload / login restore
          setNeedsOnboarding(false);
        })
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
      // Don't show questionnaire on login — only on first signup
      setNeedsOnboarding(false);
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
      setNeedsOnboarding(true); // New users always need onboarding
      localStorage.setItem('tinytrade_user_id', profile.id);
    } catch (err: any) {
      setError(err.message || 'Registration failed');
      throw err;
    }
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    setNeedsOnboarding(false);
    localStorage.removeItem('tinytrade_user_id');
  }, []);

  const completeOnboarding = useCallback(() => {
    setNeedsOnboarding(false);
    // Refresh user profile from DB
    if (user) {
      fetchProfile(user.id).then(setUser).catch(console.error);
    }
  }, [user]);

  const refreshUser = useCallback(async () => {
    if (user) {
      const updated = await fetchProfile(user.id);
      setUser(updated);
    }
  }, [user]);

  const clearError = useCallback(() => setError(null), []);

  return (
    <AuthContext.Provider value={{
      user, loading, needsOnboarding,
      login, register, logout, completeOnboarding, refreshUser,
      error, clearError,
    }}>
      {children}
    </AuthContext.Provider>
  );
}
