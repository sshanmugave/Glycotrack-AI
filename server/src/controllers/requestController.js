const requestService = require('../services/requestService');
const { asyncHandler } = require('../utils/errors');

exports.sendRequest = asyncHandler(async (req, res) => {
  const request = await requestService.sendRequest(req.user.id, req.body.doctorId);
  res.status(201).json(request);
});

exports.getDoctorRequests = asyncHandler(async (req, res) => {
  const requests = await requestService.getDoctorRequests(req.user.id);
  res.json(requests);
});

exports.updateRequestStatus = asyncHandler(async (req, res) => {
  const request = await requestService.updateRequestStatus(
    req.user.id,
    req.params.id,
    req.body.status
  );
  res.json(request);
});

exports.getAllDoctors = asyncHandler(async (req, res) => {
  const doctors = await requestService.getAllDoctors(req.user);
  res.json(doctors);
});

exports.getPatientRequests = asyncHandler(async (req, res) => {
  const requests = await requestService.getPatientRequests(req.user.id);
  res.json(requests);
});

exports.getLinkedPatients = asyncHandler(async (req, res) => {
  const patients = await requestService.getLinkedPatients(req.user.id);
  res.json(patients);
});
