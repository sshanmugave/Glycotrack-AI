// ============================================
// GlycoTrack AI - Appointment Service
// ============================================

import API from './api';

export const appointmentService = {
  // Patient books appointment
  create: (data) => API.post('/appointments', data),

  // Doctor views appointments
  getDoctorAppointments: () => API.get('/appointments/doctor'),

  // Patient views appointments
  getPatientAppointments: () => API.get('/appointments/patient'),

  // Update status (complete, cancel, etc.)
  updateStatus: (id, status) => API.put(`/appointments/update-status/${id}`, { status }),
};
