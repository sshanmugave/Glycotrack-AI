// ============================================
// GlycoTrack AI - Medication Routes
// ============================================

const express = require('express');
const router = express.Router();
const medicationController = require('../controllers/medicationController');
const { authMiddleware } = require('../middleware/auth');

router.get('/', authMiddleware, medicationController.getAll);
router.post('/', authMiddleware, medicationController.add);
router.put('/:id/taken', authMiddleware, medicationController.markTaken);
router.delete('/:id', authMiddleware, medicationController.remove);
router.get('/adherence', authMiddleware, medicationController.getAdherence);

module.exports = router;
