const { body, query } = require('express-validator');
const { MEAL_TYPES } = require('../models/Meal');
const { dateRangeQuery, optionalDateTimeFields } = require('./common');

const createMealValidator = [
  body('mealType')
    .optional({ values: 'falsy' })
    .trim()
    .isIn(MEAL_TYPES)
    .withMessage(`Meal type must be one of: ${MEAL_TYPES.join(', ')}.`),
  body('name')
    .trim()
    .custom((val, { req }) => {
      const description = val || req.body.description;
      if (!description || !String(description).trim()) {
        throw new Error('Food description / meal name is required.');
      }
      if (String(description).trim().length > 200) {
        throw new Error('Food description cannot exceed 200 characters.');
      }
      return true;
    }),
  body('carbs')
    .notEmpty()
    .withMessage('Carbs value is required.')
    .isFloat({ min: 0, max: 500 })
    .withMessage('Carbs must be between 0 and 500 grams.')
    .toFloat(),
  body('calories')
    .optional({ nullable: true })
    .isFloat({ min: 0, max: 5000 })
    .withMessage('Calories must be between 0 and 5000 kcal.')
    .toFloat(),
  body('notes')
    .optional({ nullable: true })
    .trim()
    .isLength({ max: 500 })
    .withMessage('Notes cannot exceed 500 characters.'),
  body('image')
    .optional({ nullable: true })
    .isString()
    .isLength({ max: 2000000 })
    .withMessage('Image payload exceeds allowed size.'),
  ...optionalDateTimeFields,
];

const updateMealValidator = [
  body('mealType')
    .optional()
    .trim()
    .isIn(MEAL_TYPES)
    .withMessage(`Meal type must be one of: ${MEAL_TYPES.join(', ')}.`),
  body('name')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Food description cannot be empty.')
    .isLength({ max: 200 })
    .withMessage('Food description cannot exceed 200 characters.'),
  body('carbs')
    .optional()
    .isFloat({ min: 0, max: 500 })
    .withMessage('Carbs must be between 0 and 500 grams.')
    .toFloat(),
  body('calories')
    .optional({ nullable: true })
    .isFloat({ min: 0, max: 5000 })
    .withMessage('Calories must be between 0 and 5000 kcal.')
    .toFloat(),
  body('notes')
    .optional({ nullable: true })
    .trim()
    .isLength({ max: 500 })
    .withMessage('Notes cannot exceed 500 characters.'),
  body('image')
    .optional({ nullable: true })
    .isString()
    .isLength({ max: 2000000 })
    .withMessage('Image payload exceeds allowed size.'),
  ...optionalDateTimeFields,
];

const mealQueryValidator = [
  ...dateRangeQuery,
  query('mealType')
    .optional({ values: 'falsy' })
    .isIn(MEAL_TYPES)
    .withMessage(`Meal type filter must be one of: ${MEAL_TYPES.join(', ')}.`),
];

const estimateCarbsValidator = [
  body('description')
    .trim()
    .notEmpty()
    .withMessage('Meal description is required for estimation.')
    .isLength({ max: 200 })
    .withMessage('Description cannot exceed 200 characters.'),
];

module.exports = {
  createMealValidator,
  updateMealValidator,
  mealQueryValidator,
  estimateCarbsValidator,
};
