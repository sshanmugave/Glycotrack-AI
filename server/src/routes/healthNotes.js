const express = require('express');
const router = express.Router();
const healthNoteController = require('../controllers/healthNoteController');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');
const { handleValidationErrors } = require('../middleware/validate');
const { mongoIdParam } = require('../validators/common');
const {
  createHealthNoteValidator,
  updateHealthNoteValidator,
  healthNoteQueryValidator,
} = require('../validators/healthNoteValidators');

router.use(authMiddleware);
router.use(roleMiddleware('patient'));

router.get('/', healthNoteQueryValidator, handleValidationErrors, healthNoteController.getAll);
router.get('/:id', mongoIdParam('id'), handleValidationErrors, healthNoteController.getById);
router.post('/', createHealthNoteValidator, handleValidationErrors, healthNoteController.create);
router.put(
  '/:id',
  mongoIdParam('id'),
  updateHealthNoteValidator,
  handleValidationErrors,
  healthNoteController.update
);
router.delete('/:id', mongoIdParam('id'), handleValidationErrors, healthNoteController.remove);

module.exports = router;
