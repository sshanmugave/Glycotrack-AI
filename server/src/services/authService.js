const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { config } = require('../config/env');
const { AppError } = require('../utils/errors');

function signToken(user) {
  if (!config.jwtSecret) {
    throw new AppError('Server authentication configuration is incomplete.', 500);
  }
  return jwt.sign(
    { id: String(user._id || user.id), email: user.email, role: user.role },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn }
  );
}

async function generateUniqueDoctorId() {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const candidate = `DOC-${Math.floor(10000 + Math.random() * 90000)}`;
    const exists = await User.exists({ doctorUniqueId: candidate });
    if (!exists) return candidate;
  }
  return `DOC-${Date.now().toString().slice(-6)}`;
}

async function register(payload, options = {}) {
  const email = String(payload.email).trim().toLowerCase();
  const existing = await User.findOne({ email });
  if (existing) {
    throw new AppError('Email already registered.', 409);
  }

  const role = ['patient', 'doctor', 'admin'].includes(payload.role)
    ? payload.role
    : 'patient';
  const targetMin = payload.targetMin !== undefined ? Number(payload.targetMin) : 70;
  const targetMax = payload.targetMax !== undefined ? Number(payload.targetMax) : 180;

  if (targetMin >= targetMax) {
    throw new AppError('Target minimum must be less than target maximum.', 400);
  }

  const userData = {
    name: payload.name,
    email,
    password: payload.password,
    role,
    isDemo: Boolean(options.forceDemo),
    phone: payload.phone || '',
    dateOfBirth: payload.dateOfBirth || '',
    gender: payload.gender || '',
    diabetesType: role === 'patient' ? payload.diabetesType || 'Type 2' : null,
    targetMin,
    targetMax,
    language: 'en',
    notificationsEnabled: true,
  };

  if (role === 'doctor') {
    userData.specialization = payload.specialization || 'General Medicine';
    userData.hospitalName = payload.hospitalName || '';
    userData.doctorUniqueId = await generateUniqueDoctorId();
  }

  const user = await User.create(userData);
  const token = signToken(user);

  return { token, user: user.toJSON() };
}

const DEFAULT_DEMO_EMAILS = [
  'admin@glycotrack.com',
  'arun@glycotrack.com',
  'priya@glycotrack.com',
];

async function login({ email, password }) {
  const normalizedEmail = String(email).trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail }).select('+password');
  if (!user) {
    throw new AppError('Invalid credentials.', 401);
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new AppError('Invalid credentials.', 401);
  }

  if (
    config.nodeEnv === 'production' &&
    DEFAULT_DEMO_EMAILS.includes(user.email) &&
    password === 'password123'
  ) {
    throw new AppError(
      'Default development demo credentials cannot be used in production.',
      403
    );
  }

  if (user.isDemo && !config.demoMode) {
    throw new AppError('Demo access is currently disabled.', 403);
  }

  const token = signToken(user);
  return { token, user: user.toJSON() };
}

async function getProfile(userId) {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError('User not found.', 404);
  }
  return user.toJSON();
}

async function updateProfile(userId, updates) {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError('User not found.', 404);
  }

  const nextTargetMin =
    updates.targetMin !== undefined ? Number(updates.targetMin) : user.targetMin;
  const nextTargetMax =
    updates.targetMax !== undefined ? Number(updates.targetMax) : user.targetMax;

  if (nextTargetMin >= nextTargetMax) {
    throw new AppError('Target minimum must be less than target maximum.', 400);
  }

  const commonFields = ['name', 'phone', 'dateOfBirth', 'gender', 'language', 'notificationsEnabled'];
  for (const field of commonFields) {
    if (updates[field] !== undefined) {
      user[field] = updates[field];
    }
  }

  user.targetMin = nextTargetMin;
  user.targetMax = nextTargetMax;

  if (user.role === 'patient' && updates.diabetesType !== undefined) {
    user.diabetesType = updates.diabetesType || 'Type 2';
  }

  if (user.role === 'doctor') {
    if (updates.specialization !== undefined) user.specialization = updates.specialization;
    if (updates.hospitalName !== undefined) user.hospitalName = updates.hospitalName;
  }

  await user.save();
  return user.toJSON();
}

module.exports = {
  register,
  createAccount: register,
  login,
  getProfile,
  updateProfile,
};
