// ============================================
// GlycoTrack AI - Appointment Routes
// ============================================

const express = require('express');
const router = express.Router();
const { authMiddleware, roleMiddleware } = require('../middleware/auth');
const appointmentController = require('../controllers/appointmentController');

// All routes require authentication
router.use(authMiddleware);

// Patient books an appointment
router.post('/', roleMiddleware('patient'), appointmentController.create);

// Doctor views their appointments
router.get('/doctor', roleMiddleware('doctor'), appointmentController.getDoctorAppointments);

// Patient views their appointments
router.get('/patient', roleMiddleware('patient'), appointmentController.getPatientAppointments);

// Update appointment status (doctor or patient)
router.put('/update-status/:id', appointmentController.updateStatus);

module.exports = router;
