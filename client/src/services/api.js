// ============================================
// GlycoTrack AI - Axios API Instance
// Centralized HTTP client with auth interceptor
// ============================================

import axios from 'axios';

const API = axios.create({
  baseURL: '/api',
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

// Handle 401 responses globally
API.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('glycotrack_token');
      localStorage.removeItem('glycotrack_user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default API;
