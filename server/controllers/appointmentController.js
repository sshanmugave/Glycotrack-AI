// ============================================
// GlycoTrack AI - Appointment Controller
// Handles scheduling and managing appointments
// ============================================

const { v4: uuidv4 } = require('uuid');
const db = require('../data/mockData');

// Book a new appointment
exports.create = (req, res) => {
  const { doctorId, date, time, type, notes } = req.body;
  const patientId = req.user.id;

  if (!doctorId || !date || !time) {
    return res.status(400).json({ error: 'Doctor, date, and time are required.' });
  }

  // Verify doctor exists and is linked
  const linked = db.doctorPatientRequests.find(
    (r) => r.patientId === patientId && r.doctorId === doctorId && r.status === 'approved'
  );
  if (!linked) {
    return res.status(400).json({ error: 'You must be linked with this doctor to book an appointment.' });
  }

  const doctor = db.users.find((u) => u.id === doctorId);
  const patient = db.users.find((u) => u.id === patientId);

  const appointment = {
    id: uuidv4(),
    patientId,
    doctorId,
    patientName: patient?.name || 'Unknown',
    doctorName: doctor?.name || 'Unknown',
    date,
    time,
    type: type || 'Consultation',
    status: 'scheduled',
    notes: notes || '',
    createdAt: new Date().toISOString(),
  };

  db.appointments.push(appointment);
  res.status(201).json(appointment);
};

// Get appointments for doctor
exports.getDoctorAppointments = (req, res) => {
  const doctorId = req.user.id;
  const appointments = db.appointments
    .filter((a) => a.doctorId === doctorId)
    .sort((a, b) => {
      const dateA = new Date(`${a.date}T${a.time}`);
      const dateB = new Date(`${b.date}T${b.time}`);
      return dateA - dateB;
    });
  res.json(appointments);
};

// Get appointments for patient
exports.getPatientAppointments = (req, res) => {
  const patientId = req.user.id;
  const appointments = db.appointments
    .filter((a) => a.patientId === patientId)
    .sort((a, b) => {
      const dateA = new Date(`${a.date}T${a.time}`);
      const dateB = new Date(`${b.date}T${b.time}`);
      return dateA - dateB;
    });
  res.json(appointments);
};

// Update appointment status (complete, cancel, in-progress)
exports.updateStatus = (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  const userId = req.user.id;

  const validStatuses = ['scheduled', 'in-progress', 'completed', 'cancelled'];
  if (!validStatuses.includes(status)) {
    return res.status(400).json({ error: `Status must be one of: ${validStatuses.join(', ')}` });
  }

  const index = db.appointments.findIndex(
    (a) => a.id === id && (a.doctorId === userId || a.patientId === userId)
  );
  if (index === -1) {
    return res.status(404).json({ error: 'Appointment not found.' });
  }

  db.appointments[index].status = status;
  res.json(db.appointments[index]);
};
