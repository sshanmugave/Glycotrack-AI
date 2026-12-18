// ============================================
// GlycoTrack AI - Appointment Service
// ============================================

import API from './api';

export const appointmentService = {
  create: (data) => API.post('/appointments', data),
  getDoctorAppointments: (params = {}) => API.get('/appointments/doctor', { params }),
  getPatientAppointments: (params = {}) => API.get('/appointments/patient', { params }),
  update: (id, data) => API.put(`/appointments/${id}`, data),
  updateStatus: (id, status) => API.put(`/appointments/update-status/${id}`, { status }),
  remove: (id) => API.delete(`/appointments/${id}`),
};
