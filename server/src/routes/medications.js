const express = require('express');
const router = express.Router();
const medicationController = require('../controllers/medicationController');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');
const { handleValidationErrors } = require('../middleware/validate');
const { mongoIdParam } = require('../validators/common');
const {
  createMedicationValidator,
  updateMedicationValidator,
  markTakenValidator,
  medicationQueryValidator,
} = require('../validators/medicationValidators');

router.use(authMiddleware);
router.use(roleMiddleware('patient'));

router.get('/', medicationQueryValidator, handleValidationErrors, medicationController.getAll);
router.get(
  '/adherence',
  medicationQueryValidator,
  handleValidationErrors,
  medicationController.getAdherence
);
router.post('/', createMedicationValidator, handleValidationErrors, medicationController.add);
router.put(
  '/:id',
  mongoIdParam('id'),
  updateMedicationValidator,
  handleValidationErrors,
  medicationController.update
);
router.put(
  '/:id/taken',
  mongoIdParam('id'),
  markTakenValidator,
  handleValidationErrors,
  medicationController.markTaken
);
router.delete('/:id', mongoIdParam('id'), handleValidationErrors, medicationController.remove);

module.exports = router;
