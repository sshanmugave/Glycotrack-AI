// ============================================
// GlycoTrack AI - Auth Service
// ============================================

import API from './api';

export const authService = {
  login: (email, password) => API.post('/auth/login', { email, password }),
  logout: () => API.post('/auth/logout'),
  getProfile: () => API.get('/auth/profile'),
  updateProfile: (data) => API.put('/auth/profile', data),
};
