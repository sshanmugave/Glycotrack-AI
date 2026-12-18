const { body, query } = require('express-validator');
const { DIABETES_TYPES, GENDERS, ROLES } = require('../models/User');
const { DATE_ONLY_REGEX } = require('./common');

const adminListQueryValidator = [
  query('role')
    .optional({ values: 'falsy' })
    .isIn([...ROLES, 'all'])
    .withMessage('Role filter must be all, patient, doctor, or admin.'),
  query('search')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 100 })
    .withMessage('Search term cannot exceed 100 characters.'),
];

const adminCreateUserValidator = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Name is required.')
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters.'),
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required.')
    .isEmail()
    .withMessage('Please provide a valid email address.')
    .normalizeEmail({ gmail_remove_dots: false }),
  body('password')
    .notEmpty()
    .withMessage('Password is required.')
    .isString()
    .withMessage('Password must be a text string.')
    .isLength({ min: 6, max: 128 })
    .withMessage('Password must be between 6 and 128 characters long.')
    .custom((val) => {
      if (!val.trim()) {
        throw new Error('Password cannot be blank or whitespace only.');
      }
      return true;
    }),
  body('role')
    .notEmpty()
    .withMessage('Account role is required.')
    .isIn(ROLES)
    .withMessage('Role must be patient, doctor, or admin.'),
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
  body('diabetesType')
    .optional({ nullable: true })
    .isIn([...DIABETES_TYPES, null, ''])
    .withMessage('Invalid diabetes type.'),
  body('targetMin')
    .optional()
    .isFloat({ min: 40, max: 200 })
    .withMessage('Target minimum must be between 40 and 200 mg/dL.')
    .toFloat(),
  body('targetMax')
    .optional()
    .isFloat({ min: 100, max: 400 })
    .withMessage('Target maximum must be between 100 and 400 mg/dL.')
    .toFloat()
    .custom((val, { req }) => {
      const min = req.body.targetMin !== undefined ? Number(req.body.targetMin) : 70;
      if (val <= min) {
        throw new Error('Target maximum must be greater than target minimum.');
      }
      return true;
    }),
  body('specialization')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 120 })
    .withMessage('Specialization cannot exceed 120 characters.'),
  body('hospitalName')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 150 })
    .withMessage('Hospital name cannot exceed 150 characters.'),
];

const adminUpdateUserValidator = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters.'),
  body('password')
    .optional({ checkFalsy: false })
    .custom((val) => {
      if (val === undefined || val === '') return true;
      if (typeof val !== 'string') {
        throw new Error('Password must be a text string.');
      }
      if (!val.trim()) {
        throw new Error('Replacement password cannot be blank or whitespace only.');
      }
      if (val.length < 6 || val.length > 128) {
        throw new Error('Password must be between 6 and 128 characters long.');
      }
      return true;
    }),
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
  body('diabetesType')
    .optional({ nullable: true })
    .isIn([...DIABETES_TYPES, null, ''])
    .withMessage('Invalid diabetes type.'),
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
];

module.exports = {
  adminListQueryValidator,
  adminCreateUserValidator,
  adminUpdateUserValidator,
};
