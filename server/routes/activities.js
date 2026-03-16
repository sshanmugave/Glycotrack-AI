// ============================================
// GlycoTrack AI - Activity Routes
// ============================================

const express = require('express');
const router = express.Router();
const activityController = require('../controllers/activityController');
const { authMiddleware } = require('../middleware/auth');

router.get('/', authMiddleware, activityController.getAll);
router.post('/', authMiddleware, activityController.add);
router.delete('/:id', authMiddleware, activityController.remove);
router.get('/weekly', authMiddleware, activityController.getWeeklyStats);

module.exports = router;
