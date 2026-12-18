const Notification = require('../models/Notification');
const DoctorPatientRequest = require('../models/DoctorPatientRequest');
const User = require('../models/User');
const { findOwnedRecord } = require('../utils/ownership');

async function getDoctorNotifications(doctorId) {
  return Notification.find({ doctorId }).sort({ createdAt: -1 });
}

async function markRead(doctorId, notificationId) {
  const notification = await findOwnedRecord(
    Notification,
    notificationId,
    doctorId,
    'Notification',
    'doctorId'
  );
  notification.read = true;
  await notification.save();
  return notification;
}

async function getUnreadCount(doctorId) {
  const [unreadNotifications, pendingRequests] = await Promise.all([
    Notification.countDocuments({ doctorId, read: false }),
    DoctorPatientRequest.countDocuments({ doctorId, status: 'pending' }),
  ]);

  return { unreadNotifications, pendingRequests };
}

/**
 * Generates notifications for linked doctors when a patient logs an out-of-bounds reading.
 */
async function createGlucoseAlert(patientId, glucoseValue, glucoseType) {
  const patient = await User.findById(patientId).select('name');
  if (!patient) return;

  const links = await DoctorPatientRequest.find({
    patientId,
    status: 'approved',
  }).select('doctorId');

  if (links.length === 0) return;

  const alertType = glucoseValue > 250 ? 'critical-high' : 'critical-low';
  const label = glucoseValue > 250 ? 'CRITICAL HIGH' : 'CRITICAL LOW';
  const message = `${label}: ${patient.name}'s glucose reading is ${glucoseValue} mg/dL (${glucoseType}).`;

  const docs = links.map((link) => ({
    doctorId: link.doctorId,
    patientId,
    patientName: patient.name,
    type: alertType,
    message,
    glucoseValue,
    read: false,
  }));

  await Notification.insertMany(docs);
}

module.exports = {
  getDoctorNotifications,
  markRead,
  getUnreadCount,
  createGlucoseAlert,
};
