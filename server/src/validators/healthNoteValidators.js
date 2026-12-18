const { body, query } = require('express-validator');
const { NOTE_CATEGORIES } = require('../models/HealthNote');
const { DATE_ONLY_REGEX, dateRangeQuery } = require('./common');

const createHealthNoteValidator = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Note title is required.')
    .isLength({ max: 150 })
    .withMessage('Title cannot exceed 150 characters.'),
  body('content')
    .trim()
    .notEmpty()
    .withMessage('Note content is required.')
    .isLength({ max: 2000 })
    .withMessage('Content cannot exceed 2000 characters.'),
  body('category')
    .optional({ values: 'falsy' })
    .trim()
    .isIn(NOTE_CATEGORIES)
    .withMessage(`Category must be one of: ${NOTE_CATEGORIES.join(', ')}.`),
  body('noteDate')
    .optional({ values: 'falsy' })
    .matches(DATE_ONLY_REGEX)
    .withMessage('Note date must use YYYY-MM-DD format.'),
];

const updateHealthNoteValidator = [
  body('title')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Note title cannot be empty.')
    .isLength({ max: 150 })
    .withMessage('Title cannot exceed 150 characters.'),
  body('content')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Note content cannot be empty.')
    .isLength({ max: 2000 })
    .withMessage('Content cannot exceed 2000 characters.'),
  body('category')
    .optional()
    .trim()
    .isIn(NOTE_CATEGORIES)
    .withMessage(`Category must be one of: ${NOTE_CATEGORIES.join(', ')}.`),
  body('noteDate')
    .optional()
    .matches(DATE_ONLY_REGEX)
    .withMessage('Note date must use YYYY-MM-DD format.'),
];

const healthNoteQueryValidator = [
  ...dateRangeQuery,
  query('category')
    .optional({ values: 'falsy' })
    .isIn(NOTE_CATEGORIES)
    .withMessage(`Category filter must be one of: ${NOTE_CATEGORIES.join(', ')}.`),
];

module.exports = {
  createHealthNoteValidator,
  updateHealthNoteValidator,
  healthNoteQueryValidator,
};
