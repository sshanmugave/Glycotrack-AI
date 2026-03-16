// ============================================
// GlycoTrack AI - Request Service (Doctor-Patient Linking)
// ============================================

import API from './api';

export const requestService = {
  // Patient sends linking request to doctor
  sendRequest: (doctorId) => API.post('/requests/send', { doctorId }),

  // Get all available doctors
  getAllDoctors: () => API.get('/requests/doctors'),

  // Patient views their requests
  getPatientRequests: () => API.get('/requests/patient'),

  // Doctor views their requests
  getDoctorRequests: () => API.get('/requests/doctor'),

  // Doctor updates request status
  updateStatus: (id, status) => API.put(`/requests/update-status/${id}`, { status }),

  // Doctor gets linked patients
  getLinkedPatients: () => API.get('/requests/linked-patients'),
};
