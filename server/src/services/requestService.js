const User = require('../models/User');
const DoctorPatientRequest = require('../models/DoctorPatientRequest');
const GlucoseReading = require('../models/GlucoseReading');
const Medication = require('../models/Medication');
const { AppError } = require('../utils/errors');

async function sendRequest(patientId, doctorId) {
  const doctor = await User.findOne({ _id: doctorId, role: 'doctor' });
  if (!doctor) {
    throw new AppError('Doctor not found.', 404);
  }

  const existing = await DoctorPatientRequest.findOne({
    patientId,
    doctorId,
    status: { $ne: 'rejected' },
  });
  if (existing) {
    throw new AppError('Request already exists.', 400);
  }

  return DoctorPatientRequest.create({
    patientId,
    doctorId,
    status: 'pending',
  });
}

async function getAllDoctors() {
  return User.find({ role: 'doctor' })
    .select('name specialization hospitalName doctorUniqueId')
    .sort({ name: 1 });
}

async function getPatientRequests(patientId) {
  const requests = await DoctorPatientRequest.find({ patientId })
    .populate('doctorId', 'name specialization hospitalName doctorUniqueId')
    .sort({ createdAt: -1 });

  return requests.map((reqDoc) => {
    const obj = reqDoc.toJSON();
    const doc = reqDoc.doctorId;
    return {
      ...obj,
      doctorId: doc ? String(doc._id) : obj.doctorId,
      doctorName: doc?.name || 'Unknown',
      specialization: doc?.specialization || '',
      hospitalName: doc?.hospitalName || '',
    };
  });
}

async function getDoctorRequests(doctorId) {
  const requests = await DoctorPatientRequest.find({ doctorId })
    .populate('patientId', 'name email diabetesType')
    .sort({ createdAt: -1 });

  return requests.map((reqDoc) => {
    const obj = reqDoc.toJSON();
    const pat = reqDoc.patientId;
    return {
      ...obj,
      patientId: pat ? String(pat._id) : obj.patientId,
      patientName: pat?.name || 'Unknown',
      patientEmail: pat?.email || '',
      diabetesType: pat?.diabetesType || '',
    };
  });
}

async function updateRequestStatus(doctorId, requestId, status) {
  const request = await DoctorPatientRequest.findById(requestId);
  if (!request) {
    throw new AppError('Request not found.', 404);
  }
  if (String(request.doctorId) !== String(doctorId)) {
    throw new AppError('Access denied. You cannot update this request.', 403);
  }

  request.status = status;
  await request.save();
  return request;
}

async function getLinkedPatients(doctorId) {
  const approved = await DoctorPatientRequest.find({
    doctorId,
    status: 'approved',
  }).populate('patientId');

  const patients = await Promise.all(
    approved.map(async (reqDoc) => {
      const patient = reqDoc.patientId;
      if (!patient) return null;

      const [latestGlucose, meds] = await Promise.all([
        GlucoseReading.findOne({ userId: patient._id }).sort({ timestamp: -1 }),
        Medication.find({ userId: patient._id }).select('taken'),
      ]);

      const takenMeds = meds.filter((m) => m.taken).length;
      const adherence = meds.length > 0 ? Math.round((takenMeds / meds.length) * 100) : 0;

      return {
        ...patient.toJSON(),
        latestGlucose: latestGlucose?.value ?? null,
        latestGlucoseTime: latestGlucose?.timestamp ?? null,
        medicationAdherence: adherence,
        linkedSince: reqDoc.createdAt,
      };
    })
  );

  return patients.filter(Boolean);
}

module.exports = {
  sendRequest,
  getAllDoctors,
  getPatientRequests,
  getDoctorRequests,
  updateRequestStatus,
  getLinkedPatients,
};
