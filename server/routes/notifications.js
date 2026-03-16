// ============================================
// GlycoTrack AI - Notification Routes
// ============================================

const express = require('express');
const router = express.Router();
const { authMiddleware, roleMiddleware } = require('../middleware/auth');
const notificationController = require('../controllers/notificationController');

// All routes require authentication
router.use(authMiddleware);

// Doctor notifications
router.get('/doctor', roleMiddleware('doctor'), notificationController.getDoctorNotifications);
router.get('/unread-count', roleMiddleware('doctor'), notificationController.getUnreadCount);
router.put('/read/:id', notificationController.markRead);

module.exports = router;
