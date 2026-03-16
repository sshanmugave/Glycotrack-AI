// ============================================
// GlycoTrack AI - Glucose Routes
// ============================================

const express = require('express');
const router = express.Router();
const glucoseController = require('../controllers/glucoseController');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');

router.get('/', authMiddleware, glucoseController.getAll);
router.post('/', authMiddleware, glucoseController.add);
router.delete('/:id', authMiddleware, glucoseController.remove);
router.get('/stats', authMiddleware, glucoseController.getStats);

// Doctor routes for viewing patient data
router.get('/patient/:patientId', authMiddleware, roleMiddleware('doctor'), glucoseController.getPatientReadings);
router.get('/patient/:patientId/stats', authMiddleware, roleMiddleware('doctor'), glucoseController.getPatientStats);

module.exports = router;
