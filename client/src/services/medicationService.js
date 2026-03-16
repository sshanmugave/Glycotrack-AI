// ============================================
// GlycoTrack AI - Medication Service
// ============================================

import API from './api';

export const medicationService = {
  getAll: () => API.get('/medications'),
  add: (data) => API.post('/medications', data),
  markTaken: (id) => API.put(`/medications/${id}/taken`),
  remove: (id) => API.delete(`/medications/${id}`),
  getAdherence: () => API.get('/medications/adherence'),
};
