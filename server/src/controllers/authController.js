const authService = require('../services/authService');
const { asyncHandler, AppError } = require('../utils/errors');

exports.register = asyncHandler(async () => {
  throw new AppError(
    'Public registration is disabled. Only administrators can create patient and doctor accounts.',
    403
  );
});

exports.login = asyncHandler(async (req, res) => {
  const result = await authService.login(req.body);
  res.json(result);
});

exports.logout = asyncHandler(async (_req, res) => {
  res.json({ message: 'Logged out successfully.' });
});

exports.getProfile = asyncHandler(async (req, res) => {
  const user = await authService.getProfile(req.user.id);
  res.json(user);
});

exports.updateProfile = asyncHandler(async (req, res) => {
  const updated = await authService.updateProfile(req.user.id, req.body);
  res.json(updated);
});

exports.updateSettings = asyncHandler(async (req, res) => {
  const updated = await authService.updateProfile(req.user.id, req.body);
  res.json(updated);
});
