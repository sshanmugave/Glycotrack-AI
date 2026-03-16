// ============================================
// GlycoTrack AI - Doctor Notes Routes
// ============================================

const express = require('express');
const router = express.Router();
const { authMiddleware, roleMiddleware } = require('../middleware/auth');
const notesController = require('../controllers/notesController');

// All routes require authentication
router.use(authMiddleware);

// Doctor creates a note
router.post('/', roleMiddleware('doctor'), notesController.createNote);

// Get notes for a specific patient (doctor or patient)
router.get('/:patientId', notesController.getPatientNotes);

// Get all notes by a doctor
router.get('/', roleMiddleware('doctor'), notesController.getDoctorNotes);

module.exports = router;
