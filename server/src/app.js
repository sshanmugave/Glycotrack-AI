const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const { config, getAllowedOrigins, normalizeOrigin } = require('./config/env');
const apiRoutes = require('./routes');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

const app = express();

app.disable('x-powered-by');
if (config.nodeEnv === 'production') {
  app.set('trust proxy', 1);
}

// Basic security headers
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  next();
});

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) {
        return callback(null, true);
      }

      const allowedOrigins = getAllowedOrigins();
      const requestOrigin = normalizeOrigin(origin);
      if (allowedOrigins.includes(requestOrigin) || allowedOrigins.includes('*')) {
        return callback(null, true);
      }
      return callback(new Error('CORS policy does not allow access from this origin.'));
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '5mb' }));

// Health check (used by Render & deployment probes)
app.get('/api/health', (_req, res) => {
  const isConnected = mongoose.connection.readyState === 1;
  res.status(isConnected ? 200 : 503).json({
    status: isConnected ? 'ok' : 'degraded',
    name: 'GlycoTrack AI API',
    version: '1.0.0',
    database: isConnected ? 'connected' : 'disconnected',
  });
});

// Mount API routes
app.use('/api', apiRoutes);

// 404 & centralized error handler
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
