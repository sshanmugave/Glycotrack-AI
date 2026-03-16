// ============================================
// GlycoTrack AI - Doctor-Patient Request Routes
// ============================================

const express = require('express');
const router = express.Router();
const { authMiddleware, roleMiddleware } = require('../middleware/auth');
const requestController = require('../controllers/requestController');

// All routes require authentication
router.use(authMiddleware);

// Patient sends request to a doctor
router.post('/send', roleMiddleware('patient'), requestController.sendRequest);

// Patient views their own requests
router.get('/patient', roleMiddleware('patient'), requestController.getPatientRequests);

// Get all available doctors (for patient to browse)
router.get('/doctors', requestController.getAllDoctors);

// Doctor views their requests
router.get('/doctor', roleMiddleware('doctor'), requestController.getDoctorRequests);

// Doctor approves/rejects request
router.put('/update-status/:id', roleMiddleware('doctor'), requestController.updateRequestStatus);

// Doctor gets linked patients
router.get('/linked-patients', roleMiddleware('doctor'), requestController.getLinkedPatients);

module.exports = router;
