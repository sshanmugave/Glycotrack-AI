const { body } = require('express-validator');
const { REQUEST_STATUSES } = require('../models/DoctorPatientRequest');

const sendRequestValidator = [
  body('doctorId')
    .notEmpty()
    .withMessage('Doctor ID is required.')
    .isMongoId()
    .withMessage('Invalid doctorId format.'),
];

const updateRequestStatusValidator = [
  body('status')
    .trim()
    .notEmpty()
    .withMessage('Status is required.')
    .isIn(REQUEST_STATUSES.filter((s) => s !== 'pending'))
    .withMessage('Status must be "approved" or "rejected".'),
];

const createDoctorNoteValidator = [
  body('patientId')
    .notEmpty()
    .withMessage('Patient ID is required.')
    .isMongoId()
    .withMessage('Invalid patientId format.'),
  body('note')
    .trim()
    .notEmpty()
    .withMessage('Note content is required.')
    .isLength({ max: 2000 })
    .withMessage('Note cannot exceed 2000 characters.'),
];

module.exports = {
  sendRequestValidator,
  updateRequestStatusValidator,
  createDoctorNoteValidator,
};
