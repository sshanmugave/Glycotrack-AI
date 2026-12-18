const { body } = require('express-validator');
const { MEDICATION_FREQUENCIES } = require('../models/Medication');
const { DATE_ONLY_REGEX, TIME_24H_REGEX, dateRangeQuery } = require('./common');

const createMedicationValidator = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Medication name is required.')
    .isLength({ max: 120 })
    .withMessage('Medication name cannot exceed 120 characters.'),
  body('dosage')
    .trim()
    .custom((val, { req }) => {
      const dose = val || req.body.dose;
      if (!dose || !String(dose).trim()) {
        throw new Error('Medication dosage is required.');
      }
      if (String(dose).trim().length > 80) {
        throw new Error('Dosage cannot exceed 80 characters.');
      }
      return true;
    }),
  body('frequency')
    .optional({ values: 'falsy' })
    .trim()
    .isIn(MEDICATION_FREQUENCIES)
    .withMessage(`Frequency must be one of: ${MEDICATION_FREQUENCIES.join(', ')}.`),
  body('scheduledTime')
    .trim()
    .notEmpty()
    .withMessage('Scheduled time is required.')
    .matches(TIME_24H_REGEX)
    .withMessage('Scheduled time must use HH:MM format.'),
  body('date')
    .optional({ values: 'falsy' })
    .matches(DATE_ONLY_REGEX)
    .withMessage('Date must use YYYY-MM-DD format.'),
  body('notes')
    .optional({ nullable: true })
    .trim()
    .isLength({ max: 500 })
    .withMessage('Notes cannot exceed 500 characters.'),
];

const updateMedicationValidator = [
  body('name')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Medication name cannot be empty.')
    .isLength({ max: 120 })
    .withMessage('Medication name cannot exceed 120 characters.'),
  body('dosage')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Dosage cannot be empty.')
    .isLength({ max: 80 })
    .withMessage('Dosage cannot exceed 80 characters.'),
  body('dose')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Dosage cannot be empty.')
    .isLength({ max: 80 })
    .withMessage('Dosage cannot exceed 80 characters.'),
  body('frequency')
    .optional()
    .trim()
    .isIn(MEDICATION_FREQUENCIES)
    .withMessage(`Frequency must be one of: ${MEDICATION_FREQUENCIES.join(', ')}.`),
  body('scheduledTime')
    .optional()
    .trim()
    .matches(TIME_24H_REGEX)
    .withMessage('Scheduled time must use HH:MM format.'),
  body('date')
    .optional()
    .matches(DATE_ONLY_REGEX)
    .withMessage('Date must use YYYY-MM-DD format.'),
  body('taken')
    .optional()
    .isBoolean()
    .withMessage('Taken status must be a boolean.')
    .toBoolean(),
  body('notes')
    .optional({ nullable: true })
    .trim()
    .isLength({ max: 500 })
    .withMessage('Notes cannot exceed 500 characters.'),
];

const markTakenValidator = [
  body('taken')
    .optional()
    .isBoolean()
    .withMessage('Taken status must be a boolean.')
    .toBoolean(),
];

module.exports = {
  createMedicationValidator,
  updateMedicationValidator,
  markTakenValidator,
  medicationQueryValidator: dateRangeQuery,
};
