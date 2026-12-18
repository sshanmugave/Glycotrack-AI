const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/User');

async function ensureAdminLogin(overrides = {}) {
  const email =
    overrides.email ||
    `admin_${Date.now()}_${Math.random().toString(16).slice(2)}@example.com`;
  const password = overrides.password || 'adminpass123';

  await User.create({
    name: overrides.name || 'Test Administrator',
    email,
    password,
    role: 'admin',
    diabetesType: null,
  });

  const loginRes = await request(app).post('/api/auth/login').send({ email, password });
  return {
    token: loginRes.body.token,
    user: loginRes.body.user,
    email,
    password,
  };
}

async function registerUser(overrides = {}) {
  const admin = await ensureAdminLogin();

  const payload = {
    name: 'Test Patient',
    email: `patient_${Date.now()}_${Math.random().toString(16).slice(2)}@example.com`,
    password: 'password123',
    role: 'patient',
    diabetesType: 'Type 2',
    targetMin: 70,
    targetMax: 180,
    ...overrides,
  };

  const createRes = await request(app)
    .post('/api/admin/users')
    .set('Authorization', `Bearer ${admin.token}`)
    .send(payload);

  if (createRes.status !== 201) {
    return { res: createRes, payload, admin };
  }

  const loginRes = await request(app).post('/api/auth/login').send({
    email: payload.email,
    password: payload.password,
  });

  const normalizedRes = {
    status: createRes.status,
    body: {
      token: loginRes.body.token,
      user: createRes.body,
    },
  };

  return { res: normalizedRes, payload, admin };
}

async function registerDoctor(overrides = {}) {
  return registerUser({
    name: 'Dr. Test Doctor',
    email: `doctor_${Date.now()}_${Math.random().toString(16).slice(2)}@example.com`,
    role: 'doctor',
    specialization: 'Endocrinology',
    hospitalName: 'City Clinic',
    ...overrides,
  });
}

module.exports = {
  app,
  request,
  ensureAdminLogin,
  registerUser,
  registerDoctor,
};
