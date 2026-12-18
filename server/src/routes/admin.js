const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');
const { handleValidationErrors } = require('../middleware/validate');
const { mongoIdParam } = require('../validators/common');
const {
  adminListQueryValidator,
  adminCreateUserValidator,
  adminUpdateUserValidator,
} = require('../validators/adminValidators');

router.use(authMiddleware);
router.use(roleMiddleware('admin'));

router.get('/users', adminListQueryValidator, handleValidationErrors, adminController.listUsers);
router.post('/users', adminCreateUserValidator, handleValidationErrors, adminController.createUser);
router.put(
  '/users/:id',
  mongoIdParam('id'),
  adminUpdateUserValidator,
  handleValidationErrors,
  adminController.updateUser
);
router.delete('/users/:id', mongoIdParam('id'), handleValidationErrors, adminController.deleteUser);

module.exports = router;
