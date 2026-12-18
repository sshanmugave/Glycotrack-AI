const appointmentService = require('../services/appointmentService');
const { asyncHandler } = require('../utils/errors');

exports.create = asyncHandler(async (req, res) => {
  const appointment = await appointmentService.create(req.user.id, req.body);
  res.status(201).json(appointment);
});

exports.getDoctorAppointments = asyncHandler(async (req, res) => {
  const appointments = await appointmentService.getDoctorAppointments(req.user.id, req.query);
  res.json(appointments);
});

exports.getPatientAppointments = asyncHandler(async (req, res) => {
  const appointments = await appointmentService.getPatientAppointments(req.user.id, req.query);
  res.json(appointments);
});

exports.update = asyncHandler(async (req, res) => {
  const appointment = await appointmentService.update(req.user.id, req.params.id, req.body);
  res.json(appointment);
});

exports.updateStatus = asyncHandler(async (req, res) => {
  const appointment = await appointmentService.updateStatus(
    req.user.id,
    req.params.id,
    req.body.status
  );
  res.json(appointment);
});

exports.remove = asyncHandler(async (req, res) => {
  const result = await appointmentService.remove(req.user.id, req.params.id);
  res.json(result);
});
