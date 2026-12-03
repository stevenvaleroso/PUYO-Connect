import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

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

export function getStoredAuthToken() {
  return readSavedSession()?.token || null;
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => readSavedSession());

  const login = async (username, password) => {
    const baseUrl = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/+$/, '');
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
    return data.user;
  };

  const logout = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setSession(null);
  }, []);

  useEffect(() => {
    const handleAuthExpired = () => logout();
    window.addEventListener('puyo-auth-expired', handleAuthExpired);
    return () => window.removeEventListener('puyo-auth-expired', handleAuthExpired);
  }, [logout]);

  const value = useMemo(
    () => ({
      user: session?.user || null,
      token: session?.token || null,
      login,
      logout,
    }),
    [session, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}