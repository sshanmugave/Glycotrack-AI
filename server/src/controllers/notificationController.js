const notificationService = require('../services/notificationService');
const { asyncHandler } = require('../utils/errors');

exports.getDoctorNotifications = asyncHandler(async (req, res) => {
  const notifications = await notificationService.getDoctorNotifications(req.user.id);
  res.json(notifications);
});

exports.markRead = asyncHandler(async (req, res) => {
  const notification = await notificationService.markRead(req.user.id, req.params.id);
  res.json(notification);
});

exports.getUnreadCount = asyncHandler(async (req, res) => {
  const counts = await notificationService.getUnreadCount(req.user.id);
  res.json(counts);
});
