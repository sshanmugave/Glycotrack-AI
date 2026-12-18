const User = require('../src/models/User');
const {
  app,
  request,
  ensureAdminLogin,
  registerUser,
  registerDoctor,
} = require('./testHelpers');

describe('Authentication, Admin Provisioning & Profile API', () => {
  test('blocks public self-registration so only admins can create patient and doctor accounts', async () => {
    const publicRes = await request(app).post('/api/auth/register').send({
      name: 'Self Signup',
      email: 'selfsignup@example.com',
      password: 'password123',
      role: 'patient',
    });

    expect(publicRes.status).toBe(403);
    expect(publicRes.body.error).toMatch(/only administrators/i);
  });

  test('allows authenticated admin to create, list, update, and delete patient/doctor accounts while blocking non-admins', async () => {
    const admin = await ensureAdminLogin({ email: 'superadmin@example.com' });
    const { res: patientReg } = await registerUser({ email: 'rbac_pat@example.com' });
    const { res: doctorReg } = await registerDoctor({ email: 'rbac_doc@example.com' });

    // Non-admin roles cannot access admin endpoints
    const patCreateAttempt = await request(app)
      .post('/api/admin/users')
      .set('Authorization', `Bearer ${patientReg.body.token}`)
      .send({
        name: 'Unauthorized',
        email: 'unauth@example.com',
        password: 'password123',
        role: 'patient',
      });
    expect(patCreateAttempt.status).toBe(403);

    const docListAttempt = await request(app)
      .get('/api/admin/users')
      .set('Authorization', `Bearer ${doctorReg.body.token}`);
    expect(docListAttempt.status).toBe(403);

    // Admin lists and filters users
    const listRes = await request(app)
      .get('/api/admin/users?role=doctor')
      .set('Authorization', `Bearer ${admin.token}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.stats.doctors).toBeGreaterThanOrEqual(1);
    expect(listRes.body.users.every((u) => u.role === 'doctor')).toBe(true);

    // Admin updates a patient account
    const updateRes = await request(app)
      .put(`/api/admin/users/${patientReg.body.user.id}`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ name: 'Admin Updated Patient', targetMin: 75, targetMax: 165 });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.name).toBe('Admin Updated Patient');

    // Admin cannot delete own account
    const deleteSelfRes = await request(app)
      .delete(`/api/admin/users/${admin.user.id}`)
      .set('Authorization', `Bearer ${admin.token}`);
    expect(deleteSelfRes.status).toBe(400);

    // Admin deletes provisioned patient
    const deleteOtherRes = await request(app)
      .delete(`/api/admin/users/${patientReg.body.user.id}`)
      .set('Authorization', `Bearer ${admin.token}`);
    expect(deleteOtherRes.status).toBe(200);
  });

  test('admin provisions a new patient, hashes password, and excludes password from response', async () => {
    const { res, payload } = await registerUser({
      name: 'Alice Patient',
      email: 'Alice@Example.com',
    });

    expect(res.status).toBe(201);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user.email).toBe('alice@example.com');
    expect(res.body.user.password).toBeUndefined();
    expect(res.body.user.role).toBe('patient');

    const stored = await User.findById(res.body.user.id).select('+password');
    expect(stored).toBeTruthy();
    expect(stored.password).not.toBe(payload.password);
    expect(stored.password.startsWith('$2')).toBe(true);
  });

  test('registers a doctor with a generated doctorUniqueId', async () => {
    const { res } = await registerDoctor();

    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe('doctor');
    expect(res.body.user.doctorUniqueId).toMatch(/^DOC-\d+$/);
    expect(res.body.user.password).toBeUndefined();
  });

  test('prevents duplicate email registration case-insensitively', async () => {
    await registerUser({ email: 'duplicate@example.com' });
    const { res } = await registerUser({ email: 'DUPLICATE@example.com' });

    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/already registered/i);
  });

  test('admin rejects invalid user provisioning input', async () => {
    const admin = await ensureAdminLogin({ email: 'badinput_admin@example.com' });
    const res = await request(app)
      .post('/api/admin/users')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        name: 'A',
        email: 'not-an-email',
        password: '123',
        role: 'patient',
        targetMin: 200,
        targetMax: 150,
      });

    expect(res.status).toBe(400);
    expect(res.body.error).toBeTruthy();
  });

  test('logs in with valid credentials and rejects invalid credentials', async () => {
    await registerUser({
      email: 'loginuser@example.com',
      password: 'securePassword1',
    });

    const validRes = await request(app).post('/api/auth/login').send({
      email: 'loginuser@example.com',
      password: 'securePassword1',
    });
    expect(validRes.status).toBe(200);
    expect(validRes.body.token).toBeTruthy();
    expect(validRes.body.user.password).toBeUndefined();

    const wrongPassRes = await request(app).post('/api/auth/login').send({
      email: 'loginuser@example.com',
      password: 'wrongPassword',
    });
    expect(wrongPassRes.status).toBe(401);
    expect(wrongPassRes.body.error).toMatch(/invalid credentials/i);

    const unknownUserRes = await request(app).post('/api/auth/login').send({
      email: 'nobody@example.com',
      password: 'securePassword1',
    });
    expect(unknownUserRes.status).toBe(401);
  });

  test('protects /api/auth/profile when token is missing or invalid', async () => {
    const noToken = await request(app).get('/api/auth/profile');
    expect(noToken.status).toBe(401);

    const badToken = await request(app)
      .get('/api/auth/profile')
      .set('Authorization', 'Bearer invalid.jwt.token');
    expect(badToken.status).toBe(401);
  });

  test('retrieves and updates user profile and validates target bounds', async () => {
    const { res: reg } = await registerUser({ email: 'profile@example.com' });
    const token = reg.body.token;

    const profileRes = await request(app)
      .get('/api/auth/profile')
      .set('Authorization', `Bearer ${token}`);
    expect(profileRes.status).toBe(200);
    expect(profileRes.body.email).toBe('profile@example.com');

    const updateRes = await request(app)
      .put('/api/auth/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Updated Patient',
        diabetesType: 'Type 1',
        phone: '+1-555-0100',
        dateOfBirth: '1990-05-15',
        targetMin: 80,
        targetMax: 160,
        language: 'ta',
      });

    expect(updateRes.status).toBe(200);
    expect(updateRes.body.name).toBe('Updated Patient');
    expect(updateRes.body.diabetesType).toBe('Type 1');
    expect(updateRes.body.targetMin).toBe(80);
    expect(updateRes.body.targetMax).toBe(160);
    expect(updateRes.body.language).toBe('ta');

    const invalidBoundsRes = await request(app)
      .put('/api/auth/settings')
      .set('Authorization', `Bearer ${token}`)
      .send({ targetMin: 180, targetMax: 150 });
    expect(invalidBoundsRes.status).toBe(400);
    expect(invalidBoundsRes.body.error).toMatch(/target minimum/i);
  });

  test('rejects token if the user account no longer exists and enforces health & 404 routes', async () => {
    const { res: reg } = await registerUser({ email: 'deleteduser@example.com' });
    await User.findByIdAndDelete(reg.body.user.id);

    const deletedRes = await request(app)
      .get('/api/auth/profile')
      .set('Authorization', `Bearer ${reg.body.token}`);
    expect(deletedRes.status).toBe(401);

    const healthRes = await request(app).get('/api/health');
    expect(healthRes.status).toBe(200);
    expect(healthRes.body.database).toBe('connected');

    const notFoundRes = await request(app).get('/api/does-not-exist');
    expect(notFoundRes.status).toBe(404);

    const corsBlockedRes = await request(app)
      .get('/api/health')
      .set('Origin', 'https://malicious.example.com');
    expect(corsBlockedRes.status).toBe(403);

    const malformedJsonRes = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email": "broken"');
    expect(malformedJsonRes.status).toBe(400);
    expect(malformedJsonRes.body.error).toMatch(/invalid json/i);
  });

  test('validateEnv rejects placeholders, weak production JWT secrets, and invalid production CLIENT_URL values', () => {
    const { validateEnv, getAllowedOrigins } = require('../src/config/env');
    const prevEnv = process.env.NODE_ENV;
    const prevUri = process.env.MONGODB_URI;
    const prevSecret = process.env.JWT_SECRET;
    const prevClientUrl = process.env.CLIENT_URL;
    try {
      process.env.MONGODB_URI =
        'mongodb+srv://<username>:<password>@<cluster>.mongodb.net/glycotrack_ai';
      expect(() => validateEnv()).toThrow(/template placeholders/i);

      process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/glycotrack_ai';
      process.env.JWT_SECRET = '';
      expect(() => validateEnv()).toThrow(/JWT_SECRET/i);

      process.env.NODE_ENV = 'production';
      process.env.JWT_SECRET = 'shortsecret';
      process.env.CLIENT_URL = 'https://glycotrack.vercel.app';
      expect(() => validateEnv()).toThrow(/at least 16 characters/i);

      process.env.JWT_SECRET = 'replace-with-a-strong-random-secret-key';
      expect(() => validateEnv()).toThrow(/strong non-placeholder secret/i);

      process.env.JWT_SECRET = 'a-very-strong-production-jwt-secret-key-999';
      process.env.CLIENT_URL = '';
      expect(() => validateEnv()).toThrow(/CLIENT_URL must be configured/i);

      process.env.CLIENT_URL = '*';
      expect(() => validateEnv()).toThrow(/explicit frontend origin/i);

      process.env.CLIENT_URL = 'https://glycotrack.vercel.app/';
      expect(() => validateEnv()).not.toThrow();
      expect(getAllowedOrigins()).toEqual(['https://glycotrack.vercel.app']);
    } finally {
      process.env.NODE_ENV = prevEnv;
      process.env.MONGODB_URI = prevUri;
      process.env.JWT_SECRET = prevSecret;
      process.env.CLIENT_URL = prevClientUrl;
    }
  });

  test('blocks public registration for patient, doctor, and admin and keeps admin passwords hashed & excluded', async () => {
    for (const attemptedRole of ['patient', 'doctor', 'admin']) {
      const email = `public_${attemptedRole}@example.com`;
      const res = await request(app).post('/api/auth/register').send({
        name: 'Public Attempt',
        email,
        password: 'password123',
        role: attemptedRole,
      });
      expect(res.status).toBe(403);
      const exists = await User.findOne({ email });
      expect(exists).toBeNull();
    }

    // Unauthenticated access to admin bootstrap/user endpoints returns 401
    const unauthList = await request(app).get('/api/admin/users');
    const unauthCreate = await request(app).post('/api/admin/users').send({
      name: 'Rogue Admin',
      email: 'rogue@example.com',
      password: 'password123',
      role: 'admin',
    });
    expect(unauthList.status).toBe(401);
    expect(unauthCreate.status).toBe(401);

    // Admin account created via admin flow hashes password and excludes password across responses
    const admin = await ensureAdminLogin({ email: 'hashed_admin@example.com' });
    const storedAdmin = await User.findById(admin.user.id).select('+password');
    expect(storedAdmin.password).not.toBe(admin.password);
    expect(storedAdmin.password.startsWith('$2')).toBe(true);
    expect(admin.user.password).toBeUndefined();

    const listRes = await request(app)
      .get('/api/admin/users')
      .set('Authorization', `Bearer ${admin.token}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.users.every((u) => u.password === undefined)).toBe(true);
  });

  test('prevents privilege escalation via profile, settings, and admin update routes', async () => {
    const admin = await ensureAdminLogin({ email: 'esc_admin@example.com' });
    const { res: pat } = await registerUser({ email: 'esc_patient@example.com' });
    const { res: doc } = await registerDoctor({ email: 'esc_doctor@example.com' });

    const profRes = await request(app)
      .put('/api/auth/profile')
      .set('Authorization', `Bearer ${pat.body.token}`)
      .send({ name: 'Escalation Try', role: 'admin' });
    expect(profRes.status).toBe(200);
    expect(profRes.body.role).toBe('patient');

    const settingsRes = await request(app)
      .put('/api/auth/settings')
      .set('Authorization', `Bearer ${pat.body.token}`)
      .send({ targetMin: 75, role: 'doctor' });
    expect(settingsRes.status).toBe(200);
    expect(settingsRes.body.role).toBe('patient');

    const adminUpdateRes = await request(app)
      .put(`/api/admin/users/${pat.body.user.id}`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ name: 'Still Patient', role: 'admin' });
    expect(adminUpdateRes.status).toBe(200);
    expect(adminUpdateRes.body.role).toBe('patient');

    // Doctor/Patient cannot access any Admin endpoints (GET/POST/PUT/DELETE)
    for (const actorToken of [pat.body.token, doc.body.token]) {
      const checks = await Promise.all([
        request(app).get('/api/admin/users').set('Authorization', `Bearer ${actorToken}`),
        request(app)
          .post('/api/admin/users')
          .set('Authorization', `Bearer ${actorToken}`)
          .send({ name: 'X', email: 'x@example.com', password: 'password123', role: 'patient' }),
        request(app)
          .put(`/api/admin/users/${pat.body.user.id}`)
          .set('Authorization', `Bearer ${actorToken}`)
          .send({ name: 'Hacked' }),
        request(app)
          .delete(`/api/admin/users/${pat.body.user.id}`)
          .set('Authorization', `Bearer ${actorToken}`),
      ]);
      for (const r of checks) expect(r.status).toBe(403);
    }

    const storedPatient = await User.findById(pat.body.user.id);
    expect(storedPatient.role).toBe('patient');
  });

  test('blocks all default seeded demo credentials and seed script in production and verifies trailing-slash CORS', async () => {
    const { seedDatabase } = require('../src/utils/seed');
    const prevEnv = process.env.NODE_ENV;
    const prevClientUrl = process.env.CLIENT_URL;

    await User.create([
      {
        name: 'Seeded Admin',
        email: 'admin@glycotrack.com',
        password: 'password123',
        role: 'admin',
        diabetesType: null,
      },
      {
        name: 'Seeded Patient',
        email: 'arun@glycotrack.com',
        password: 'password123',
        role: 'patient',
      },
      {
        name: 'Seeded Doctor',
        email: 'priya@glycotrack.com',
        password: 'password123',
        role: 'doctor',
        diabetesType: null,
      },
      {
        name: 'Production Custom Admin',
        email: 'custom-prod-admin@example.com',
        password: 'StrongProdPassword!99',
        role: 'admin',
        diabetesType: null,
      },
    ]);

    try {
      process.env.NODE_ENV = 'production';

      await expect(seedDatabase({ reset: false })).rejects.toThrow(/disabled in production/i);

      for (const demoEmail of [
        'admin@glycotrack.com',
        'arun@glycotrack.com',
        'priya@glycotrack.com',
      ]) {
        const defaultLogin = await request(app).post('/api/auth/login').send({
          email: demoEmail,
          password: 'password123',
        });
        expect(defaultLogin.status).toBe(403);
        expect(defaultLogin.body.error).toMatch(/cannot be used in production/i);
      }

      process.env.CLIENT_URL = 'https://glycotrack-app.vercel.app/';
      const corsOk = await request(app)
        .get('/api/health')
        .set('Origin', 'https://glycotrack-app.vercel.app');
      expect(corsOk.status).toBe(200);
      expect(corsOk.headers['access-control-allow-origin']).toBe(
        'https://glycotrack-app.vercel.app'
      );

      const customAdminLogin = await request(app).post('/api/auth/login').send({
        email: 'custom-prod-admin@example.com',
        password: 'StrongProdPassword!99',
      });
      expect(customAdminLogin.status).toBe(200);
      expect(customAdminLogin.body.user.role).toBe('admin');
      expect(customAdminLogin.body.user.password).toBeUndefined();
    } finally {
      process.env.NODE_ENV = prevEnv;
      process.env.CLIENT_URL = prevClientUrl;
    }
  });

  test('enforces validation rules on replacement passwords in PUT /api/admin/users/:id', async () => {
    const admin = await ensureAdminLogin({ email: 'pwd_admin@example.com' });
    const { res: pat } = await registerUser({
      email: 'pwd_patient@example.com',
      password: 'initialPass1',
    });
    const patId = pat.body.user.id;

    for (const invalidPassword of ['123', '      ', 'a'.repeat(129), 123456]) {
      const badRes = await request(app)
        .put(`/api/admin/users/${patId}`)
        .set('Authorization', `Bearer ${admin.token}`)
        .send({ password: invalidPassword });
      expect(badRes.status).toBe(400);
    }

    // Empty password keeps existing password
    const blankRes = await request(app)
      .put(`/api/admin/users/${patId}`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ name: 'Renamed Patient', password: '' });
    expect(blankRes.status).toBe(200);

    const oldStillWorks = await request(app)
      .post('/api/auth/login')
      .send({ email: 'pwd_patient@example.com', password: 'initialPass1' });
    expect(oldStillWorks.status).toBe(200);

    // Valid replacement password hashes & invalidates old password
    const validRes = await request(app)
      .put(`/api/admin/users/${patId}`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ password: 'newSecurePass2' });
    expect(validRes.status).toBe(200);
    expect(validRes.body.password).toBeUndefined();

    const oldFails = await request(app)
      .post('/api/auth/login')
      .send({ email: 'pwd_patient@example.com', password: 'initialPass1' });
    expect(oldFails.status).toBe(401);

    const newWorks = await request(app)
      .post('/api/auth/login')
      .send({ email: 'pwd_patient@example.com', password: 'newSecurePass2' });
    expect(newWorks.status).toBe(200);
  });

  test('cascading user deletion removes only target account records and preserves other users & shared doctor data', async () => {
    const {
      GlucoseReading,
      Meal,
      Medication,
      Activity,
      HealthNote,
      Appointment,
      DoctorPatientRequest,
      DoctorNote,
      Notification,
    } = require('../src/models');

    const admin = await ensureAdminLogin({ email: 'cascade_admin@example.com' });
    const { res: patA } = await registerUser({ email: 'cascade_pat_a@example.com' });
    const { res: patB } = await registerUser({ email: 'cascade_pat_b@example.com' });
    const { res: doc } = await registerDoctor({ email: 'cascade_doc@example.com' });

    const patAId = patA.body.user.id;
    const patBId = patB.body.user.id;
    const docId = doc.body.user.id;

    // Link both patients to the same doctor
    for (const patToken of [patA.body.token, patB.body.token]) {
      const reqRes = await request(app)
        .post('/api/requests/send')
        .set('Authorization', `Bearer ${patToken}`)
        .send({ doctorId: docId });
      await request(app)
        .put(`/api/requests/update-status/${reqRes.body.id}`)
        .set('Authorization', `Bearer ${doc.body.token}`)
        .send({ status: 'approved' });
    }

    // Populate all collections for both Patient A and Patient B
    for (const [patId, patToken, label] of [
      [patAId, patA.body.token, 'A'],
      [patBId, patB.body.token, 'B'],
    ]) {
      await request(app)
        .post('/api/glucose')
        .set('Authorization', `Bearer ${patToken}`)
        .send({ value: 280, type: 'Fasting', notes: `Alert ${label}` });
      await request(app)
        .post('/api/meals')
        .set('Authorization', `Bearer ${patToken}`)
        .send({ mealType: 'Breakfast', name: `Meal ${label}`, carbs: 30 });
      await request(app)
        .post('/api/medications')
        .set('Authorization', `Bearer ${patToken}`)
        .send({ name: `Med ${label}`, dosage: '10mg', scheduledTime: '08:00' });
      await request(app)
        .post('/api/activities')
        .set('Authorization', `Bearer ${patToken}`)
        .send({ type: `Walk ${label}`, duration: 25 });
      await request(app)
        .post('/api/health-notes')
        .set('Authorization', `Bearer ${patToken}`)
        .send({ title: `Note ${label}`, content: `Content ${label}`, category: 'General' });
      await request(app)
        .post('/api/appointments')
        .set('Authorization', `Bearer ${patToken}`)
        .send({ doctorId: docId, date: '2028-06-01', time: '10:00' });
      await request(app)
        .post('/api/notes')
        .set('Authorization', `Bearer ${doc.body.token}`)
        .send({ patientId: patId, note: `Doc note for ${label}` });
    }

    // Delete Patient A via Admin API
    const delRes = await request(app)
      .delete(`/api/admin/users/${patAId}`)
      .set('Authorization', `Bearer ${admin.token}`);
    expect(delRes.status).toBe(200);

    // Zero Patient A records remain
    expect(await User.findById(patAId)).toBeNull();
    expect(await GlucoseReading.countDocuments({ userId: patAId })).toBe(0);
    expect(await Meal.countDocuments({ userId: patAId })).toBe(0);
    expect(await Medication.countDocuments({ userId: patAId })).toBe(0);
    expect(await Activity.countDocuments({ userId: patAId })).toBe(0);
    expect(await HealthNote.countDocuments({ userId: patAId })).toBe(0);
    expect(await Appointment.countDocuments({ patientId: patAId })).toBe(0);
    expect(await DoctorPatientRequest.countDocuments({ patientId: patAId })).toBe(0);
    expect(await DoctorNote.countDocuments({ patientId: patAId })).toBe(0);
    expect(await Notification.countDocuments({ patientId: patAId })).toBe(0);

    // Patient B and Doctor records for Patient B remain completely untouched
    expect(await User.findById(patBId)).not.toBeNull();
    expect(await User.findById(docId)).not.toBeNull();
    expect(await GlucoseReading.countDocuments({ userId: patBId })).toBe(1);
    expect(await Meal.countDocuments({ userId: patBId })).toBe(1);
    expect(await Medication.countDocuments({ userId: patBId })).toBe(1);
    expect(await Activity.countDocuments({ userId: patBId })).toBe(1);
    expect(await HealthNote.countDocuments({ userId: patBId })).toBe(1);
    expect(await Appointment.countDocuments({ patientId: patBId })).toBe(1);
    expect(await DoctorPatientRequest.countDocuments({ patientId: patBId })).toBe(1);
    expect(await DoctorNote.countDocuments({ patientId: patBId })).toBe(1);
    expect(await Notification.countDocuments({ patientId: patBId })).toBe(1);
  });

  test('enforces backend role isolation independently across Patient, Doctor, and Admin endpoints', async () => {
    const admin = await ensureAdminLogin({ email: 'rbac_iso_admin@example.com' });
    const { res: pat } = await registerUser({ email: 'rbac_iso_pat@example.com' });
    const { res: doc } = await registerDoctor({ email: 'rbac_iso_doc@example.com' });

    // Doctor and Admin cannot access Patient self-tracking routes
    for (const nonPatientToken of [doc.body.token, admin.token]) {
      const patOnlyChecks = await Promise.all([
        request(app).get('/api/glucose').set('Authorization', `Bearer ${nonPatientToken}`),
        request(app).get('/api/glucose/stats').set('Authorization', `Bearer ${nonPatientToken}`),
        request(app)
          .post('/api/glucose')
          .set('Authorization', `Bearer ${nonPatientToken}`)
          .send({ value: 110, type: 'Fasting' }),
        request(app).get('/api/meals').set('Authorization', `Bearer ${nonPatientToken}`),
        request(app).get('/api/medications').set('Authorization', `Bearer ${nonPatientToken}`),
        request(app).get('/api/activities').set('Authorization', `Bearer ${nonPatientToken}`),
        request(app).get('/api/health-notes').set('Authorization', `Bearer ${nonPatientToken}`),
        request(app).get('/api/insights').set('Authorization', `Bearer ${nonPatientToken}`),
        request(app)
          .get('/api/appointments/patient')
          .set('Authorization', `Bearer ${nonPatientToken}`),
      ]);
      for (const r of patOnlyChecks) expect(r.status).toBe(403);
    }

    // Patient and Admin cannot access Doctor clinical routes
    for (const nonDoctorToken of [pat.body.token, admin.token]) {
      const docOnlyChecks = await Promise.all([
        request(app).get('/api/requests/doctor').set('Authorization', `Bearer ${nonDoctorToken}`),
        request(app)
          .get('/api/requests/linked-patients')
          .set('Authorization', `Bearer ${nonDoctorToken}`),
        request(app)
          .get('/api/appointments/doctor')
          .set('Authorization', `Bearer ${nonDoctorToken}`),
        request(app)
          .get('/api/notifications/doctor')
          .set('Authorization', `Bearer ${nonDoctorToken}`),
        request(app)
          .get(`/api/glucose/patient/${pat.body.user.id}`)
          .set('Authorization', `Bearer ${nonDoctorToken}`),
      ]);
      for (const r of docOnlyChecks) expect(r.status).toBe(403);
    }

    // Doctor directory omits sensitive personal fields like email and phone
    const directoryRes = await request(app)
      .get('/api/requests/doctors')
      .set('Authorization', `Bearer ${pat.body.token}`);
    expect(directoryRes.status).toBe(200);
    expect(directoryRes.body.length).toBeGreaterThanOrEqual(1);
    for (const docEntry of directoryRes.body) {
      expect(docEntry.password).toBeUndefined();
      expect(docEntry.email).toBeUndefined();
      expect(docEntry.phone).toBeUndefined();
    }
  });
});
