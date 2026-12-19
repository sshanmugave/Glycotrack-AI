const User = require('../src/models/User');
const GlucoseReading = require('../src/models/GlucoseReading');
const DoctorPatientRequest = require('../src/models/DoctorPatientRequest');
const { ensureDemoData } = require('../src/utils/seedDemo');
const { validateDemoPasswords } = require('../src/config/env');
const {
  app,
  request,
  ensureAdminLogin,
  registerUser,
  registerDoctor,
} = require('./testHelpers');

function withDemoEnv(overrides = {}) {
  const keys = [
    'NODE_ENV',
    'DEMO_MODE',
    'DEMO_SEED_ON_START',
    'DEMO_ADMIN_EMAIL',
    'DEMO_ADMIN_PASSWORD',
    'DEMO_DOCTOR_EMAIL',
    'DEMO_DOCTOR_PASSWORD',
    'DEMO_PATIENT_EMAIL',
    'DEMO_PATIENT_PASSWORD',
  ];
  const snapshot = {};
  for (const k of keys) snapshot[k] = process.env[k];

  Object.assign(process.env, {
    DEMO_MODE: 'true',
    DEMO_ADMIN_EMAIL: 'demo.admin@glycotrack.com',
    DEMO_ADMIN_PASSWORD: 'DemoAdmin!Test99',
    DEMO_DOCTOR_EMAIL: 'demo.doctor@glycotrack.com',
    DEMO_DOCTOR_PASSWORD: 'DemoDoctor!Test99',
    DEMO_PATIENT_EMAIL: 'demo.patient@glycotrack.com',
    DEMO_PATIENT_PASSWORD: 'DemoPatient!Test99',
    ...overrides,
  });

  return () => {
    for (const k of keys) {
      if (snapshot[k] === undefined) delete process.env[k];
      else process.env[k] = snapshot[k];
    }
  };
}

describe('Safe Production Demo Accounts & Cross-Scope Isolation', () => {
  test('validates demo password environment variables and blocks weak/missing passwords', () => {
    const restore = withDemoEnv({ DEMO_ADMIN_PASSWORD: '' });
    try {
      expect(() => validateDemoPasswords()).toThrow(/Missing demo password/i);

      process.env.DEMO_ADMIN_PASSWORD = 'password123';
      expect(() => validateDemoPasswords()).toThrow(/strong non-default password/i);

      process.env.DEMO_ADMIN_PASSWORD = 'short';
      expect(() => validateDemoPasswords()).toThrow(/at least 8 characters/i);

      process.env.DEMO_ADMIN_PASSWORD = 'StrongEvalPass!2026';
      expect(() => validateDemoPasswords()).not.toThrow();
    } finally {
      restore();
    }
  });

  test('safely provisions synthetic demo accounts in production without affecting real users or records', async () => {
    const restore = withDemoEnv({ NODE_ENV: 'production' });
    try {
      const realAdmin = await ensureAdminLogin({ email: 'owner.admin@example.com' });
      const { res: realPat } = await registerUser({ email: 'real.patient@example.com' });
      const { res: realDoc } = await registerDoctor({ email: 'real.doctor@example.com' });

      await GlucoseReading.create({
        userId: realPat.body.user.id,
        value: 112,
        type: 'Fasting',
      });

      const summary = await ensureDemoData({ connect: false });
      expect(summary.adminEmail).toBe('demo.admin@glycotrack.com');
      expect(summary.doctorEmail).toBe('demo.doctor@glycotrack.com');
      expect(summary.patientEmail).toBe('demo.patient@glycotrack.com');
      expect(summary.seededSampleRecords).toBe(true);

      // Idempotent second run should not duplicate readings
      const secondRun = await ensureDemoData({ connect: false });
      expect(secondRun.seededSampleRecords).toBe(false);

      // Selective demo reset removes only demo records and keeps real data intact
      const resetRun = await ensureDemoData({ resetDemo: true, connect: false });
      expect(resetRun.seededSampleRecords).toBe(true);

      expect(await User.findById(realAdmin.user.id)).not.toBeNull();
      expect(await User.findById(realPat.body.user.id)).not.toBeNull();
      expect(await User.findById(realDoc.body.user.id)).not.toBeNull();
      expect(await GlucoseReading.countDocuments({ userId: realPat.body.user.id })).toBe(1);
    } finally {
      restore();
    }
  });

  test('blocks demo seeding when a demo email collides with a real non-demo account', async () => {
    const restore = withDemoEnv({ DEMO_PATIENT_EMAIL: 'real.collision@example.com' });
    try {
      await registerUser({ email: 'real.collision@example.com' });
      await expect(ensureDemoData({ connect: false })).rejects.toThrow(
        /Refusing to modify non-demo account/i
      );
    } finally {
      restore();
    }
  });

  test('toggles demo login and active demo JWT tokens via DEMO_MODE', async () => {
    const restore = withDemoEnv({ DEMO_MODE: 'true' });
    try {
      await ensureDemoData({ connect: false });

      const demoPatLogin = await request(app).post('/api/auth/login').send({
        email: 'demo.patient@glycotrack.com',
        password: 'DemoPatient!Test99',
      });
      expect(demoPatLogin.status).toBe(200);
      expect(demoPatLogin.body.user.isDemo).toBe(true);
      const demoToken = demoPatLogin.body.token;

      // Turn DEMO_MODE off -> both existing demo JWT and fresh demo login are rejected (403)
      process.env.DEMO_MODE = 'false';

      const blockedProfile = await request(app)
        .get('/api/auth/profile')
        .set('Authorization', `Bearer ${demoToken}`);
      expect(blockedProfile.status).toBe(403);

      const blockedLogin = await request(app).post('/api/auth/login').send({
        email: 'demo.patient@glycotrack.com',
        password: 'DemoPatient!Test99',
      });
      expect(blockedLogin.status).toBe(403);

      // Normal non-demo login continues working even when DEMO_MODE=false
      const { res: normalPat } = await registerUser({
        email: 'regular.user@example.com',
        password: 'RegularUserPass!1',
      });
      expect(normalPat.status).toBe(201);
      const normalLogin = await request(app).post('/api/auth/login').send({
        email: 'regular.user@example.com',
        password: 'RegularUserPass!1',
      });
      expect(normalLogin.status).toBe(200);
      expect(normalLogin.body.user.isDemo).toBe(false);
    } finally {
      restore();
    }
  });

  test('isolates Demo Admin, Demo Doctor, and Demo Patient from all real non-demo users and data', async () => {
    const restore = withDemoEnv({ DEMO_MODE: 'true', NODE_ENV: 'production' });
    try {
      const realAdmin = await ensureAdminLogin({ email: 'private.admin@example.com' });
      const { res: realPat } = await registerUser({ email: 'real.patient@example.com' });
      const { res: realDoc } = await registerDoctor({ email: 'real.doctor@example.com' });

      await GlucoseReading.create({
        userId: realPat.body.user.id,
        value: 175,
        type: 'After Meal',
        notes: 'Private real patient reading',
      });

      await ensureDemoData({ connect: false });

      const [demoAdminLogin, demoDocLogin, demoPatLogin] = await Promise.all([
        request(app)
          .post('/api/auth/login')
          .send({ email: 'demo.admin@glycotrack.com', password: 'DemoAdmin!Test99' }),
        request(app)
          .post('/api/auth/login')
          .send({ email: 'demo.doctor@glycotrack.com', password: 'DemoDoctor!Test99' }),
        request(app)
          .post('/api/auth/login')
          .send({ email: 'demo.patient@glycotrack.com', password: 'DemoPatient!Test99' }),
      ]);

      expect(demoAdminLogin.status).toBe(200);
      expect(demoDocLogin.status).toBe(200);
      expect(demoPatLogin.status).toBe(200);

      const demoAdminToken = demoAdminLogin.body.token;
      const demoDocToken = demoDocLogin.body.token;
      const demoPatToken = demoPatLogin.body.token;

      // 1. Demo Admin sees ONLY demo users and stats (never real users)
      const adminListRes = await request(app)
        .get('/api/admin/users')
        .set('Authorization', `Bearer ${demoAdminToken}`);
      expect(adminListRes.status).toBe(200);
      expect(adminListRes.body.stats.total).toBe(3);
      expect(adminListRes.body.users.every((u) => u.isDemo === true)).toBe(true);
      expect(
        adminListRes.body.users.some((u) => u.email === 'private.admin@example.com')
      ).toBe(false);
      expect(
        adminListRes.body.users.some((u) => u.email === 'real.patient@example.com')
      ).toBe(false);

      // Demo Admin cannot edit/delete real users or change core evaluator demo passwords
      const editReal = await request(app)
        .put(`/api/admin/users/${realPat.body.user.id}`)
        .set('Authorization', `Bearer ${demoAdminToken}`)
        .send({ name: 'Tampered' });
      expect(editReal.status).toBe(403);

      const delReal = await request(app)
        .delete(`/api/admin/users/${realPat.body.user.id}`)
        .set('Authorization', `Bearer ${demoAdminToken}`);
      expect(delReal.status).toBe(403);

      const changeCorePwd = await request(app)
        .put(`/api/admin/users/${demoPatLogin.body.user.id}`)
        .set('Authorization', `Bearer ${demoAdminToken}`)
        .send({ password: 'HijackedPassword1' });
      expect(changeCorePwd.status).toBe(403);

      const createExtraAdmin = await request(app)
        .post('/api/admin/users')
        .set('Authorization', `Bearer ${demoAdminToken}`)
        .send({
          name: 'Rogue Demo Admin',
          email: 'rogue.demo@glycotrack.com',
          password: 'DemoTemp!Password1',
          role: 'admin',
        });
      expect(createExtraAdmin.status).toBe(403);

      // Demo Admin CAN create, edit, and delete a new temporary demo patient
      const tempCreate = await request(app)
        .post('/api/admin/users')
        .set('Authorization', `Bearer ${demoAdminToken}`)
        .send({
          name: 'Temp Demo Patient',
          email: 'temp.demo@glycotrack.com',
          password: 'DemoTemp!Password1',
          role: 'patient',
        });
      expect(tempCreate.status).toBe(201);
      expect(tempCreate.body.isDemo).toBe(true);

      const tempDelete = await request(app)
        .delete(`/api/admin/users/${tempCreate.body.id}`)
        .set('Authorization', `Bearer ${demoAdminToken}`);
      expect(tempDelete.status).toBe(200);

      // Cannot delete core evaluator demo patient in demo mode
      const delCorePat = await request(app)
        .delete(`/api/admin/users/${demoPatLogin.body.user.id}`)
        .set('Authorization', `Bearer ${demoAdminToken}`);
      expect(delCorePat.status).toBe(400);

      // 2. Demo Patient sees ONLY synthetic demo doctors, and cannot link with real doctors
      const demoDocDirectory = await request(app)
        .get('/api/requests/doctors')
        .set('Authorization', `Bearer ${demoPatToken}`);
      expect(demoDocDirectory.status).toBe(200);
      expect(demoDocDirectory.body.map((d) => d.id)).toEqual([demoDocLogin.body.user.id]);

      const crossLinkAttempt = await request(app)
        .post('/api/requests/send')
        .set('Authorization', `Bearer ${demoPatToken}`)
        .send({ doctorId: realDoc.body.user.id });
      expect(crossLinkAttempt.status).toBe(403);

      // Real patient does NOT see Demo Doctor in doctor directory and cannot link with Demo Doctor
      const realDocDirectory = await request(app)
        .get('/api/requests/doctors')
        .set('Authorization', `Bearer ${realPat.body.token}`);
      expect(realDocDirectory.status).toBe(200);
      expect(realDocDirectory.body.some((d) => d.id === demoDocLogin.body.user.id)).toBe(
        false
      );

      const realToDemoLinkAttempt = await request(app)
        .post('/api/requests/send')
        .set('Authorization', `Bearer ${realPat.body.token}`)
        .send({ doctorId: demoDocLogin.body.user.id });
      expect(realToDemoLinkAttempt.status).toBe(403);

      // 3. Demo Doctor sees synthetic Demo Patient, and gets 403 even if a corrupted link to a real patient exists
      const demoLinked = await request(app)
        .get('/api/requests/linked-patients')
        .set('Authorization', `Bearer ${demoDocToken}`);
      expect(demoLinked.status).toBe(200);
      expect(demoLinked.body.length).toBe(1);
      expect(demoLinked.body[0].email).toBe('demo.patient@glycotrack.com');

      await DoctorPatientRequest.create({
        patientId: realPat.body.user.id,
        doctorId: demoDocLogin.body.user.id,
        status: 'approved',
      });

      const realDataAccessByDemoDoc = await request(app)
        .get(`/api/glucose/patient/${realPat.body.user.id}`)
        .set('Authorization', `Bearer ${demoDocToken}`);
      expect(realDataAccessByDemoDoc.status).toBe(403);

      const demoLinkedAfterInjection = await request(app)
        .get('/api/requests/linked-patients')
        .set('Authorization', `Bearer ${demoDocToken}`);
      expect(demoLinkedAfterInjection.status).toBe(200);
      expect(demoLinkedAfterInjection.body.every((p) => p.isDemo === true)).toBe(true);

      // Real admin retains visibility across both real and demo users
      const realAdminList = await request(app)
        .get('/api/admin/users')
        .set('Authorization', `Bearer ${realAdmin.token}`);
      expect(realAdminList.status).toBe(200);
      expect(realAdminList.body.stats.total).toBeGreaterThanOrEqual(6);
    } finally {
      restore();
    }
  });
});
