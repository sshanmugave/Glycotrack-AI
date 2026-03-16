// ============================================
// GlycoTrack AI - Auth Context
// Global authentication state management
// ============================================

import React, { createContext, useContext, useState, useEffect } from 'react';
import { authService } from '../services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  // Restore session from localStorage on mount
  useEffect(() => {
    const savedToken = localStorage.getItem('glycotrack_token');
    const savedUser = localStorage.getItem('glycotrack_user');
    if (savedToken && savedUser) {
      setToken(savedToken);
      setUser(JSON.parse(savedUser));
    }
    setLoading(false);
  }, []);

  const login = async (email, password) => {
    const { data } = await authService.login(email, password);
    setToken(data.token);
    setUser(data.user);
    localStorage.setItem('glycotrack_token', data.token);
    localStorage.setItem('glycotrack_user', JSON.stringify(data.user));
    return data;
  };

  const register = async (formData) => {
    const { data } = await authService.register(formData);
    setToken(data.token);
    setUser(data.user);
    localStorage.setItem('glycotrack_token', data.token);
    localStorage.setItem('glycotrack_user', JSON.stringify(data.user));
    return data;
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('glycotrack_token');
    localStorage.removeItem('glycotrack_user');
  };

  const updateUser = (updatedUser) => {
    setUser(updatedUser);
    localStorage.setItem('glycotrack_user', JSON.stringify(updatedUser));
  };

  return (
    <AuthContext.Provider
      value={{ user, token, loading, login, register, logout, updateUser, isAuthenticated: !!token }}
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
