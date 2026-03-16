// ============================================
// GlycoTrack AI - Activity Service
// ============================================

import API from './api';

export const activityService = {
  getAll: () => API.get('/activities'),
  add: (data) => API.post('/activities', data),
  remove: (id) => API.delete(`/activities/${id}`),
  getWeeklyStats: () => API.get('/activities/weekly'),
};
