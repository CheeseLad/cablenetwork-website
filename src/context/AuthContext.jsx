import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { fetchAuthSession, logoutSteamSession } from '../utils/steamAuth';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [authState, setAuthState] = useState({
    loading: true,
    authenticated: false,
    user: null,
    error: null,
  });
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    fetchAuthSession({ signal: controller.signal })
      .then((result) => {
        setAuthState({
          loading: false,
          authenticated: Boolean(result.authenticated),
          user: result.user || null,
          error: null,
        });
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setAuthState({
          loading: false,
          authenticated: false,
          user: null,
          error: err.message || 'Unable to verify Steam session.',
        });
      });

    return () => controller.abort();
  }, [reloadTick]);

  const refresh = useCallback(() => {
    setAuthState((prev) => ({
      ...prev,
      loading: true,
      error: null,
    }));
    setReloadTick((tick) => tick + 1);
  }, []);

  const clearSession = useCallback(() => {
    setAuthState({
      loading: false,
      authenticated: false,
      user: null,
      error: null,
    });
  }, []);

  const logout = useCallback(async ({ clearOnError = false } = {}) => {
    try {
      await logoutSteamSession();
      clearSession();
    } catch (err) {
      if (clearOnError) {
        clearSession();
      }
      throw err;
    }
  }, [clearSession]);

  const value = useMemo(
    () => ({
      ...authState,
      refresh,
      logout,
      clearSession,
    }),
    [authState, refresh, logout, clearSession]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
};

// eslint-disable-next-line react-refresh/only-export-components
export const useOptionalAuth = () => useContext(AuthContext);
