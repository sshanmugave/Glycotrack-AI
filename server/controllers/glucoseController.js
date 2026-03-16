// ============================================
// GlycoTrack AI - Glucose Controller
// CRUD operations for glucose readings
// ============================================

const { v4: uuidv4 } = require('uuid');
const db = require('../data/mockData');
const { createGlucoseAlert } = require('./notificationController');

// Get all glucose readings for current user
exports.getAll = (req, res) => {
  const readings = db.glucoseReadings
    .filter((g) => g.userId === req.user.id)
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  res.json(readings);
};

// Add a new glucose reading
exports.add = (req, res) => {
  const { value, type, timestamp } = req.body;

  if (!value || !type) {
    return res.status(400).json({ error: 'Value and type are required.' });
  }

  const reading = {
    id: uuidv4(),
    userId: req.user.id,
    value: Number(value),
    type,
    timestamp: timestamp || new Date().toISOString(),
  };

  db.glucoseReadings.push(reading);

  // Trigger doctor alert for critical readings
  if (reading.value > 250 || reading.value < 70) {
    createGlucoseAlert(req.user.id, reading.value, reading.type);
  }

  res.status(201).json(reading);
};

// Delete a glucose reading
exports.remove = (req, res) => {
  const index = db.glucoseReadings.findIndex(
    (g) => g.id === req.params.id && g.userId === req.user.id
  );
  if (index === -1) {
    return res.status(404).json({ error: 'Reading not found.' });
  }
  db.glucoseReadings.splice(index, 1);
  res.json({ message: 'Deleted successfully.' });
};

// Get statistics: time-in-range, HbA1c estimate, averages
exports.getStats = (req, res) => {
  const user = db.users.find((u) => u.id === req.user.id);
  const readings = db.glucoseReadings.filter((g) => g.userId === req.user.id);

  if (readings.length === 0) {
    return res.json({
      timeInRange: 0,
      hba1cEstimate: 0,
      average: 0,
      high: 0,
      low: 0,
      total: 0,
    });
  }

  const targetMin = user ? user.targetMin : 70;
  const targetMax = user ? user.targetMax : 180;

  const inRange = readings.filter((r) => r.value >= targetMin && r.value <= targetMax).length;
  const high = readings.filter((r) => r.value > targetMax).length;
  const low = readings.filter((r) => r.value < targetMin).length;
  const avg = readings.reduce((sum, r) => sum + r.value, 0) / readings.length;

  // eAG to HbA1c formula: HbA1c = (avg + 46.7) / 28.7
  const hba1c = ((avg + 46.7) / 28.7).toFixed(1);

  res.json({
    timeInRange: Math.round((inRange / readings.length) * 100),
    hba1cEstimate: parseFloat(hba1c),
    average: Math.round(avg),
    high,
    low,
    total: readings.length,
    targetMin,
    targetMax,
  });
};

// Doctor views a specific patient's glucose readings
exports.getPatientReadings = (req, res) => {
  const doctorId = req.user.id;
  const { patientId } = req.params;

  // Verify doctor is linked to patient
  const linked = db.doctorPatientRequests.find(
    (r) => r.doctorId === doctorId && r.patientId === patientId && r.status === 'approved'
  );
  if (!linked) {
    return res.status(403).json({ error: 'You are not linked to this patient.' });
  }

  const readings = db.glucoseReadings
    .filter((g) => g.userId === patientId)
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  res.json(readings);
};

// Doctor views a specific patient's stats
exports.getPatientStats = (req, res) => {
  const doctorId = req.user.id;
  const { patientId } = req.params;

  const linked = db.doctorPatientRequests.find(
    (r) => r.doctorId === doctorId && r.patientId === patientId && r.status === 'approved'
  );
  if (!linked) {
    return res.status(403).json({ error: 'You are not linked to this patient.' });
  }

  const patient = db.users.find((u) => u.id === patientId);
  const readings = db.glucoseReadings.filter((g) => g.userId === patientId);

  if (readings.length === 0) {
    return res.json({ timeInRange: 0, hba1cEstimate: 0, average: 0, high: 0, low: 0, total: 0 });
  }

  const targetMin = patient ? patient.targetMin : 70;
  const targetMax = patient ? patient.targetMax : 180;
  const inRange = readings.filter((r) => r.value >= targetMin && r.value <= targetMax).length;
  const high = readings.filter((r) => r.value > targetMax).length;
  const low = readings.filter((r) => r.value < targetMin).length;
  const avg = readings.reduce((sum, r) => sum + r.value, 0) / readings.length;
  const hba1c = ((avg + 46.7) / 28.7).toFixed(1);

  res.json({
    timeInRange: Math.round((inRange / readings.length) * 100),
    hba1cEstimate: parseFloat(hba1c),
    average: Math.round(avg),
    high,
    low,
    total: readings.length,
    targetMin,
    targetMax,
  });
};
