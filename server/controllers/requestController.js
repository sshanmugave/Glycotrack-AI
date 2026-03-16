// ============================================
// GlycoTrack AI - Doctor-Patient Request Controller
// Handles linking patients to doctors
// ============================================

const { v4: uuidv4 } = require('uuid');
const db = require('../data/mockData');

// Patient sends a request to a doctor
exports.sendRequest = (req, res) => {
  const { doctorId } = req.body;
  const patientId = req.user.id;

  if (!doctorId) {
    return res.status(400).json({ error: 'Doctor ID is required.' });
  }

  // Verify doctor exists
  const doctor = db.users.find((u) => u.id === doctorId && u.role === 'doctor');
  if (!doctor) {
    return res.status(404).json({ error: 'Doctor not found.' });
  }

  // Check for existing request
  const existing = db.doctorPatientRequests.find(
    (r) => r.patientId === patientId && r.doctorId === doctorId && r.status !== 'rejected'
  );
  if (existing) {
    return res.status(400).json({ error: 'Request already exists.' });
  }

  const request = {
    id: uuidv4(),
    patientId,
    doctorId,
    status: 'pending',
    createdAt: new Date().toISOString(),
  };

  db.doctorPatientRequests.push(request);
  res.status(201).json(request);
};

// Doctor views their requests
exports.getDoctorRequests = (req, res) => {
  const doctorId = req.user.id;
  const requests = db.doctorPatientRequests
    .filter((r) => r.doctorId === doctorId)
    .map((r) => {
      const patient = db.users.find((u) => u.id === r.patientId);
      return {
        ...r,
        patientName: patient?.name || 'Unknown',
        patientEmail: patient?.email || '',
        diabetesType: patient?.diabetesType || '',
      };
    })
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json(requests);
};

// Doctor updates request status (approve/reject)
exports.updateRequestStatus = (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  const doctorId = req.user.id;

  if (!['approved', 'rejected'].includes(status)) {
    return res.status(400).json({ error: 'Status must be "approved" or "rejected".' });
  }

  const index = db.doctorPatientRequests.findIndex(
    (r) => r.id === id && r.doctorId === doctorId
  );
  if (index === -1) {
    return res.status(404).json({ error: 'Request not found.' });
  }

  db.doctorPatientRequests[index].status = status;
  res.json(db.doctorPatientRequests[index]);
};

// Get all doctors (for patients to browse and send requests)
exports.getAllDoctors = (req, res) => {
  const doctors = db.users
    .filter((u) => u.role === 'doctor')
    .map(({ password, ...doc }) => doc);
  res.json(doctors);
};

// Get patient's own requests
exports.getPatientRequests = (req, res) => {
  const patientId = req.user.id;
  const requests = db.doctorPatientRequests
    .filter((r) => r.patientId === patientId)
    .map((r) => {
      const doctor = db.users.find((u) => u.id === r.doctorId);
      return {
        ...r,
        doctorName: doctor?.name || 'Unknown',
        specialization: doctor?.specialization || '',
        hospitalName: doctor?.hospitalName || '',
      };
    })
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json(requests);
};

// Get linked patients for a doctor
exports.getLinkedPatients = (req, res) => {
  const doctorId = req.user.id;
  const approvedRequests = db.doctorPatientRequests.filter(
    (r) => r.doctorId === doctorId && r.status === 'approved'
  );

  const patients = approvedRequests.map((r) => {
    const patient = db.users.find((u) => u.id === r.patientId);
    if (!patient) return null;

    // Get latest glucose reading
    const latestGlucose = db.glucoseReadings
      .filter((g) => g.userId === patient.id)
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))[0];

    // Get medication adherence
    const patientMeds = db.medications.filter((m) => m.userId === patient.id);
    const takenMeds = patientMeds.filter((m) => m.taken).length;
    const adherence = patientMeds.length > 0 ? Math.round((takenMeds / patientMeds.length) * 100) : 0;

    const { password, ...patientData } = patient;
    return {
      ...patientData,
      latestGlucose: latestGlucose?.value || null,
      latestGlucoseTime: latestGlucose?.timestamp || null,
      medicationAdherence: adherence,
      linkedSince: r.createdAt,
    };
  }).filter(Boolean);

  res.json(patients);
};
