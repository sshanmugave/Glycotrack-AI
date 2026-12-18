const express = require('express');
const router = express.Router();
const appointmentController = require('../controllers/appointmentController');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');
const { handleValidationErrors } = require('../middleware/validate');
const { mongoIdParam } = require('../validators/common');
const {
  createAppointmentValidator,
  updateAppointmentValidator,
  updateAppointmentStatusValidator,
} = require('../validators/appointmentValidators');

router.use(authMiddleware);

router.post(
  '/',
  roleMiddleware('patient'),
  createAppointmentValidator,
  handleValidationErrors,
  appointmentController.create
);
router.get('/doctor', roleMiddleware('doctor'), appointmentController.getDoctorAppointments);
router.get('/patient', roleMiddleware('patient'), appointmentController.getPatientAppointments);
router.put(
  '/update-status/:id',
  mongoIdParam('id'),
  updateAppointmentStatusValidator,
  handleValidationErrors,
  appointmentController.updateStatus
);
router.put(
  '/:id',
  mongoIdParam('id'),
  updateAppointmentValidator,
  handleValidationErrors,
  appointmentController.update
);
router.delete('/:id', mongoIdParam('id'), handleValidationErrors, appointmentController.remove);

module.exports = router;
