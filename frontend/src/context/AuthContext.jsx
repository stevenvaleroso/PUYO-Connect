import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const STORAGE_KEY = 'puyo_auth_session';
const AuthContext = createContext(null);

function readSavedSession() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    return parsed?.token && parsed?.user ? parsed : null;
  } catch {
    return null;
  }
}

function buildApiBaseUrl() {
  const rawBaseUrl = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/+$/, '');
  return rawBaseUrl.endsWith('/api') ? rawBaseUrl : `${rawBaseUrl}/api`;
}

export function getStoredAuthToken() {
  return readSavedSession()?.token || null;
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => readSavedSession());
  const [authNotice, setAuthNotice] = useState('');

  const login = async (username, password) => {
    const baseUrl = buildApiBaseUrl();
    const res = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
    const data = await res.json();
    if (!res.ok || !data.success || !data.token || !data.user) {
      throw new Error(data.message || 'Sign in failed.');
    }
    const nextSession = { token: data.token, user: data.user };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextSession));
    setSession(nextSession);
    setAuthNotice('');
    return data.user;
  };

  const logout = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setSession(null);
  }, []);

  const updateUser = useCallback((user) => {
    const current = readSavedSession();
    if (!current) return;
    const nextSession = { ...current, user: { ...current.user, ...user } };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextSession));
    setSession(nextSession);
  }, []);

  useEffect(() => {
    const handleAuthExpired = () => {
      localStorage.removeItem(STORAGE_KEY);
      setSession(null);
      setAuthNotice('Your sign-in session is no longer valid. Sign in again, then retry the upload.');
    };
    window.addEventListener('puyo-auth-expired', handleAuthExpired);
    return () => window.removeEventListener('puyo-auth-expired', handleAuthExpired);
  }, []);

  const value = useMemo(
    () => ({
      user: session?.user || null,
      token: session?.token || null,
      authNotice,
      login,
      logout,
      updateUser,
    }),
    [session, authNotice, logout, updateUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}