const { body } = require('express-validator');
const { APPOINTMENT_TYPES, APPOINTMENT_STATUSES } = require('../models/Appointment');
const { DATE_ONLY_REGEX, TIME_24H_REGEX } = require('./common');

const createAppointmentValidator = [
  body('doctorId')
    .optional({ values: 'falsy' })
    .isMongoId()
    .withMessage('Invalid doctorId format.'),
  body('doctorName')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ min: 2, max: 120 })
    .withMessage('Doctor name must be between 2 and 120 characters.'),
  body().custom((_val, { req }) => {
    const hasDoctorId = Boolean(req.body.doctorId);
    const hasDoctorName = Boolean(req.body.doctorName && String(req.body.doctorName).trim());
    if (!hasDoctorId && !hasDoctorName) {
      throw new Error('Either a linked doctor or a doctor name is required.');
    }
    return true;
  }),
  body('date')
    .trim()
    .notEmpty()
    .withMessage('Appointment date is required.')
    .matches(DATE_ONLY_REGEX)
    .withMessage('Date must use YYYY-MM-DD format.'),
  body('time')
    .trim()
    .notEmpty()
    .withMessage('Appointment time is required.')
    .matches(TIME_24H_REGEX)
    .withMessage('Time must use HH:MM format.'),
  body('type')
    .optional({ values: 'falsy' })
    .trim()
    .isIn(APPOINTMENT_TYPES)
    .withMessage(`Appointment type must be one of: ${APPOINTMENT_TYPES.join(', ')}.`),
  body('notes')
    .optional({ nullable: true })
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Notes cannot exceed 1000 characters.'),
];

const updateAppointmentValidator = [
  body('doctorName')
    .optional()
    .trim()
    .isLength({ min: 2, max: 120 })
    .withMessage('Doctor name must be between 2 and 120 characters.'),
  body('date')
    .optional()
    .trim()
    .matches(DATE_ONLY_REGEX)
    .withMessage('Date must use YYYY-MM-DD format.'),
  body('time')
    .optional()
    .trim()
    .matches(TIME_24H_REGEX)
    .withMessage('Time must use HH:MM format.'),
  body('type')
    .optional()
    .trim()
    .isIn(APPOINTMENT_TYPES)
    .withMessage(`Appointment type must be one of: ${APPOINTMENT_TYPES.join(', ')}.`),
  body('status')
    .optional()
    .trim()
    .isIn(APPOINTMENT_STATUSES)
    .withMessage(`Status must be one of: ${APPOINTMENT_STATUSES.join(', ')}.`),
  body('notes')
    .optional({ nullable: true })
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Notes cannot exceed 1000 characters.'),
];

const updateAppointmentStatusValidator = [
  body('status')
    .trim()
    .notEmpty()
    .withMessage('Status is required.')
    .isIn(APPOINTMENT_STATUSES)
    .withMessage(`Status must be one of: ${APPOINTMENT_STATUSES.join(', ')}.`),
];

module.exports = {
  createAppointmentValidator,
  updateAppointmentValidator,
  updateAppointmentStatusValidator,
};
