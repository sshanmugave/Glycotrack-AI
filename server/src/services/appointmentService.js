const Appointment = require('../models/Appointment');
const DoctorPatientRequest = require('../models/DoctorPatientRequest');
const User = require('../models/User');
const { AppError } = require('../utils/errors');

async function findAuthorizedAppointment(id, userId) {
  const appt = await Appointment.findById(id);
  if (!appt) {
    throw new AppError('Appointment not found.', 404);
  }

  const isPatient = String(appt.patientId) === String(userId);
  const isDoctor = appt.doctorId && String(appt.doctorId) === String(userId);
  if (!isPatient && !isDoctor) {
    throw new AppError('Access denied. You do not have permission for this appointment.', 403);
  }

  const [actor, patient] = await Promise.all([
    User.findById(userId).select('isDemo'),
    User.findById(appt.patientId).select('isDemo'),
  ]);
  if (!actor || !patient || Boolean(actor.isDemo) !== Boolean(patient.isDemo)) {
    throw new AppError('Access denied. Demo accounts can only access synthetic demo records.', 403);
  }

  return appt;
}

async function create(patientId, payload) {
  const patient = await User.findById(patientId).select('name isDemo');
  if (!patient) {
    throw new AppError('User not found.', 404);
  }

  let doctorId = null;
  let doctorName = payload.doctorName ? payload.doctorName.trim() : '';

  if (payload.doctorId) {
    const doctor = await User.findOne({ _id: payload.doctorId, role: 'doctor' }).select('name isDemo');
    if (!doctor) {
      throw new AppError('Doctor not found.', 404);
    }
    if (Boolean(patient.isDemo) !== Boolean(doctor.isDemo)) {
      throw new AppError('Demo accounts can only schedule with synthetic demo clinicians.', 403);
    }

    const linked = await DoctorPatientRequest.findOne({
      patientId,
      doctorId: payload.doctorId,
      status: 'approved',
    });
    if (!linked) {
      throw new AppError('You must be linked with this doctor to book a telemedicine appointment.', 403);
    }

    doctorId = doctor._id;
    doctorName = doctorName || doctor.name;
  }

  return Appointment.create({
    patientId,
    doctorId,
    patientName: patient.name,
    doctorName,
    date: payload.date,
    time: payload.time,
    type: payload.type || 'Consultation',
    status: 'scheduled',
    notes: payload.notes || '',
  });
}

function splitAndFilterAppointments(appointments, { timeframe, status } = {}) {
  let result = appointments;
  if (status) {
    result = result.filter((a) => a.status === status);
  }

  if (timeframe === 'upcoming' || timeframe === 'past') {
    const now = new Date();
    result = result.filter((a) => {
      const apptDateTime = new Date(`${a.date}T${a.time}:00`);
      const isFutureOrScheduled = apptDateTime >= now && a.status !== 'completed' && a.status !== 'cancelled';
      return timeframe === 'upcoming' ? isFutureOrScheduled : !isFutureOrScheduled;
    });
  }

  return result;
}

async function getPatientAppointments(patientId, filters = {}) {
  const appointments = await Appointment.find({ patientId }).sort({ date: 1, time: 1 });
  return splitAndFilterAppointments(appointments, filters);
}

async function getDoctorAppointments(doctorId, filters = {}) {
  const [doctor, appointments] = await Promise.all([
    User.findById(doctorId).select('isDemo'),
    Appointment.find({ doctorId }).populate('patientId', 'isDemo').sort({ date: 1, time: 1 }),
  ]);
  const doctorIsDemo = Boolean(doctor?.isDemo);
  const scoped = appointments.filter(
    (a) => a.patientId && Boolean(a.patientId.isDemo) === doctorIsDemo
  );
  // Restore string/ObjectId shape of patientId in returned documents cleanly
  scoped.forEach((a) => {
    a.depopulate('patientId');
  });
  return splitAndFilterAppointments(scoped, filters);
}

async function update(userId, id, payload) {
  const appt = await findAuthorizedAppointment(id, userId);

  // Only allow renaming doctorName when appointment is a personal (non-linked) entry
  if (payload.doctorName !== undefined && !appt.doctorId && String(appt.patientId) === String(userId)) {
    appt.doctorName = payload.doctorName;
  }
  if (payload.date !== undefined) appt.date = payload.date;
  if (payload.time !== undefined) appt.time = payload.time;
  if (payload.type !== undefined) appt.type = payload.type;
  if (payload.status !== undefined) appt.status = payload.status;
  if (payload.notes !== undefined) appt.notes = payload.notes;

  await appt.save();
  return appt;
}

async function updateStatus(userId, id, status) {
  const appt = await findAuthorizedAppointment(id, userId);
  appt.status = status;
  await appt.save();
  return appt;
}

async function remove(userId, id) {
  const appt = await findAuthorizedAppointment(id, userId);
  await appt.deleteOne();
  return { message: 'Appointment deleted successfully.' };
}

module.exports = {
  create,
  getPatientAppointments,
  getDoctorAppointments,
  update,
  updateStatus,
  remove,
};
