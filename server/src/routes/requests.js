const express = require('express');
const router = express.Router();
const requestController = require('../controllers/requestController');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');
const { handleValidationErrors } = require('../middleware/validate');
const { mongoIdParam } = require('../validators/common');
const {
  sendRequestValidator,
  updateRequestStatusValidator,
} = require('../validators/telemedicineValidators');

router.use(authMiddleware);

router.post(
  '/send',
  roleMiddleware('patient'),
  sendRequestValidator,
  handleValidationErrors,
  requestController.sendRequest
);
router.get('/patient', roleMiddleware('patient'), requestController.getPatientRequests);
router.get('/doctors', requestController.getAllDoctors);
router.get('/doctor', roleMiddleware('doctor'), requestController.getDoctorRequests);
router.put(
  '/update-status/:id',
  roleMiddleware('doctor'),
  mongoIdParam('id'),
  updateRequestStatusValidator,
  handleValidationErrors,
  requestController.updateRequestStatus
);
router.get('/linked-patients', roleMiddleware('doctor'), requestController.getLinkedPatients);

module.exports = router;
