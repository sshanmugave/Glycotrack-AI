const mealService = require('../services/mealService');
const { asyncHandler } = require('../utils/errors');

exports.getAll = asyncHandler(async (req, res) => {
  const meals = await mealService.getAll(req.user.id, req.query);
  res.json(meals);
});

exports.add = asyncHandler(async (req, res) => {
  const meal = await mealService.create(req.user.id, req.body);
  res.status(201).json(meal);
});

exports.update = asyncHandler(async (req, res) => {
  const meal = await mealService.update(req.user.id, req.params.id, req.body);
  res.json(meal);
});

exports.remove = asyncHandler(async (req, res) => {
  const result = await mealService.remove(req.user.id, req.params.id);
  res.json(result);
});

exports.estimateCarbs = asyncHandler(async (req, res) => {
  const estimate = mealService.estimateCarbs(req.body.description);
  res.json(estimate);
});
