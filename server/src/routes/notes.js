const express = require('express');
const router = express.Router();
const notesController = require('../controllers/notesController');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');
const { handleValidationErrors } = require('../middleware/validate');
const { mongoIdParam } = require('../validators/common');
const { createDoctorNoteValidator } = require('../validators/telemedicineValidators');

router.use(authMiddleware);

router.post(
  '/',
  roleMiddleware('doctor'),
  createDoctorNoteValidator,
  handleValidationErrors,
  notesController.createNote
);
router.get(
  '/:patientId',
  mongoIdParam('patientId'),
  handleValidationErrors,
  notesController.getPatientNotes
);
router.get('/', roleMiddleware('doctor'), notesController.getDoctorNotes);

module.exports = router;
