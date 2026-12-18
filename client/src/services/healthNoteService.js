// ============================================
// GlycoTrack AI - Personal Health Notes Service
// ============================================

import API from './api';

export const healthNoteService = {
  getAll: (params = {}) => API.get('/health-notes', { params }),
  create: (data) => API.post('/health-notes', data),
  update: (id, data) => API.put(`/health-notes/${id}`, data),
  remove: (id) => API.delete(`/health-notes/${id}`),
};
