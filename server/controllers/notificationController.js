// ============================================
// GlycoTrack AI - Notification Controller
// Handles doctor alerts for critical glucose readings
// ============================================

const { v4: uuidv4 } = require('uuid');
const db = require('../data/mockData');

// Get notifications for a doctor
exports.getDoctorNotifications = (req, res) => {
  const doctorId = req.user.id;

  // Get linked patient IDs
  const linkedPatientIds = db.doctorPatientRequests
    .filter((r) => r.doctorId === doctorId && r.status === 'approved')
    .map((r) => r.patientId);

  const notifications = db.notifications
    .filter((n) => n.doctorId === doctorId || linkedPatientIds.includes(n.patientId))
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  res.json(notifications);
};

// Mark notification as read
exports.markRead = (req, res) => {
  const { id } = req.params;
  const index = db.notifications.findIndex((n) => n.id === id);
  if (index === -1) {
    return res.status(404).json({ error: 'Notification not found.' });
  }
  db.notifications[index].read = true;
  res.json(db.notifications[index]);
};

// Get unread count for doctor
exports.getUnreadCount = (req, res) => {
  const doctorId = req.user.id;

  const linkedPatientIds = db.doctorPatientRequests
    .filter((r) => r.doctorId === doctorId && r.status === 'approved')
    .map((r) => r.patientId);

  const count = db.notifications.filter(
    (n) => (n.doctorId === doctorId || linkedPatientIds.includes(n.patientId)) && !n.read
  ).length;

  // Also count pending requests
  const pendingRequests = db.doctorPatientRequests.filter(
    (r) => r.doctorId === doctorId && r.status === 'pending'
  ).length;

  res.json({ unreadNotifications: count, pendingRequests });
};

/**
 * Utility: generate a doctor notification when a critical glucose reading is logged.
 * Called internally from the glucose controller.
 */
exports.createGlucoseAlert = (userId, glucoseValue, glucoseType) => {
  const patient = db.users.find((u) => u.id === userId);
  if (!patient) return;

  // Find all linked doctors for this patient
  const linkedDoctorIds = db.doctorPatientRequests
    .filter((r) => r.patientId === userId && r.status === 'approved')
    .map((r) => r.doctorId);

  const alertType = glucoseValue > 250 ? 'critical-high' : 'critical-low';
  const message = glucoseValue > 250
    ? `⚠️ CRITICAL HIGH: ${patient.name}'s glucose reading is ${glucoseValue} mg/dL (${glucoseType}).`
    : `⚠️ CRITICAL LOW: ${patient.name}'s glucose reading is ${glucoseValue} mg/dL (${glucoseType}).`;

  linkedDoctorIds.forEach((doctorId) => {
    db.notifications.push({
      id: uuidv4(),
      doctorId,
      patientId: userId,
      patientName: patient.name,
      type: alertType,
      message,
      glucoseValue,
      read: false,
      createdAt: new Date().toISOString(),
    });
  });
};
