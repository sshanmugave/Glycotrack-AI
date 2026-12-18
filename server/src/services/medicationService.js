const Medication = require('../models/Medication');
const { findOwnedRecord } = require('../utils/ownership');
const { buildStringDateRangeFilter } = require('../utils/dateRange');

async function getAll(userId, { startDate, endDate } = {}) {
  const query = { userId };
  const dateFilter = buildStringDateRangeFilter(startDate, endDate);
  if (dateFilter) query.date = dateFilter;

  return Medication.find(query).sort({ date: -1, scheduledTime: 1 });
}

async function create(userId, payload) {
  const dosage = (payload.dosage || payload.dose || '').trim();
  const date = payload.date || new Date().toISOString().split('T')[0];

  return Medication.create({
    userId,
    name: payload.name,
    dosage,
    frequency: payload.frequency || 'Once Daily',
    scheduledTime: payload.scheduledTime,
    date,
    taken: false,
    takenAt: null,
    notes: payload.notes || '',
  });
}

async function update(userId, id, payload) {
  const med = await findOwnedRecord(Medication, id, userId, 'Medication');

  if (payload.name !== undefined) med.name = payload.name;
  if (payload.dosage !== undefined || payload.dose !== undefined) {
    med.dosage = (payload.dosage || payload.dose).trim();
  }
  if (payload.frequency !== undefined) med.frequency = payload.frequency;
  if (payload.scheduledTime !== undefined) med.scheduledTime = payload.scheduledTime;
  if (payload.date !== undefined) med.date = payload.date;
  if (payload.notes !== undefined) med.notes = payload.notes;
  if (payload.taken !== undefined) {
    med.taken = Boolean(payload.taken);
    med.takenAt = med.taken ? new Date() : null;
  }

  await med.save();
  return med;
}

async function markTaken(userId, id, taken = true) {
  const med = await findOwnedRecord(Medication, id, userId, 'Medication');
  med.taken = Boolean(taken);
  med.takenAt = med.taken ? new Date() : null;
  await med.save();
  return med;
}

async function remove(userId, id) {
  const med = await findOwnedRecord(Medication, id, userId, 'Medication');
  await med.deleteOne();
  return { message: 'Deleted successfully.' };
}

async function getAdherence(userId, { startDate, endDate } = {}) {
  const query = { userId };
  const dateFilter = buildStringDateRangeFilter(startDate, endDate);
  if (dateFilter) query.date = dateFilter;

  const meds = await Medication.find(query).select('taken');
  if (meds.length === 0) {
    return { adherencePercent: 0, taken: 0, total: 0 };
  }

  const taken = meds.filter((m) => m.taken).length;
  return {
    adherencePercent: Math.round((taken / meds.length) * 100),
    taken,
    total: meds.length,
  };
}

module.exports = {
  getAll,
  create,
  update,
  markTaken,
  remove,
  getAdherence,
};
