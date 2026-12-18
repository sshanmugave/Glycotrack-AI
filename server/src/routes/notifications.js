const express = require('express');
const router = express.Router();
const notificationController = require('../controllers/notificationController');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');
const { handleValidationErrors } = require('../middleware/validate');
const { mongoIdParam } = require('../validators/common');

router.use(authMiddleware);
router.use(roleMiddleware('doctor'));

router.get('/doctor', notificationController.getDoctorNotifications);
router.get('/unread-count', notificationController.getUnreadCount);
router.put(
  '/read/:id',
  mongoIdParam('id'),
  handleValidationErrors,
  notificationController.markRead
);

module.exports = router;
