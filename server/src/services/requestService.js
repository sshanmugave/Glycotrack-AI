const User = require('../models/User');
const DoctorPatientRequest = require('../models/DoctorPatientRequest');
const GlucoseReading = require('../models/GlucoseReading');
const Medication = require('../models/Medication');
const { AppError } = require('../utils/errors');

async function sendRequest(patientId, doctorId) {
  const [patient, doctor] = await Promise.all([
    User.findById(patientId).select('role isDemo'),
    User.findOne({ _id: doctorId, role: 'doctor' }).select('role isDemo'),
  ]);

  if (!doctor) {
    throw new AppError('Doctor not found.', 404);
  }
  if (!patient || Boolean(patient.isDemo) !== Boolean(doctor.isDemo)) {
    throw new AppError(
      'Demo accounts can only link with synthetic demo clinicians.',
      403
    );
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

async function getAllDoctors(requester = null) {
  const scopeFilter = requester?.isDemo
    ? { isDemo: true }
    : { isDemo: { $ne: true } };

  return User.find({ role: 'doctor', ...scopeFilter })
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
  const [doctor, requests] = await Promise.all([
    User.findById(doctorId).select('isDemo'),
    DoctorPatientRequest.find({ doctorId })
      .populate('patientId', 'name email diabetesType isDemo')
      .sort({ createdAt: -1 }),
  ]);

  const doctorIsDemo = Boolean(doctor?.isDemo);

  return requests
    .filter((reqDoc) => reqDoc.patientId && Boolean(reqDoc.patientId.isDemo) === doctorIsDemo)
    .map((reqDoc) => {
      const obj = reqDoc.toJSON();
      const pat = reqDoc.patientId;
      return {
        ...obj,
        patientId: String(pat._id),
        patientName: pat.name || 'Unknown',
        patientEmail: pat.email || '',
        diabetesType: pat.diabetesType || '',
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

  const [doctor, patient] = await Promise.all([
    User.findById(doctorId).select('isDemo'),
    User.findById(request.patientId).select('isDemo'),
  ]);
  if (!doctor || !patient || Boolean(doctor.isDemo) !== Boolean(patient.isDemo)) {
    throw new AppError('Access denied across demo and non-demo scopes.', 403);
  }

  request.status = status;
  await request.save();
  return request;
}

async function getLinkedPatients(doctorId) {
  const [doctor, approved] = await Promise.all([
    User.findById(doctorId).select('isDemo'),
    DoctorPatientRequest.find({
      doctorId,
      status: 'approved',
    }).populate('patientId'),
  ]);

  const doctorIsDemo = Boolean(doctor?.isDemo);

  const patients = await Promise.all(
    approved.map(async (reqDoc) => {
      const patient = reqDoc.patientId;
      if (!patient || Boolean(patient.isDemo) !== doctorIsDemo) return null;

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
