const { param, query, body } = require('express-validator');

const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const TIME_24H_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

const mongoIdParam = (name = 'id') =>
  param(name).isMongoId().withMessage(`Invalid ${name} format.`);

const dateRangeQuery = [
  query('startDate')
    .optional({ values: 'falsy' })
    .isISO8601()
    .withMessage('startDate must be a valid ISO date (YYYY-MM-DD).'),
  query('endDate')
    .optional({ values: 'falsy' })
    .isISO8601()
    .withMessage('endDate must be a valid ISO date (YYYY-MM-DD).'),
];

const optionalDateTimeFields = [
  body('timestamp')
    .optional({ values: 'falsy' })
    .isISO8601()
    .withMessage('Timestamp must be a valid ISO-8601 date.'),
  body('date')
    .optional({ values: 'falsy' })
    .matches(DATE_ONLY_REGEX)
    .withMessage('Date must use YYYY-MM-DD format.'),
  body('time')
    .optional({ values: 'falsy' })
    .matches(TIME_24H_REGEX)
    .withMessage('Time must use HH:MM (24-hour) format.'),
];

module.exports = {
  DATE_ONLY_REGEX,
  TIME_24H_REGEX,
  mongoIdParam,
  dateRangeQuery,
  optionalDateTimeFields,
};
