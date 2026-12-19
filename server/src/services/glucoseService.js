const GlucoseReading = require('../models/GlucoseReading');
const User = require('../models/User');
const DoctorPatientRequest = require('../models/DoctorPatientRequest');
const notificationService = require('./notificationService');
const { AppError } = require('../utils/errors');
const { findOwnedRecord } = require('../utils/ownership');
const { buildDateRangeFilter, resolveTimestamp } = require('../utils/dateRange');

/**
 * Shared statistics computation for glucose readings relative to a user's target range.
 */
function calculateGlucoseStats(readings, targetMin = 70, targetMax = 180) {
  if (readings.length === 0) {
    return {
      timeInRange: 0,
      hba1cEstimate: 0,
      average: 0,
      high: 0,
      low: 0,
      inRange: 0,
      total: 0,
      targetMin,
      targetMax,
    };
  }

  const inRange = readings.filter((r) => r.value >= targetMin && r.value <= targetMax).length;
  const high = readings.filter((r) => r.value > targetMax).length;
  const low = readings.filter((r) => r.value < targetMin).length;
  const avg = readings.reduce((sum, r) => sum + r.value, 0) / readings.length;
  const hba1c = Number(((avg + 46.7) / 28.7).toFixed(1));

  return {
    timeInRange: Math.round((inRange / readings.length) * 100),
    hba1cEstimate: hba1c,
    average: Math.round(avg),
    high,
    low,
    inRange,
    total: readings.length,
    targetMin,
    targetMax,
  };
}

async function verifyDoctorPatientLink(doctorId, patientId) {
  const [doctor, patient, linked] = await Promise.all([
    User.findById(doctorId).select('role isDemo'),
    User.findById(patientId).select('role isDemo'),
    DoctorPatientRequest.findOne({
      doctorId,
      patientId,
      status: 'approved',
    }),
  ]);

  if (!linked) {
    throw new AppError('You are not linked to this patient.', 403);
  }

  if (!doctor || !patient || Boolean(doctor.isDemo) !== Boolean(patient.isDemo)) {
    throw new AppError('Access denied. Demo accounts can only access synthetic demo records.', 403);
  }
}

function buildReadingQuery(userId, { startDate, endDate, type } = {}) {
  const query = { userId };
  const dateFilter = buildDateRangeFilter(startDate, endDate);
  if (dateFilter) query.timestamp = dateFilter;
  if (type) query.type = type;
  return query;
}

async function getAll(userId, filters = {}) {
  const query = buildReadingQuery(userId, filters);
  return GlucoseReading.find(query).sort({ timestamp: -1 });
}

async function create(userId, payload) {
  const resolvedTimestamp = resolveTimestamp(payload);
  if (!resolvedTimestamp) {
    throw new AppError('Invalid timestamp or date/time provided.', 400);
  }

  const reading = await GlucoseReading.create({
    userId,
    value: Number(payload.value),
    type: payload.type,
    timestamp: resolvedTimestamp,
    notes: payload.notes || '',
  });

  if (reading.value > 250 || reading.value < 70) {
    await notificationService.createGlucoseAlert(userId, reading.value, reading.type);
  }

  return reading;
}

async function update(userId, id, payload) {
  const reading = await findOwnedRecord(GlucoseReading, id, userId, 'Glucose reading');

  if (payload.value !== undefined) reading.value = Number(payload.value);
  if (payload.type !== undefined) reading.type = payload.type;
  if (payload.notes !== undefined) reading.notes = payload.notes;

  if (payload.timestamp || payload.date) {
    const resolvedTimestamp = resolveTimestamp(payload);
    if (!resolvedTimestamp) {
      throw new AppError('Invalid timestamp or date/time provided.', 400);
    }
    reading.timestamp = resolvedTimestamp;
  }

  await reading.save();
  return reading;
}

async function remove(userId, id) {
  const reading = await findOwnedRecord(GlucoseReading, id, userId, 'Glucose reading');
  await reading.deleteOne();
  return { message: 'Deleted successfully.' };
}

async function getStats(userId, filters = {}) {
  const [user, readings] = await Promise.all([
    User.findById(userId).select('targetMin targetMax'),
    GlucoseReading.find(buildReadingQuery(userId, filters)).select('value'),
  ]);

  const targetMin = user ? user.targetMin : 70;
  const targetMax = user ? user.targetMax : 180;
  return calculateGlucoseStats(readings, targetMin, targetMax);
}

async function getPatientReadings(doctorId, patientId, filters = {}) {
  await verifyDoctorPatientLink(doctorId, patientId);
  return GlucoseReading.find(buildReadingQuery(patientId, filters)).sort({ timestamp: -1 });
}

async function getPatientStats(doctorId, patientId, filters = {}) {
  await verifyDoctorPatientLink(doctorId, patientId);
  const [patient, readings] = await Promise.all([
    User.findById(patientId).select('targetMin targetMax'),
    GlucoseReading.find(buildReadingQuery(patientId, filters)).select('value'),
  ]);

  const targetMin = patient ? patient.targetMin : 70;
  const targetMax = patient ? patient.targetMax : 180;
  return calculateGlucoseStats(readings, targetMin, targetMax);
}

module.exports = {
  calculateGlucoseStats,
  verifyDoctorPatientLink,
  getAll,
  create,
  update,
  remove,
  getStats,
  getPatientReadings,
  getPatientStats,
};
