const DoctorNote = require('../models/DoctorNote');
const User = require('../models/User');
const { verifyDoctorPatientLink } = require('./glucoseService');
const { AppError } = require('../utils/errors');

async function createNote(doctorId, { patientId, note }) {
  await verifyDoctorPatientLink(doctorId, patientId);

  const doctor = await User.findById(doctorId).select('name');
  return DoctorNote.create({
    doctorId,
    patientId,
    doctorName: doctor?.name || 'Unknown',
    note,
  });
}

async function getPatientNotes(userId, userRole, patientId) {
  if (userRole === 'patient') {
    if (String(userId) !== String(patientId)) {
      throw new AppError('Access denied.', 403);
    }
  } else if (userRole === 'doctor') {
    await verifyDoctorPatientLink(userId, patientId);
  } else {
    throw new AppError('Insufficient permissions.', 403);
  }

  return DoctorNote.find({ patientId }).sort({ createdAt: -1 });
}

async function getDoctorNotes(doctorId) {
  return DoctorNote.find({ doctorId }).sort({ createdAt: -1 });
}

module.exports = {
  createNote,
  getPatientNotes,
  getDoctorNotes,
};
