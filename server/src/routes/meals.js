const express = require('express');
const router = express.Router();
const mealController = require('../controllers/mealController');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');
const { handleValidationErrors } = require('../middleware/validate');
const { mongoIdParam } = require('../validators/common');
const {
  createMealValidator,
  updateMealValidator,
  mealQueryValidator,
  estimateCarbsValidator,
} = require('../validators/mealValidators');

router.use(authMiddleware);
router.use(roleMiddleware('patient'));

router.get('/', mealQueryValidator, handleValidationErrors, mealController.getAll);
router.post('/', createMealValidator, handleValidationErrors, mealController.add);
router.post(
  '/estimate',
  estimateCarbsValidator,
  handleValidationErrors,
  mealController.estimateCarbs
);
router.put(
  '/:id',
  mongoIdParam('id'),
  updateMealValidator,
  handleValidationErrors,
  mealController.update
);
router.delete('/:id', mongoIdParam('id'), handleValidationErrors, mealController.remove);

module.exports = router;
