const express = require('express');
const router = express.Router();
const glucoseController = require('../controllers/glucoseController');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');
const { handleValidationErrors } = require('../middleware/validate');
const { mongoIdParam } = require('../validators/common');
const {
  createGlucoseValidator,
  updateGlucoseValidator,
  glucoseQueryValidator,
} = require('../validators/glucoseValidators');

router.use(authMiddleware);

router.get('/', roleMiddleware('patient'), glucoseQueryValidator, handleValidationErrors, glucoseController.getAll);
router.get('/stats', roleMiddleware('patient'), glucoseQueryValidator, handleValidationErrors, glucoseController.getStats);
router.post('/', roleMiddleware('patient'), createGlucoseValidator, handleValidationErrors, glucoseController.add);
router.put(
  '/:id',
  roleMiddleware('patient'),
  mongoIdParam('id'),
  updateGlucoseValidator,
  handleValidationErrors,
  glucoseController.update
);
router.delete('/:id', roleMiddleware('patient'), mongoIdParam('id'), handleValidationErrors, glucoseController.remove);

// Doctor routes for viewing linked patient data
router.get(
  '/patient/:patientId',
  roleMiddleware('doctor'),
  mongoIdParam('patientId'),
  glucoseQueryValidator,
  handleValidationErrors,
  glucoseController.getPatientReadings
);
router.get(
  '/patient/:patientId/stats',
  roleMiddleware('doctor'),
  mongoIdParam('patientId'),
  glucoseQueryValidator,
  handleValidationErrors,
  glucoseController.getPatientStats
);

module.exports = router;
