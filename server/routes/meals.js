// ============================================
// GlycoTrack AI - Meal Routes
// ============================================

const express = require('express');
const router = express.Router();
const mealController = require('../controllers/mealController');
const { authMiddleware } = require('../middleware/auth');

router.get('/', authMiddleware, mealController.getAll);
router.post('/', authMiddleware, mealController.add);
router.delete('/:id', authMiddleware, mealController.remove);
router.post('/estimate', authMiddleware, mealController.estimateCarbs);

module.exports = router;
