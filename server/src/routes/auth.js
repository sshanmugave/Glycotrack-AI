const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { authMiddleware } = require('../middleware/auth');
const { handleValidationErrors } = require('../middleware/validate');
const {
  loginValidator,
  updateProfileValidator,
  updateSettingsValidator,
} = require('../validators/authValidators');

router.post('/register', authController.register);
router.post('/login', loginValidator, handleValidationErrors, authController.login);
router.post('/logout', authMiddleware, authController.logout);
router.get('/profile', authMiddleware, authController.getProfile);
router.put(
  '/profile',
  authMiddleware,
  updateProfileValidator,
  handleValidationErrors,
  authController.updateProfile
);
router.put(
  '/settings',
  authMiddleware,
  updateSettingsValidator,
  handleValidationErrors,
  authController.updateSettings
);

module.exports = router;
