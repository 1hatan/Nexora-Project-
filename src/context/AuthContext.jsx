import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authApi, setAuthToken } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);

  const checkSession = useCallback(async () => {
    try {
      const res = await authApi.me();
      setAdmin(res.data?.admin || null);
    } catch {
      setAuthToken(null);
      setAdmin(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkSession();
  }, [checkSession]);

  useEffect(() => {
    const onUnauthorized = () => {
      setAuthToken(null);
      setAdmin(null);
    };
    window.addEventListener('nexora:unauthorized', onUnauthorized);
    return () => window.removeEventListener('nexora:unauthorized', onUnauthorized);
  }, []);

  const login = async (email, password) => {
    const res = await authApi.login({ email, password });
    if (res.data?.token) {
      setAuthToken(res.data.token);
    }
    setAdmin(res.data.admin);
    return res;
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } catch {
      // Clear local session regardless
    } finally {
      setAuthToken(null);
      setAdmin(null);
    }
  };

  const updateAdmin = (next) => setAdmin((prev) => ({ ...prev, ...next }));

  return (
    <AuthContext.Provider value={{ admin, loading, isAuthenticated: Boolean(admin), login, logout, checkSession, updateAdmin }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
