const { AppError } = require('../utils/errors');

function notFoundHandler(req, res) {
  res.status(404).json({ error: `Endpoint not found: ${req.method} ${req.originalUrl}` });
}

/**
 * Centralized Express error handler.
 * Avoids leaking stack traces or sensitive payloads in responses/logs.
 */
function errorHandler(err, req, res, _next) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: err.message,
      ...(err.details ? { details: err.details } : {}),
    });
  }

  if (err.type === 'entity.parse.failed' || (err instanceof SyntaxError && err.status === 400)) {
    return res.status(400).json({ error: 'Invalid JSON request body.' });
  }

  if (err.type === 'entity.too.large' || err.status === 413) {
    return res.status(413).json({ error: 'Request payload is too large.' });
  }

  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({
      error: messages[0] || 'Validation failed.',
      errors: messages,
    });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({ error: 'Invalid resource identifier format.' });
  }

  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || 'field';
    const message =
      field === 'email' ? 'Email already registered.' : `Duplicate value for ${field}.`;
    return res.status(409).json({ error: message });
  }

  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    return res.status(401).json({ error: 'Invalid or expired token.' });
  }

  if (err.message && err.message.startsWith('CORS')) {
    return res.status(403).json({ error: err.message });
  }

  // Log only error name/message and route metadata (never request bodies or tokens)
  if (process.env.NODE_ENV !== 'test') {
    console.error(`[${req.method} ${req.originalUrl}] ${err.name}: ${err.message}`);
  }

  return res.status(500).json({ error: 'Internal server error.' });
}

module.exports = { notFoundHandler, errorHandler };
