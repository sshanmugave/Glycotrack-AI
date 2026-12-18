// ============================================
// GlycoTrack AI - Activity Service
// ============================================

import API from './api';

export const activityService = {
  getAll: (params = {}) => API.get('/activities', { params }),
  add: (data) => API.post('/activities', data),
  update: (id, data) => API.put(`/activities/${id}`, data),
  remove: (id) => API.delete(`/activities/${id}`),
  getWeeklyStats: (params = {}) => API.get('/activities/weekly', { params }),
};
