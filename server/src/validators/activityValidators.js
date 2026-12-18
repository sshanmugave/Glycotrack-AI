const { body } = require('express-validator');
const { dateRangeQuery, optionalDateTimeFields } = require('./common');

const createActivityValidator = [
  body('type')
    .trim()
    .notEmpty()
    .withMessage('Activity type is required.')
    .isLength({ max: 80 })
    .withMessage('Activity type cannot exceed 80 characters.'),
  body('duration')
    .notEmpty()
    .withMessage('Activity duration is required.')
    .isInt({ min: 1, max: 600 })
    .withMessage('Duration must be between 1 and 600 minutes.')
    .toInt(),
  body('notes')
    .optional({ nullable: true })
    .trim()
    .isLength({ max: 500 })
    .withMessage('Notes cannot exceed 500 characters.'),
  ...optionalDateTimeFields,
];

const updateActivityValidator = [
  body('type')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Activity type cannot be empty.')
    .isLength({ max: 80 })
    .withMessage('Activity type cannot exceed 80 characters.'),
  body('duration')
    .optional()
    .isInt({ min: 1, max: 600 })
    .withMessage('Duration must be between 1 and 600 minutes.')
    .toInt(),
  body('notes')
    .optional({ nullable: true })
    .trim()
    .isLength({ max: 500 })
    .withMessage('Notes cannot exceed 500 characters.'),
  ...optionalDateTimeFields,
];

module.exports = {
  createActivityValidator,
  updateActivityValidator,
  activityQueryValidator: dateRangeQuery,
};
