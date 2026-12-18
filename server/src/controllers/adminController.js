const adminService = require('../services/adminService');
const { asyncHandler } = require('../utils/errors');

exports.listUsers = asyncHandler(async (req, res) => {
  const result = await adminService.listUsers(req.query);
  res.json(result);
});

exports.createUser = asyncHandler(async (req, res) => {
  const user = await adminService.createUser(req.body);
  res.status(201).json(user);
});

exports.updateUser = asyncHandler(async (req, res) => {
  const user = await adminService.updateUser(req.params.id, req.body);
  res.json(user);
});

exports.deleteUser = asyncHandler(async (req, res) => {
  const result = await adminService.deleteUser(req.user.id, req.params.id);
  res.json(result);
});
