// ============================================
// GlycoTrack AI - Glucose Service
// ============================================

import API from './api';

export const glucoseService = {
  getAll: (params = {}) => API.get('/glucose', { params }),
  add: (data) => API.post('/glucose', data),
  update: (id, data) => API.put(`/glucose/${id}`, data),
  remove: (id) => API.delete(`/glucose/${id}`),
  getStats: (params = {}) => API.get('/glucose/stats', { params }),
  getPatientReadings: (patientId, params = {}) =>
    API.get(`/glucose/patient/${patientId}`, { params }),
  getPatientStats: (patientId, params = {}) =>
    API.get(`/glucose/patient/${patientId}/stats`, { params }),
};
