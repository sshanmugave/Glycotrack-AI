const { app, request, registerUser } = require('./testHelpers');

describe('Meals, Medications, Activities, Health Notes & Educational Insights', () => {
  test('supports full Meal CRUD, carb lookup, and ownership isolation', async () => {
    const { res: userA } = await registerUser({ email: 'meal_a@example.com' });
    const { res: userB } = await registerUser({ email: 'meal_b@example.com' });
    const tokenA = userA.body.token;
    const tokenB = userB.body.token;

    const estimateRes = await request(app)
      .post('/api/meals/estimate')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ description: '2 idli with sambar' });
    expect(estimateRes.status).toBe(200);
    expect(estimateRes.body.estimatedCarbs).toBe(20);
    expect(estimateRes.body.isReferenceEstimate).toBe(true);

    const createMeal = await request(app)
      .post('/api/meals')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        mealType: 'Breakfast',
        name: 'Oats with berries',
        carbs: 32,
        notes: 'Low sugar',
      });
    expect(createMeal.status).toBe(201);
    expect(createMeal.body.mealType).toBe('Breakfast');

    const updateMeal = await request(app)
      .put(`/api/meals/${createMeal.body.id}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ carbs: 28, notes: 'Adjusted portion' });
    expect(updateMeal.status).toBe(200);
    expect(updateMeal.body.carbs).toBe(28);

    const forbiddenDelete = await request(app)
      .delete(`/api/meals/${createMeal.body.id}`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(forbiddenDelete.status).toBe(403);

    const deleteMeal = await request(app)
      .delete(`/api/meals/${createMeal.body.id}`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(deleteMeal.status).toBe(200);
  });

  test('supports Medication CRUD, marking taken/untaken, and adherence calculation', async () => {
    const { res: userA } = await registerUser({ email: 'med_a@example.com' });
    const { res: userB } = await registerUser({ email: 'med_b@example.com' });
    const tokenA = userA.body.token;

    const createMed = await request(app)
      .post('/api/medications')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        name: 'Metformin',
        dosage: '500mg',
        frequency: 'Twice Daily',
        scheduledTime: '08:00',
        notes: 'With meal',
      });
    expect(createMed.status).toBe(201);
    expect(createMed.body.dosage).toBe('500mg');
    expect(createMed.body.dose).toBe('500mg');
    expect(createMed.body.frequency).toBe('Twice Daily');

    const markTaken = await request(app)
      .put(`/api/medications/${createMed.body.id}/taken`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ taken: true });
    expect(markTaken.status).toBe(200);
    expect(markTaken.body.taken).toBe(true);
    expect(markTaken.body.takenAt).toBeTruthy();

    const adherence = await request(app)
      .get('/api/medications/adherence')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(adherence.status).toBe(200);
    expect(adherence.body.adherencePercent).toBe(100);

    const updateMed = await request(app)
      .put(`/api/medications/${createMed.body.id}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ dosage: '850mg', taken: false });
    expect(updateMed.status).toBe(200);
    expect(updateMed.body.dosage).toBe('850mg');
    expect(updateMed.body.taken).toBe(false);

    const forbiddenUpdate = await request(app)
      .put(`/api/medications/${createMed.body.id}`)
      .set('Authorization', `Bearer ${userB.body.token}`)
      .send({ dosage: '100mg' });
    expect(forbiddenUpdate.status).toBe(403);
  });

  test('supports Activity CRUD and weekly stats', async () => {
    const { res: userA } = await registerUser({ email: 'act_a@example.com' });
    const tokenA = userA.body.token;

    const created = await request(app)
      .post('/api/activities')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        type: 'Walking',
        duration: 45,
        notes: 'Park walk',
      });
    expect(created.status).toBe(201);

    const updated = await request(app)
      .put(`/api/activities/${created.body.id}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ duration: 50 });
    expect(updated.status).toBe(200);
    expect(updated.body.duration).toBe(50);

    const weekly = await request(app)
      .get('/api/activities/weekly')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(weekly.status).toBe(200);
    expect(weekly.body.totalMinutes).toBe(50);
    expect(weekly.body.sessionsThisWeek).toBe(1);

    const delActivity = await request(app)
      .delete(`/api/activities/${created.body.id}`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(delActivity.status).toBe(200);
  });

  test('enforces cross-patient data isolation and unauthenticated 401 rejections across all tracking APIs', async () => {
    const unauthEndpoints = [
      '/api/meals',
      '/api/medications',
      '/api/activities',
      '/api/health-notes',
      '/api/insights',
      '/api/appointments/patient',
    ];
    for (const endpoint of unauthEndpoints) {
      const res = await request(app).get(endpoint);
      expect(res.status).toBe(401);
    }

    const { res: patA } = await registerUser({ email: 'sec_pat_a@example.com' });
    const { res: patB } = await registerUser({ email: 'sec_pat_b@example.com' });
    const tokenA = patA.body.token;
    const tokenB = patB.body.token;

    const mealA = await request(app)
      .post('/api/meals')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ mealType: 'Lunch', name: 'Millet rice', carbs: 45 });
    const medA = await request(app)
      .post('/api/medications')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ name: 'Glimepiride', dosage: '1mg', scheduledTime: '08:00' });
    const actA = await request(app)
      .post('/api/activities')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ type: 'Cycling', duration: 40 });
    const noteA = await request(app)
      .post('/api/health-notes')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ title: 'Private note', content: 'Patient A only', category: 'General' });

    // Patient B sees zero Patient A records when listing collections
    const [mealsB, medsB, actsB, notesB] = await Promise.all([
      request(app).get('/api/meals').set('Authorization', `Bearer ${tokenB}`),
      request(app).get('/api/medications').set('Authorization', `Bearer ${tokenB}`),
      request(app).get('/api/activities').set('Authorization', `Bearer ${tokenB}`),
      request(app).get('/api/health-notes').set('Authorization', `Bearer ${tokenB}`),
    ]);
    expect(mealsB.body).toHaveLength(0);
    expect(medsB.body).toHaveLength(0);
    expect(actsB.body).toHaveLength(0);
    expect(notesB.body).toHaveLength(0);

    // Patient B cannot mutate or delete Patient A records (403 Forbidden)
    const forbiddenChecks = await Promise.all([
      request(app)
        .put(`/api/meals/${mealA.body.id}`)
        .set('Authorization', `Bearer ${tokenB}`)
        .send({ carbs: 10 }),
      request(app)
        .put(`/api/medications/${medA.body.id}/taken`)
        .set('Authorization', `Bearer ${tokenB}`)
        .send({ taken: true }),
      request(app)
        .delete(`/api/medications/${medA.body.id}`)
        .set('Authorization', `Bearer ${tokenB}`),
      request(app)
        .put(`/api/activities/${actA.body.id}`)
        .set('Authorization', `Bearer ${tokenB}`)
        .send({ duration: 15 }),
      request(app)
        .delete(`/api/activities/${actA.body.id}`)
        .set('Authorization', `Bearer ${tokenB}`),
      request(app)
        .put(`/api/health-notes/${noteA.body.id}`)
        .set('Authorization', `Bearer ${tokenB}`)
        .send({ title: 'Tampered' }),
      request(app)
        .delete(`/api/health-notes/${noteA.body.id}`)
        .set('Authorization', `Bearer ${tokenB}`),
    ]);
    for (const check of forbiddenChecks) {
      expect(check.status).toBe(403);
    }

    // Activity custom range avgMinutesPerDay scales across date range instead of hardcoded 7 days
    await request(app)
      .post('/api/activities')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ type: 'Walking', duration: 20, timestamp: '2026-12-01T08:00:00.000Z' });
    const rangeStats = await request(app)
      .get('/api/activities/weekly?startDate=2026-12-01&endDate=2026-12-10')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(rangeStats.status).toBe(200);
    expect(rangeStats.body.totalMinutes).toBe(20);
    expect(rangeStats.body.avgMinutesPerDay).toBe(2);
  });

  test('supports Personal Health Notes CRUD and ownership isolation', async () => {
    const { res: userA } = await registerUser({ email: 'notes_a@example.com' });
    const { res: userB } = await registerUser({ email: 'notes_b@example.com' });

    const created = await request(app)
      .post('/api/health-notes')
      .set('Authorization', `Bearer ${userA.body.token}`)
      .send({
        title: 'Sleep quality observation',
        content: 'Slept 7.5 hours, morning energy felt good.',
        category: 'General',
        noteDate: '2026-12-15',
      });
    expect(created.status).toBe(201);
    expect(created.body.title).toBe('Sleep quality observation');

    const fetched = await request(app)
      .get('/api/health-notes')
      .set('Authorization', `Bearer ${userA.body.token}`);
    expect(fetched.status).toBe(200);
    expect(fetched.body).toHaveLength(1);

    const forbiddenRead = await request(app)
      .get(`/api/health-notes/${created.body.id}`)
      .set('Authorization', `Bearer ${userB.body.token}`);
    expect(forbiddenRead.status).toBe(403);

    const updated = await request(app)
      .put(`/api/health-notes/${created.body.id}`)
      .set('Authorization', `Bearer ${userA.body.token}`)
      .send({ content: 'Updated note content', category: 'Symptoms' });
    expect(updated.status).toBe(200);
    expect(updated.body.category).toBe('Symptoms');

    const deleted = await request(app)
      .delete(`/api/health-notes/${created.body.id}`)
      .set('Authorization', `Bearer ${userA.body.token}`);
    expect(deleted.status).toBe(200);
  });

  test('returns explainable educational insights with disclaimer and no medical prescriptions', async () => {
    const { res: userA } = await registerUser({ email: 'insights@example.com' });
    const token = userA.body.token;

    const now = new Date();
    const tenDaysAgo = new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000).toISOString();

    await request(app)
      .post('/api/glucose')
      .set('Authorization', `Bearer ${token}`)
      .send({ value: 120, type: 'Fasting', timestamp: tenDaysAgo });

    await request(app)
      .post('/api/glucose')
      .set('Authorization', `Bearer ${token}`)
      .send({ value: 150, type: 'Fasting', timestamp: now.toISOString() });

    await request(app)
      .post('/api/activities')
      .set('Authorization', `Bearer ${token}`)
      .send({ type: 'Walking', duration: 30, timestamp: now.toISOString() });

    const insightsRes = await request(app)
      .get('/api/insights')
      .set('Authorization', `Bearer ${token}`);

    expect(insightsRes.status).toBe(200);
    expect(insightsRes.body.isEducational).toBe(true);
    expect(insightsRes.body.disclaimer).toMatch(/does not provide medical diagnoses/i);
    expect(insightsRes.body.weeklySummary.avgGlucose).toBe(150);
    expect(insightsRes.body.weeklySummary.previousAvgGlucose).toBe(120);
    expect(insightsRes.body.weeklySummary.glucoseChange).toBe(30);
    expect(
      insightsRes.body.insights.some((item) => item.id === 'insight-glucose-change')
    ).toBe(true);
    expect(
      insightsRes.body.insights.some((item) => item.id === 'insight-missing-records')
    ).toBe(true);
  });
});
