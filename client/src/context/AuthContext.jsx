// ============================================
// GlycoTrack AI - Auth Context
// Global authentication state management
// ============================================

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authService } from '../services/authService';

const AuthContext = createContext(null);

function clearStoredAuth() {
  localStorage.removeItem('glycotrack_token');
  localStorage.removeItem('glycotrack_user');
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  const clearSession = useCallback(() => {
    setUser(null);
    setToken(null);
    clearStoredAuth();
  }, []);

  // Validate and hydrate session from backend on mount
  useEffect(() => {
    let active = true;

    async function hydrateSession() {
      const savedToken = localStorage.getItem('glycotrack_token');
      const savedUserRaw = localStorage.getItem('glycotrack_user');

      if (!savedToken) {
        clearStoredAuth();
        if (active) setLoading(false);
        return;
      }

      if (savedUserRaw) {
        try {
          const parsed = JSON.parse(savedUserRaw);
          if (active && parsed) {
            setUser(parsed);
            setToken(savedToken);
          }
        } catch {
          clearStoredAuth();
        }
      }

      try {
        const { data } = await authService.getProfile();
        if (active) {
          setUser(data);
          setToken(savedToken);
          localStorage.setItem('glycotrack_user', JSON.stringify(data));
        }
      } catch {
        if (active) {
          clearSession();
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    hydrateSession();

    const handleUnauthorized = () => {
      clearSession();
    };
    window.addEventListener('glycotrack:unauthorized', handleUnauthorized);

    return () => {
      active = false;
      window.removeEventListener('glycotrack:unauthorized', handleUnauthorized);
    };
  }, [clearSession]);

  const login = async (email, password) => {
    const { data } = await authService.login(email, password);
    setToken(data.token);
    setUser(data.user);
    localStorage.setItem('glycotrack_token', data.token);
    localStorage.setItem('glycotrack_user', JSON.stringify(data.user));
    return data;
  };

  const logout = async () => {
    try {
      if (token) {
        await authService.logout();
      }
    } catch {
      // Ignore logout network error when clearing client session
    } finally {
      clearSession();
    }
  };

  const updateUser = (updatedUser) => {
    setUser(updatedUser);
    localStorage.setItem('glycotrack_user', JSON.stringify(updatedUser));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        login,
        logout,
        updateUser,
        isAuthenticated: Boolean(token && user),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
