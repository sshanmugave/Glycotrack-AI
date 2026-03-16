// ============================================
// GlycoTrack AI - Doctor Notes Controller
// Handles doctor notes for patients
// ============================================

const { v4: uuidv4 } = require('uuid');
const db = require('../data/mockData');

// Doctor creates a note for a patient
exports.createNote = (req, res) => {
  const doctorId = req.user.id;
  const { patientId, note } = req.body;

  if (!patientId || !note) {
    return res.status(400).json({ error: 'Patient ID and note are required.' });
  }

  // Verify doctor is linked to patient
  const linked = db.doctorPatientRequests.find(
    (r) => r.doctorId === doctorId && r.patientId === patientId && r.status === 'approved'
  );
  if (!linked) {
    return res.status(403).json({ error: 'You are not linked to this patient.' });
  }

  const doctor = db.users.find((u) => u.id === doctorId);

  const newNote = {
    id: uuidv4(),
    doctorId,
    patientId,
    doctorName: doctor?.name || 'Unknown',
    note,
    createdAt: new Date().toISOString(),
  };

  db.doctorNotes.push(newNote);
  res.status(201).json(newNote);
};

// Get notes for a specific patient (doctor or patient can view)
exports.getPatientNotes = (req, res) => {
  const { patientId } = req.params;
  const userId = req.user.id;
  const userRole = req.user.role;

  // Verify access: either the patient themselves or a linked doctor
  if (userRole === 'patient' && userId !== patientId) {
    return res.status(403).json({ error: 'Access denied.' });
  }

  if (userRole === 'doctor') {
    const linked = db.doctorPatientRequests.find(
      (r) => r.doctorId === userId && r.patientId === patientId && r.status === 'approved'
    );
    if (!linked) {
      return res.status(403).json({ error: 'You are not linked to this patient.' });
    }
  }

  const notes = db.doctorNotes
    .filter((n) => n.patientId === patientId)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  res.json(notes);
};

// Get all notes written by a doctor
exports.getDoctorNotes = (req, res) => {
  const doctorId = req.user.id;
  const notes = db.doctorNotes
    .filter((n) => n.doctorId === doctorId)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json(notes);
};
