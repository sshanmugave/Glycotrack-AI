const { body, query } = require('express-validator');
const { GLUCOSE_TYPES } = require('../models/GlucoseReading');
const { dateRangeQuery, optionalDateTimeFields } = require('./common');

const createGlucoseValidator = [
  body('value')
    .notEmpty()
    .withMessage('Glucose value is required.')
    .isFloat({ min: 20, max: 600 })
    .withMessage('Glucose value must be between 20 and 600 mg/dL.')
    .toFloat(),
  body('type')
    .trim()
    .notEmpty()
    .withMessage('Reading type is required.')
    .isIn(GLUCOSE_TYPES)
    .withMessage(`Reading type must be one of: ${GLUCOSE_TYPES.join(', ')}.`),
  body('notes')
    .optional({ nullable: true })
    .trim()
    .isLength({ max: 500 })
    .withMessage('Notes cannot exceed 500 characters.'),
  ...optionalDateTimeFields,
];

const updateGlucoseValidator = [
  body('value')
    .optional()
    .isFloat({ min: 20, max: 600 })
    .withMessage('Glucose value must be between 20 and 600 mg/dL.')
    .toFloat(),
  body('type')
    .optional()
    .trim()
    .isIn(GLUCOSE_TYPES)
    .withMessage(`Reading type must be one of: ${GLUCOSE_TYPES.join(', ')}.`),
  body('notes')
    .optional({ nullable: true })
    .trim()
    .isLength({ max: 500 })
    .withMessage('Notes cannot exceed 500 characters.'),
  ...optionalDateTimeFields,
];

const glucoseQueryValidator = [
  ...dateRangeQuery,
  query('type')
    .optional({ values: 'falsy' })
    .isIn(GLUCOSE_TYPES)
    .withMessage(`Type filter must be one of: ${GLUCOSE_TYPES.join(', ')}.`),
];

module.exports = {
  createGlucoseValidator,
  updateGlucoseValidator,
  glucoseQueryValidator,
};
