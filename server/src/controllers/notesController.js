const doctorNoteService = require('../services/doctorNoteService');
const { asyncHandler } = require('../utils/errors');

exports.createNote = asyncHandler(async (req, res) => {
  const note = await doctorNoteService.createNote(req.user.id, req.body);
  res.status(201).json(note);
});

exports.getPatientNotes = asyncHandler(async (req, res) => {
  const notes = await doctorNoteService.getPatientNotes(
    req.user.id,
    req.user.role,
    req.params.patientId
  );
  res.json(notes);
});

exports.getDoctorNotes = asyncHandler(async (req, res) => {
  const notes = await doctorNoteService.getDoctorNotes(req.user.id);
  res.json(notes);
});
