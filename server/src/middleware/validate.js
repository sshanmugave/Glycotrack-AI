const { validationResult } = require('express-validator');

/**
 * Formats express-validator errors into a consistent 400 response.
 */
function handleValidationErrors(req, res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) {
    return next();
  }

  const formatted = result.array().map((item) => ({
    field: item.path || item.param,
    message: item.msg,
  }));

  return res.status(400).json({
    error: formatted[0].message,
    errors: formatted,
  });
}

module.exports = { handleValidationErrors };
