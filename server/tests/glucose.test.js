const { app, request, registerUser } = require('./testHelpers');

describe('Glucose Tracking API & Ownership', () => {
  test('requires authentication for glucose endpoints', async () => {
    const res = await request(app).get('/api/glucose');
    expect(res.status).toBe(401);
  });

  test('creates, lists, filters by date range, updates, computes stats, and deletes readings', async () => {
    const { res: reg } = await registerUser({ targetMin: 70, targetMax: 180 });
    const token = reg.body.token;

    // Create readings across different dates
    const create1 = await request(app)
      .post('/api/glucose')
      .set('Authorization', `Bearer ${token}`)
      .send({
        value: 110,
        type: 'Fasting',
        timestamp: '2026-12-01T07:30:00.000Z',
        notes: 'Morning reading',
      });
    expect(create1.status).toBe(201);
    expect(create1.body.value).toBe(110);
    expect(create1.body.notes).toBe('Morning reading');

    const create2 = await request(app)
      .post('/api/glucose')
      .set('Authorization', `Bearer ${token}`)
      .send({
        value: 210,
        type: 'After Meal',
        timestamp: '2026-12-10T14:00:00.000Z',
        notes: 'High after lunch',
      });
    expect(create2.status).toBe(201);

    // Date range filter
    const filtered = await request(app)
      .get('/api/glucose?startDate=2026-12-05&endDate=2026-12-15')
      .set('Authorization', `Bearer ${token}`);
    expect(filtered.status).toBe(200);
    expect(filtered.body).toHaveLength(1);
    expect(filtered.body[0].id).toBe(create2.body.id);

    // Stats check
    const statsRes = await request(app)
      .get('/api/glucose/stats')
      .set('Authorization', `Bearer ${token}`);
    expect(statsRes.status).toBe(200);
    expect(statsRes.body.total).toBe(2);
    expect(statsRes.body.average).toBe(160);
    expect(statsRes.body.timeInRange).toBe(50);
    expect(statsRes.body.high).toBe(1);
    expect(statsRes.body.low).toBe(0);

    // Update reading
    const updateRes = await request(app)
      .put(`/api/glucose/${create2.body.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ value: 165, notes: 'Corrected entry' });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.value).toBe(165);
    expect(updateRes.body.notes).toBe('Corrected entry');

    // Delete reading
    const deleteRes = await request(app)
      .delete(`/api/glucose/${create1.body.id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(deleteRes.status).toBe(200);

    const afterDelete = await request(app)
      .get('/api/glucose')
      .set('Authorization', `Bearer ${token}`);
    expect(afterDelete.body).toHaveLength(1);
  });

  test('rejects invalid glucose values and malformed IDs', async () => {
    const { res: reg } = await registerUser();
    const token = reg.body.token;

    const badValue = await request(app)
      .post('/api/glucose')
      .set('Authorization', `Bearer ${token}`)
      .send({ value: -5, type: 'Fasting' });
    expect(badValue.status).toBe(400);

    const badType = await request(app)
      .post('/api/glucose')
      .set('Authorization', `Bearer ${token}`)
      .send({ value: 120, type: 'InvalidType' });
    expect(badType.status).toBe(400);

    const badId = await request(app)
      .delete('/api/glucose/not-a-mongo-id')
      .set('Authorization', `Bearer ${token}`);
    expect(badId.status).toBe(400);
  });

  test('prevents another user from viewing, updating, or deleting someone else’s glucose records', async () => {
    const { res: userA } = await registerUser({ email: 'usera@example.com' });
    const { res: userB } = await registerUser({ email: 'userb@example.com' });

    const created = await request(app)
      .post('/api/glucose')
      .set('Authorization', `Bearer ${userA.body.token}`)
      .send({ value: 132, type: 'Before Meal' });
    const recordId = created.body.id;

    // User B does not see User A's readings
    const listB = await request(app)
      .get('/api/glucose')
      .set('Authorization', `Bearer ${userB.body.token}`);
    expect(listB.status).toBe(200);
    expect(listB.body).toHaveLength(0);

    // User B cannot update User A's reading
    const updateB = await request(app)
      .put(`/api/glucose/${recordId}`)
      .set('Authorization', `Bearer ${userB.body.token}`)
      .send({ value: 99 });
    expect(updateB.status).toBe(403);

    // User B cannot delete User A's reading
    const deleteB = await request(app)
      .delete(`/api/glucose/${recordId}`)
      .set('Authorization', `Bearer ${userB.body.token}`);
    expect(deleteB.status).toBe(403);
  });
});
