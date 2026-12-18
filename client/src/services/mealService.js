// ============================================
// GlycoTrack AI - Meal Service
// ============================================

import API from './api';

export const mealService = {
  getAll: (params = {}) => API.get('/meals', { params }),
  add: (data) => API.post('/meals', data),
  update: (id, data) => API.put(`/meals/${id}`, data),
  remove: (id) => API.delete(`/meals/${id}`),
  estimateCarbs: (description) => API.post('/meals/estimate', { description }),
};
