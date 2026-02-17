import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { DbProfile } from '@/lib/database';
import { registerUser, loginUser, loginWithGoogle as loginWithGoogleDb, logoutUser, fetchProfile, ensureProfile } from '@/lib/database';
import { supabase } from '@/lib/supabase';

interface AuthContextType {
  user: DbProfile | null;
  loading: boolean;
  needsOnboarding: boolean;
  isAdmin: boolean;
  login: (email: string, password: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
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
  isAdmin: false,
  login: async () => {},
  loginWithGoogle: async () => {},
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

  // Track the Supabase auth user ID separately so we can load the profile
  // in a second useEffect (avoids deadlocks from calling DB inside onAuthStateChange)
  const [authUserId, setAuthUserId] = useState<string | null>(null);
  const authUserRef = useRef<{ id: string; email?: string; user_metadata?: Record<string, any> } | null>(null);

  // ── Effect 1: Track Supabase auth state (lightweight, no DB calls) ────
  useEffect(() => {
    let isMounted = true;

    // getUser() validates token with the Supabase auth server and refreshes
    // it if expired. Unlike getSession(), it doesn't return stale tokens.
    supabase.auth.getUser().then(({ data: { user: authUser } }) => {
      if (!isMounted) return;
      if (authUser) {
        authUserRef.current = authUser;
        setAuthUserId(authUser.id);
      } else {
        setLoading(false);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (!isMounted) return;

        if (!session?.user) {
          // Signed out or no session
          authUserRef.current = null;
          setAuthUserId(null);
          setUser(null);
          setNeedsOnboarding(false);
          setLoading(false);
          return;
        }

        // New sign-in (login or email confirmation redirect)
        // Update the auth user so Effect 2 loads the profile
        authUserRef.current = session.user;
        setAuthUserId(session.user.id);
      }
    );

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // ── Effect 2: Load profile whenever authUserId changes ────────────────
  useEffect(() => {
    if (!authUserId) return;

    let cancelled = false;

    const loadProfile = async () => {
      const authUser = authUserRef.current;
      if (!authUser) return;

      try {
        const profile = await ensureProfile(authUser);
        if (cancelled) return;
        setUser(profile);
        if (!profile.onboarded) setNeedsOnboarding(true);
      } catch (err) {
        console.error('[Auth] Failed to load profile:', err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadProfile();

    return () => { cancelled = true; };
  }, [authUserId]);

  const login = useCallback(async (email: string, password: string) => {
    setError(null);
    try {
      const profile = await loginUser(email, password);
      setUser(profile);
      setNeedsOnboarding(!profile.onboarded);
    } catch (err: any) {
      setError(err.message || 'Login failed');
      throw err;
    }
  }, []);

  const loginWithGoogle = useCallback(async () => {
    setError(null);
    try {
      await loginWithGoogleDb();
      // OAuth redirects to Google — no further code runs here.
      // On redirect back, onAuthStateChange fires SIGNED_IN and Effect 2 loads profile.
    } catch (err: any) {
      setError(err.message || 'Google sign-in failed');
      throw err;
    }
  }, []);

  const register = useCallback(async (name: string, email: string, password: string) => {
    setError(null);
    try {
      await registerUser(name, email, password);
    } catch (err: any) {
      setError(err.message || 'Registration failed');
      throw err;
    }
  }, []);

  const logout = useCallback(async () => {
    try { await logoutUser(); } catch { /* force local sign-out */ }
    setUser(null);
    setNeedsOnboarding(false);
  }, []);

  const completeOnboarding = useCallback(() => {
    setNeedsOnboarding(false);
    if (user) fetchProfile(user.id).then(setUser).catch(console.error);
  }, [user]);

  const refreshUser = useCallback(async () => {
    if (user) {
      const updated = await fetchProfile(user.id);
      setUser(updated);
    }
  }, [user]);

  const clearError = useCallback(() => setError(null), []);

  const isAdmin = user?.role === 'admin';

  return (
    <AuthContext.Provider value={{
      user, loading, needsOnboarding, isAdmin,
      login, loginWithGoogle, register, logout, completeOnboarding, refreshUser,
      error, clearError,
    }}>
      {children}
    </AuthContext.Provider>
  );
}
