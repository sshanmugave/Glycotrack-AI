// ============================================
// GlycoTrack AI - Meal Service
// ============================================

import API from './api';

export const mealService = {
  getAll: () => API.get('/meals'),
  add: (data) => API.post('/meals', data),
  remove: (id) => API.delete(`/meals/${id}`),
  estimateCarbs: (description) => API.post('/meals/estimate', { description }),
};
