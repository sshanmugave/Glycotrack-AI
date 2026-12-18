const medicationService = require('../services/medicationService');
const { asyncHandler } = require('../utils/errors');

exports.getAll = asyncHandler(async (req, res) => {
  const meds = await medicationService.getAll(req.user.id, req.query);
  res.json(meds);
});

exports.add = asyncHandler(async (req, res) => {
  const med = await medicationService.create(req.user.id, req.body);
  res.status(201).json(med);
});

exports.update = asyncHandler(async (req, res) => {
  const med = await medicationService.update(req.user.id, req.params.id, req.body);
  res.json(med);
});

exports.markTaken = asyncHandler(async (req, res) => {
  const taken = req.body.taken !== undefined ? req.body.taken : true;
  const med = await medicationService.markTaken(req.user.id, req.params.id, taken);
  res.json(med);
});

exports.remove = asyncHandler(async (req, res) => {
  const result = await medicationService.remove(req.user.id, req.params.id);
  res.json(result);
});

exports.getAdherence = asyncHandler(async (req, res) => {
  const adherence = await medicationService.getAdherence(req.user.id, req.query);
  res.json(adherence);
});
