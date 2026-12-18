const express = require('express');
const router = express.Router();
const insightsController = require('../controllers/insightsController');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');

router.get('/', authMiddleware, roleMiddleware('patient'), insightsController.getInsights);

module.exports = router;
