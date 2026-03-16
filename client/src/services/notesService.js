// ============================================
// GlycoTrack AI - Doctor Notes Service
// ============================================

import API from './api';

export const notesService = {
  createNote: (patientId, note) => API.post('/notes', { patientId, note }),
  getPatientNotes: (patientId) => API.get(`/notes/${patientId}`),
  getDoctorNotes: () => API.get('/notes'),
};
