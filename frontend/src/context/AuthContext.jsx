import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  api,
  clearTokens,
  DEMO_USER,
  getStoredToken,
  isDemoMode,
  setDemoMode,
  storeTokens,
} from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [demoMode, setDemoState] = useState(isDemoMode());

  useEffect(() => {
    async function bootstrap() {
      // Handle OAuth 2.0 redirect callback tokens if present
      const params = new URLSearchParams(window.location.search);
      const oauthAccess = params.get('access_token');
      const oauthRefresh = params.get('refresh_token');
      if (oauthAccess) {
        setDemoMode(false);
        setDemoState(false);
        storeTokens(oauthAccess, oauthRefresh);
        window.history.replaceState({}, document.title, window.location.pathname);
      }

      if (isDemoMode()) {
        setUser(DEMO_USER);
        setDemoState(true);
        setLoading(false);
        return;
      }

      const token = getStoredToken();
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const profile = await api.me();
        setUser(profile);
      } catch {
        clearTokens();
        setUser(null);
      } finally {
        setLoading(false);
      }
    }
    bootstrap();
  }, []);

  const login = async (email, password) => {
    setDemoMode(false);
    setDemoState(false);
    const data = await api.login(email, password);
    storeTokens(data.access_token, data.refresh_token);
    setUser(data.user);
    return data.user;
  };

  const register = async (payload) => {
    setDemoMode(false);
    setDemoState(false);
    const data = await api.register(payload);
    storeTokens(data.access_token, data.refresh_token);
    setUser(data.user);
    return data.user;
  };

  const enterDemoMode = () => {
    clearTokens();
    setDemoMode(true);
    setDemoState(true);
    setUser(DEMO_USER);
  };

  const logout = () => {
    clearTokens();
    setDemoState(false);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, demoMode, login, register, enterDemoMode, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
