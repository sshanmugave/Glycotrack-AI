const glucoseService = require('../services/glucoseService');
const { asyncHandler } = require('../utils/errors');

exports.getAll = asyncHandler(async (req, res) => {
  const readings = await glucoseService.getAll(req.user.id, req.query);
  res.json(readings);
});

exports.add = asyncHandler(async (req, res) => {
  const reading = await glucoseService.create(req.user.id, req.body);
  res.status(201).json(reading);
});

exports.update = asyncHandler(async (req, res) => {
  const reading = await glucoseService.update(req.user.id, req.params.id, req.body);
  res.json(reading);
});

exports.remove = asyncHandler(async (req, res) => {
  const result = await glucoseService.remove(req.user.id, req.params.id);
  res.json(result);
});

exports.getStats = asyncHandler(async (req, res) => {
  const stats = await glucoseService.getStats(req.user.id, req.query);
  res.json(stats);
});

exports.getPatientReadings = asyncHandler(async (req, res) => {
  const readings = await glucoseService.getPatientReadings(
    req.user.id,
    req.params.patientId,
    req.query
  );
  res.json(readings);
});

exports.getPatientStats = asyncHandler(async (req, res) => {
  const stats = await glucoseService.getPatientStats(
    req.user.id,
    req.params.patientId,
    req.query
  );
  res.json(stats);
});
