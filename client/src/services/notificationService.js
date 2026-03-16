// ============================================
// GlycoTrack AI - Notification Service
// ============================================

import API from './api';

export const notificationService = {
  getDoctorNotifications: () => API.get('/notifications/doctor'),
  getUnreadCount: () => API.get('/notifications/unread-count'),
  markRead: (id) => API.put(`/notifications/read/${id}`),
};
