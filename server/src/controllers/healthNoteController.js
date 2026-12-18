const healthNoteService = require('../services/healthNoteService');
const { asyncHandler } = require('../utils/errors');

exports.getAll = asyncHandler(async (req, res) => {
  const notes = await healthNoteService.getAll(req.user.id, req.query);
  res.json(notes);
});

exports.getById = asyncHandler(async (req, res) => {
  const note = await healthNoteService.getById(req.user.id, req.params.id);
  res.json(note);
});

exports.create = asyncHandler(async (req, res) => {
  const note = await healthNoteService.create(req.user.id, req.body);
  res.status(201).json(note);
});

exports.update = asyncHandler(async (req, res) => {
  const note = await healthNoteService.update(req.user.id, req.params.id, req.body);
  res.json(note);
});

exports.remove = asyncHandler(async (req, res) => {
  const result = await healthNoteService.remove(req.user.id, req.params.id);
  res.json(result);
});
