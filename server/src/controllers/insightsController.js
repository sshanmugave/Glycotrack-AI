const insightsService = require('../services/insightsService');
const { asyncHandler } = require('../utils/errors');

exports.getInsights = asyncHandler(async (req, res) => {
  const data = await insightsService.getInsights(req.user.id);
  res.json(data);
});
