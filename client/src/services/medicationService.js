// ============================================
// GlycoTrack AI - Medication Service
// ============================================

import API from './api';

export const medicationService = {
  getAll: (params = {}) => API.get('/medications', { params }),
  add: (data) => API.post('/medications', data),
  update: (id, data) => API.put(`/medications/${id}`, data),
  markTaken: (id, taken = true) => API.put(`/medications/${id}/taken`, { taken }),
  remove: (id) => API.delete(`/medications/${id}`),
  getAdherence: (params = {}) => API.get('/medications/adherence', { params }),
};
