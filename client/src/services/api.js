// ============================================
// GlycoTrack AI - Axios API Instance
// Centralized HTTP client with auth interceptor
// ============================================

import axios from 'axios';

export function resolveApiBaseUrl(rawUrl = import.meta.env.VITE_API_URL) {
  if (!rawUrl || !String(rawUrl).trim()) {
    return '/api';
  }

  const trimmed = String(rawUrl).trim().replace(/\/+$/, '');
  if (trimmed === '/api' || trimmed.endsWith('/api')) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.pathname === '' || parsed.pathname === '/') {
      return `${trimmed}/api`;
    }
    return trimmed;
  } catch {
    return trimmed;
  }
}

const API = axios.create({
  baseURL: resolveApiBaseUrl(),
  headers: { 'Content-Type': 'application/json' },
});

// Attach JWT token to every request
API.interceptors.request.use((config) => {
  const token = localStorage.getItem('glycotrack_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle 401 responses globally without breaking login error handling
API.interceptors.response.use(
  (response) => response,
  (error) => {
    const requestUrl = error.config?.url || '';
    const isAuthEndpoint =
      requestUrl.includes('/auth/login') || requestUrl.includes('/auth/register');

    if (error.response?.status === 401 && !isAuthEndpoint) {
      localStorage.removeItem('glycotrack_token');
      localStorage.removeItem('glycotrack_user');
      window.dispatchEvent(new Event('glycotrack:unauthorized'));
    }
    return Promise.reject(error);
  }
);

export default API;
