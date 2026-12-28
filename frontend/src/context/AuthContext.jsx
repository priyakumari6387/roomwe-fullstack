import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authService, studentService, getToken, setToken } from '../services/api';
import { disconnectSocket } from '../services/socket';
import { toProfile } from '../services/adapters';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);       // { id, email, role, createdAt }
  const [profile, setProfile] = useState(null); // UI-shaped profile (see toProfile)
  const [loading, setLoading] = useState(!!getToken());

  /** Fetches the student's profile + preferences (each may legitimately be missing -> 404). */
  const fetchProfile = useCallback(async (u) => {
    if (u.role !== 'STUDENT') {
      return {
        id: u.id,
        name: u.name || (u.email ? u.email.split('@')[0] : 'Landlord'),
        email: u.email || '',
        photo: null,
        role: u.role,
      };
    }
    const [p, pr] = await Promise.all([
      studentService.getProfile().catch(() => null),
      studentService.getPreferences().catch(() => null),
    ]);
    return toProfile(p?.data || {}, pr?.data || null, u);
  }, []);

  const bootstrap = useCallback(async () => {
    if (!getToken()) { setLoading(false); return; }
    try {
      const res = await authService.me();
      const u = res.data;
      const p = await fetchProfile(u);
      setProfile(p);
      setUser({ id: u.id, name: u.name, email: u.email, role: u.role, createdAt: u.createdAt });
    } catch {
      setToken(null);
      setUser(null);
      setProfile(null);
    } finally {
      setLoading(false);
    }
  }, [fetchProfile]);

  useEffect(() => { bootstrap(); }, [bootstrap]);

  const finishAuth = useCallback(async (data) => {
    setToken(data.token);
    const res = await authService.me();
    const u = res.data;
    const p = await fetchProfile(u);
    setProfile(p);
    setUser({ id: u.id, name: u.name, email: u.email, role: u.role, createdAt: u.createdAt });
    return u;
  }, [fetchProfile]);

  const login = useCallback(async (email, password) => {
    const res = await authService.login({ email: email.trim(), password });
    return finishAuth(res.data);
  }, [finishAuth]);

  const register = useCallback(async ({ name, email, password, role = 'STUDENT' }) => {
    const res = await authService.register({
      name: name.trim(),
      email: email.trim(),
      password,
      role,
    });
    return finishAuth(res.data);
  }, [finishAuth]);

  const logout = useCallback(async () => {
    try { await authService.logout(); } catch { /* token may already be invalid */ }
    disconnectSocket();
    setToken(null);
    setUser(null);
    setProfile(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (user) setProfile(await fetchProfile(user));
  }, [user, fetchProfile]);

  const value = useMemo(
    () => ({ user, profile, loading, isAuthenticated: !!user, login, register, logout, refreshProfile }),
    [user, profile, loading, login, register, logout, refreshProfile]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
