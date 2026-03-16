// ============================================
// GlycoTrack AI - Glucose Service
// ============================================

import API from './api';

export const glucoseService = {
  getAll: () => API.get('/glucose'),
  add: (data) => API.post('/glucose', data),
  remove: (id) => API.delete(`/glucose/${id}`),
  getStats: () => API.get('/glucose/stats'),
};
