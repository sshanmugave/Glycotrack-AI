const activityService = require('../services/activityService');
const { asyncHandler } = require('../utils/errors');

exports.getAll = asyncHandler(async (req, res) => {
  const activities = await activityService.getAll(req.user.id, req.query);
  res.json(activities);
});

exports.add = asyncHandler(async (req, res) => {
  const activity = await activityService.create(req.user.id, req.body);
  res.status(201).json(activity);
});

exports.update = asyncHandler(async (req, res) => {
  const activity = await activityService.update(req.user.id, req.params.id, req.body);
  res.json(activity);
});

exports.remove = asyncHandler(async (req, res) => {
  const result = await activityService.remove(req.user.id, req.params.id);
  res.json(result);
});

exports.getWeeklyStats = asyncHandler(async (req, res) => {
  const stats = await activityService.getWeeklyStats(req.user.id, req.query);
  res.json(stats);
});
