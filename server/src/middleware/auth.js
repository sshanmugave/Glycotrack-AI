const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { config } = require('../config/env');

/**
 * Verifies JWT Bearer token and ensures the referenced user still exists.
 */
async function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Access denied. No token provided.' });
  }

  if (!config.jwtSecret) {
    return res.status(500).json({ error: 'Server authentication configuration is incomplete.' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, config.jwtSecret);
    const user = await User.findById(decoded.id).select('_id email role name isDemo');
    if (!user) {
      return res.status(401).json({ error: 'Invalid or expired token.' });
    }

    if (user.isDemo && !config.demoMode) {
      return res.status(403).json({ error: 'Demo access is currently disabled.' });
    }

    req.user = {
      id: String(user._id),
      email: user.email,
      role: user.role,
      name: user.name,
      isDemo: Boolean(user.isDemo),
    };
    return next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token.' });
  }
}

/**
 * Restricts route access to users with one of the specified roles.
 */
function roleMiddleware(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Insufficient permissions.' });
    }
    return next();
  };
}

module.exports = { authMiddleware, roleMiddleware };
