// ============================================
// GlycoTrack AI - Medication Controller
// CRUD operations for medication reminders
// ============================================

const { v4: uuidv4 } = require('uuid');
const db = require('../data/mockData');

// Get all medications for current user
exports.getAll = (req, res) => {
  const meds = db.medications
    .filter((m) => m.userId === req.user.id)
    .sort((a, b) => new Date(b.date) - new Date(a.date));
  res.json(meds);
};

// Add a new medication
exports.add = (req, res) => {
  const { name, dose, scheduledTime } = req.body;

  if (!name || !dose || !scheduledTime) {
    return res.status(400).json({ error: 'Name, dose, and scheduled time are required.' });
  }

  const med = {
    id: uuidv4(),
    userId: req.user.id,
    name,
    dose,
    scheduledTime,
    taken: false,
    date: new Date().toISOString().split('T')[0],
  };

  db.medications.push(med);
  res.status(201).json(med);
};

// Mark medication as taken
exports.markTaken = (req, res) => {
  const med = db.medications.find(
    (m) => m.id === req.params.id && m.userId === req.user.id
  );
  if (!med) {
    return res.status(404).json({ error: 'Medication not found.' });
  }
  med.taken = true;
  res.json(med);
};

// Delete a medication
exports.remove = (req, res) => {
  const index = db.medications.findIndex(
    (m) => m.id === req.params.id && m.userId === req.user.id
  );
  if (index === -1) {
    return res.status(404).json({ error: 'Medication not found.' });
  }
  db.medications.splice(index, 1);
  res.json({ message: 'Deleted successfully.' });
};

// Get adherence stats
exports.getAdherence = (req, res) => {
  const meds = db.medications.filter((m) => m.userId === req.user.id);
  if (meds.length === 0) {
    return res.json({ adherencePercent: 0, taken: 0, total: 0 });
  }
  const taken = meds.filter((m) => m.taken).length;
  res.json({
    adherencePercent: Math.round((taken / meds.length) * 100),
    taken,
    total: meds.length,
  });
};
