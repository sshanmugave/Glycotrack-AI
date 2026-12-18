const { body } = require('express-validator');
const { DIABETES_TYPES, LANGUAGES, GENDERS } = require('../models/User');
const { DATE_ONLY_REGEX } = require('./common');

const loginValidator = [
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required.')
    .isEmail()
    .withMessage('Please provide a valid email address.')
    .normalizeEmail({ gmail_remove_dots: false }),
  body('password').notEmpty().withMessage('Password is required.'),
];

const targetAndPreferencesValidators = [
  body('targetMin')
    .optional()
    .isFloat({ min: 40, max: 200 })
    .withMessage('Target minimum must be between 40 and 200 mg/dL.')
    .toFloat(),
  body('targetMax')
    .optional()
    .isFloat({ min: 100, max: 400 })
    .withMessage('Target maximum must be between 100 and 400 mg/dL.')
    .toFloat(),
  body('language')
    .optional()
    .isIn(LANGUAGES)
    .withMessage('Language must be en or ta.'),
  body('notificationsEnabled')
    .optional()
    .isBoolean()
    .withMessage('notificationsEnabled must be a boolean.')
    .toBoolean(),
];

const updateSettingsValidator = [...targetAndPreferencesValidators];

const updateProfileValidator = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters.'),
  body('diabetesType')
    .optional({ nullable: true })
    .isIn([...DIABETES_TYPES, null, ''])
    .withMessage('Invalid diabetes type.'),
  body('phone')
    .optional({ nullable: true })
    .trim()
    .isLength({ max: 30 })
    .withMessage('Phone number cannot exceed 30 characters.'),
  body('dateOfBirth')
    .optional({ nullable: true })
    .trim()
    .custom((val) => {
      if (!val) return true;
      if (!DATE_ONLY_REGEX.test(val)) {
        throw new Error('Date of birth must use YYYY-MM-DD format.');
      }
      return true;
    }),
  body('gender')
    .optional({ nullable: true })
    .isIn(GENDERS)
    .withMessage('Invalid gender selection.'),
  body('specialization')
    .optional({ nullable: true })
    .trim()
    .isLength({ max: 120 })
    .withMessage('Specialization cannot exceed 120 characters.'),
  body('hospitalName')
    .optional({ nullable: true })
    .trim()
    .isLength({ max: 150 })
    .withMessage('Hospital name cannot exceed 150 characters.'),
  ...targetAndPreferencesValidators,
];

module.exports = {
  loginValidator,
  updateSettingsValidator,
  updateProfileValidator,
};
