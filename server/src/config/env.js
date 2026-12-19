const path = require('path');
const dotenv = require('dotenv');

// Load environment variables from server/.env without overriding pre-set process.env
dotenv.config({ path: path.resolve(__dirname, '../../.env'), quiet: true });

const config = {
  get nodeEnv() {
    return process.env.NODE_ENV || 'development';
  },
  get port() {
    return parseInt(process.env.PORT, 10) || 5000;
  },
  get mongodbUri() {
    return process.env.MONGODB_URI || '';
  },
  get jwtSecret() {
    return process.env.JWT_SECRET || '';
  },
  get jwtExpiresIn() {
    return process.env.JWT_EXPIRES_IN || '7d';
  },
  get clientUrl() {
    return process.env.CLIENT_URL || 'http://localhost:3000';
  },
  get demoMode() {
    return String(process.env.DEMO_MODE || 'false').trim().toLowerCase() === 'true';
  },
  get demoSeedOnStart() {
    return String(process.env.DEMO_SEED_ON_START || 'false').trim().toLowerCase() === 'true';
  },
  get demoUsers() {
    return {
      admin: {
        name: 'Demo Administrator',
        email: String(process.env.DEMO_ADMIN_EMAIL || 'demo.admin@glycotrack.com')
          .trim()
          .toLowerCase(),
        password: process.env.DEMO_ADMIN_PASSWORD || '',
      },
      doctor: {
        name: 'Dr. Meera Nair',
        email: String(process.env.DEMO_DOCTOR_EMAIL || 'demo.doctor@glycotrack.com')
          .trim()
          .toLowerCase(),
        password: process.env.DEMO_DOCTOR_PASSWORD || '',
      },
      patient: {
        name: 'Kavya Menon',
        email: String(process.env.DEMO_PATIENT_EMAIL || 'demo.patient@glycotrack.com')
          .trim()
          .toLowerCase(),
        password: process.env.DEMO_PATIENT_PASSWORD || '',
      },
    };
  },
};

const PLACEHOLDER_PATTERNS = ['<username>', '<password>', '<cluster>', '<cluster-url>'];
const INSECURE_JWT_PLACEHOLDERS = [
  'replace-with-a-strong-secret',
  'replace-with-a-strong-random-secret-key',
];

/**
 * Normalizes a CORS origin by trimming whitespace and removing trailing slashes.
 */
function normalizeOrigin(origin) {
  return String(origin || '').trim().replace(/\/+$/, '');
}

/**
 * Validates essential runtime configuration before starting the HTTP server.
 * Throws a descriptive error if required secrets or database settings are missing or insecure.
 */
function validateEnv() {
  const missing = [];
  if (!config.mongodbUri) missing.push('MONGODB_URI');
  if (!config.jwtSecret) missing.push('JWT_SECRET');

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variable(s): ${missing.join(', ')}. ` +
        'Copy server/.env.example to server/.env and configure your values.'
    );
  }

  if (PLACEHOLDER_PATTERNS.some((token) => config.mongodbUri.includes(token))) {
    throw new Error(
      'MONGODB_URI still contains template placeholders (<username>/<password>/<cluster>). ' +
        'Replace it with a real MongoDB Atlas SRV string or local mongodb:// URI.'
    );
  }

  if (config.nodeEnv === 'production') {
    if (
      INSECURE_JWT_PLACEHOLDERS.includes(config.jwtSecret) ||
      config.jwtSecret.length < 16
    ) {
      throw new Error(
        'JWT_SECRET must be a strong non-placeholder secret (at least 16 characters) in production.'
      );
    }

    if (!process.env.CLIENT_URL || !String(process.env.CLIENT_URL).trim()) {
      throw new Error('CLIENT_URL must be configured explicitly in production for CORS.');
    }

    const origins = getAllowedOrigins();
    if (origins.length === 0 || origins.includes('*')) {
      throw new Error('CLIENT_URL must list explicit frontend origin(s) in production, not "*".');
    }
  }

  if (config.demoMode && config.demoSeedOnStart) {
    validateDemoPasswords();
  }
}

/**
 * Parses allowed CORS origins from CLIENT_URL (supports comma-separated list).
 */
function getAllowedOrigins() {
  return config.clientUrl
    .split(',')
    .map(normalizeOrigin)
    .filter(Boolean);
}

function validateDemoPasswords() {
  const demo = config.demoUsers;
  const entries = [
    ['DEMO_ADMIN_PASSWORD', demo.admin.password],
    ['DEMO_DOCTOR_PASSWORD', demo.doctor.password],
    ['DEMO_PATIENT_PASSWORD', demo.patient.password],
  ];

  const missing = entries.filter(([, pwd]) => !String(pwd || '').trim()).map(([key]) => key);
  if (missing.length > 0) {
    throw new Error(
      `Missing demo password environment variable(s): ${missing.join(', ')}. ` +
        'Set strong unique passwords when seeding or auto-seeding demo accounts.'
    );
  }

  for (const [key, pwd] of entries) {
    const trimmed = String(pwd).trim();
    if (trimmed.length < 8 || trimmed === 'password123' || trimmed.includes('replace-with')) {
      throw new Error(
        `${key} must be a strong non-default password (at least 8 characters, not a placeholder).`
      );
    }
  }
}

module.exports = {
  config,
  validateEnv,
  validateDemoPasswords,
  getAllowedOrigins,
  normalizeOrigin,
};
