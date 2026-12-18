const express = require('express');
const router = express.Router();
const activityController = require('../controllers/activityController');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');
const { handleValidationErrors } = require('../middleware/validate');
const { mongoIdParam } = require('../validators/common');
const {
  createActivityValidator,
  updateActivityValidator,
  activityQueryValidator,
} = require('../validators/activityValidators');

router.use(authMiddleware);
router.use(roleMiddleware('patient'));

router.get('/', activityQueryValidator, handleValidationErrors, activityController.getAll);
router.get(
  '/weekly',
  activityQueryValidator,
  handleValidationErrors,
  activityController.getWeeklyStats
);
router.post('/', createActivityValidator, handleValidationErrors, activityController.add);
router.put(
  '/:id',
  mongoIdParam('id'),
  updateActivityValidator,
  handleValidationErrors,
  activityController.update
);
router.delete('/:id', mongoIdParam('id'), handleValidationErrors, activityController.remove);

module.exports = router;
