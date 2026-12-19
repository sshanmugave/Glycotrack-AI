const adminService = require('../services/adminService');
const { asyncHandler } = require('../utils/errors');

exports.listUsers = asyncHandler(async (req, res) => {
  const result = await adminService.listUsers(req.query, req.user);
  res.json(result);
});

exports.createUser = asyncHandler(async (req, res) => {
  const user = await adminService.createUser(req.body, req.user);
  res.status(201).json(user);
});

exports.updateUser = asyncHandler(async (req, res) => {
  const user = await adminService.updateUser(req.params.id, req.body, req.user);
  res.json(user);
});

exports.deleteUser = asyncHandler(async (req, res) => {
  const result = await adminService.deleteUser(req.user, req.params.id);
  res.json(result);
});
