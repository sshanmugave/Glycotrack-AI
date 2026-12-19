const Notification = require('../models/Notification');
const DoctorPatientRequest = require('../models/DoctorPatientRequest');
const User = require('../models/User');
const { findOwnedRecord } = require('../utils/ownership');

async function getDoctorNotifications(doctorId) {
  const [doctor, notifications] = await Promise.all([
    User.findById(doctorId).select('isDemo'),
    Notification.find({ doctorId }).populate('patientId', 'isDemo').sort({ createdAt: -1 }),
  ]);
  const doctorIsDemo = Boolean(doctor?.isDemo);
  const scoped = notifications.filter(
    (n) => n.patientId && Boolean(n.patientId.isDemo) === doctorIsDemo
  );
  scoped.forEach((n) => {
    n.depopulate('patientId');
  });
  return scoped;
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
  const doctor = await User.findById(doctorId).select('isDemo');
  const doctorIsDemo = Boolean(doctor?.isDemo);

  const [notifications, requests] = await Promise.all([
    Notification.find({ doctorId, read: false }).populate('patientId', 'isDemo'),
    DoctorPatientRequest.find({ doctorId, status: 'pending' }).populate('patientId', 'isDemo'),
  ]);

  const unreadNotifications = notifications.filter(
    (n) => n.patientId && Boolean(n.patientId.isDemo) === doctorIsDemo
  ).length;
  const pendingRequests = requests.filter(
    (r) => r.patientId && Boolean(r.patientId.isDemo) === doctorIsDemo
  ).length;

  return { unreadNotifications, pendingRequests };
}

/**
 * Generates notifications for linked doctors when a patient logs an out-of-bounds reading.
 */
async function createGlucoseAlert(patientId, glucoseValue, glucoseType) {
  const patient = await User.findById(patientId).select('name isDemo');
  if (!patient) return;

  const links = await DoctorPatientRequest.find({
    patientId,
    status: 'approved',
  }).populate('doctorId', 'isDemo');

  const patientIsDemo = Boolean(patient.isDemo);
  const sameScopeLinks = links.filter(
    (link) => link.doctorId && Boolean(link.doctorId.isDemo) === patientIsDemo
  );
  if (sameScopeLinks.length === 0) return;

  const alertType = glucoseValue > 250 ? 'critical-high' : 'critical-low';
  const label = glucoseValue > 250 ? 'CRITICAL HIGH' : 'CRITICAL LOW';
  const message = `${label}: ${patient.name}'s glucose reading is ${glucoseValue} mg/dL (${glucoseType}).`;

  const docs = sameScopeLinks.map((link) => ({
    doctorId: link.doctorId._id,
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
