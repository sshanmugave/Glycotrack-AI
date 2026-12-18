const { app, request, registerUser, registerDoctor } = require('./testHelpers');

describe('Appointments (Personal & Telemedicine) and Doctor Authorization', () => {
  test('supports personal appointment CRUD without linking a registered doctor', async () => {
    const { res: patient } = await registerUser({ email: 'appt_personal@example.com' });
    const { res: otherPatient } = await registerUser({ email: 'appt_other@example.com' });
    const token = patient.body.token;

    // Missing both doctorId and doctorName should fail validation
    const invalidRes = await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: '2026-12-25', time: '10:00' });
    expect(invalidRes.status).toBe(400);

    // Create personal appointment using doctorName directly
    const createRes = await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${token}`)
      .send({
        doctorName: 'Dr. Kavitha Clinic',
        date: '2028-12-28',
        time: '11:30',
        type: 'Check-up',
        notes: 'Quarterly HbA1c review',
      });
    expect(createRes.status).toBe(201);
    expect(createRes.body.doctorId).toBeNull();
    expect(createRes.body.doctorName).toBe('Dr. Kavitha Clinic');

    const upcomingRes = await request(app)
      .get('/api/appointments/patient?timeframe=upcoming')
      .set('Authorization', `Bearer ${token}`);
    expect(upcomingRes.status).toBe(200);
    expect(upcomingRes.body).toHaveLength(1);

    const pastRes = await request(app)
      .get('/api/appointments/patient?timeframe=past')
      .set('Authorization', `Bearer ${token}`);
    expect(pastRes.status).toBe(200);
    expect(pastRes.body).toHaveLength(0);

    // Edit appointment
    const updateRes = await request(app)
      .put(`/api/appointments/${createRes.body.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        doctorName: 'Dr. Kavitha Diabetes Care',
        time: '12:00',
        notes: 'Bring lab report',
      });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.doctorName).toBe('Dr. Kavitha Diabetes Care');
    expect(updateRes.body.time).toBe('12:00');

    // Unauthorized user cannot edit or delete
    const forbiddenUpdate = await request(app)
      .put(`/api/appointments/${createRes.body.id}`)
      .set('Authorization', `Bearer ${otherPatient.body.token}`)
      .send({ time: '13:00' });
    expect(forbiddenUpdate.status).toBe(403);

    const forbiddenDelete = await request(app)
      .delete(`/api/appointments/${createRes.body.id}`)
      .set('Authorization', `Bearer ${otherPatient.body.token}`);
    expect(forbiddenDelete.status).toBe(403);

    // Delete own appointment
    const deleteRes = await request(app)
      .delete(`/api/appointments/${createRes.body.id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(deleteRes.status).toBe(200);
  });

  test('enforces doctor-patient linking for telemedicine appointments, patient data, notes, and notifications', async () => {
    const { res: patient } = await registerUser({ email: 'tele_pat@example.com' });
    const { res: doctor1 } = await registerDoctor({ email: 'tele_doc1@example.com' });
    const { res: doctor2 } = await registerDoctor({ email: 'tele_doc2@example.com' });

    const patToken = patient.body.token;
    const doc1Token = doctor1.body.token;
    const doc2Token = doctor2.body.token;
    const doc1Id = doctor1.body.user.id;
    const patId = patient.body.user.id;

    // Booking with unlinked doctor fails
    const unlinkedBook = await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${patToken}`)
      .send({
        doctorId: doc1Id,
        date: '2026-12-30',
        time: '09:30',
      });
    expect(unlinkedBook.status).toBe(403);

    // Patient sends request to Doctor 1
    const reqRes = await request(app)
      .post('/api/requests/send')
      .set('Authorization', `Bearer ${patToken}`)
      .send({ doctorId: doc1Id });
    expect(reqRes.status).toBe(201);

    // Doctor 2 cannot approve Doctor 1's request
    const wrongDocApprove = await request(app)
      .put(`/api/requests/update-status/${reqRes.body.id}`)
      .set('Authorization', `Bearer ${doc2Token}`)
      .send({ status: 'approved' });
    expect(wrongDocApprove.status).toBe(403);

    // Doctor 1 approves request
    const approveRes = await request(app)
      .put(`/api/requests/update-status/${reqRes.body.id}`)
      .set('Authorization', `Bearer ${doc1Token}`)
      .send({ status: 'approved' });
    expect(approveRes.status).toBe(200);
    expect(approveRes.body.status).toBe('approved');

    // Now telemedicine appointment succeeds
    const linkedBook = await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${patToken}`)
      .send({
        doctorId: doc1Id,
        date: '2026-12-30',
        time: '09:30',
        type: 'Follow-up',
      });
    expect(linkedBook.status).toBe(201);
    expect(linkedBook.body.doctorId).toBe(doc1Id);

    // Critical glucose reading triggers notification for linked Doctor 1 only
    const criticalGlucose = await request(app)
      .post('/api/glucose')
      .set('Authorization', `Bearer ${patToken}`)
      .send({ value: 275, type: 'After Meal' });
    expect(criticalGlucose.status).toBe(201);

    const doc1Notifs = await request(app)
      .get('/api/notifications/doctor')
      .set('Authorization', `Bearer ${doc1Token}`);
    expect(doc1Notifs.status).toBe(200);
    expect(doc1Notifs.body).toHaveLength(1);
    const notifId = doc1Notifs.body[0].id;

    // Patient and Doctor 2 cannot mark Doctor 1's notification read (IDOR fix)
    const patMarkRead = await request(app)
      .put(`/api/notifications/read/${notifId}`)
      .set('Authorization', `Bearer ${patToken}`);
    expect(patMarkRead.status).toBe(403);

    const doc2MarkRead = await request(app)
      .put(`/api/notifications/read/${notifId}`)
      .set('Authorization', `Bearer ${doc2Token}`);
    expect(doc2MarkRead.status).toBe(403);

    // Doctor 1 marks own notification read
    const doc1MarkRead = await request(app)
      .put(`/api/notifications/read/${notifId}`)
      .set('Authorization', `Bearer ${doc1Token}`);
    expect(doc1MarkRead.status).toBe(200);
    expect(doc1MarkRead.body.read).toBe(true);

    // Doctor 1 can read linked patient stats & write doctor note; Doctor 2 is blocked
    const doc2PatientStats = await request(app)
      .get(`/api/glucose/patient/${patId}/stats`)
      .set('Authorization', `Bearer ${doc2Token}`);
    expect(doc2PatientStats.status).toBe(403);

    const doc1PatientStats = await request(app)
      .get(`/api/glucose/patient/${patId}/stats`)
      .set('Authorization', `Bearer ${doc1Token}`);
    expect(doc1PatientStats.status).toBe(200);
    expect(doc1PatientStats.body.total).toBe(1);

    const noteRes = await request(app)
      .post('/api/notes')
      .set('Authorization', `Bearer ${doc1Token}`)
      .send({ patientId: patId, note: 'Keep monitoring after meals.' });
    expect(noteRes.status).toBe(201);

    const patNotes = await request(app)
      .get(`/api/notes/${patId}`)
      .set('Authorization', `Bearer ${patToken}`);
    expect(patNotes.status).toBe(200);
    expect(patNotes.body).toHaveLength(1);

    // Role boundaries: another patient cannot view patient's doctor notes, and patient cannot access doctor-only routes
    const { res: otherPat } = await registerUser({ email: 'other_notes@example.com' });
    const otherPatNotes = await request(app)
      .get(`/api/notes/${patId}`)
      .set('Authorization', `Bearer ${otherPat.body.token}`);
    expect(otherPatNotes.status).toBe(403);

    const patDoctorAppts = await request(app)
      .get('/api/appointments/doctor')
      .set('Authorization', `Bearer ${patToken}`);
    expect(patDoctorAppts.status).toBe(403);

    const docBookAppt = await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${doc1Token}`)
      .send({ doctorName: 'Self', date: '2028-01-01', time: '09:00' });
    expect(docBookAppt.status).toBe(403);

    // Additional strict RBAC checks between patient and doctor endpoints
    const patDocReqs = await request(app)
      .get('/api/requests/doctor')
      .set('Authorization', `Bearer ${patToken}`);
    expect(patDocReqs.status).toBe(403);

    const patLinkedPatients = await request(app)
      .get('/api/requests/linked-patients')
      .set('Authorization', `Bearer ${patToken}`);
    expect(patLinkedPatients.status).toBe(403);

    const patNotifUnread = await request(app)
      .get('/api/notifications/unread-count')
      .set('Authorization', `Bearer ${patToken}`);
    expect(patNotifUnread.status).toBe(403);

    const patWriteDocNote = await request(app)
      .post('/api/notes')
      .set('Authorization', `Bearer ${patToken}`)
      .send({ patientId: patId, note: 'Patient impersonating doctor' });
    expect(patWriteDocNote.status).toBe(403);

    const docPatAppts = await request(app)
      .get('/api/appointments/patient')
      .set('Authorization', `Bearer ${doc1Token}`);
    expect(docPatAppts.status).toBe(403);

    const docSendReq = await request(app)
      .post('/api/requests/send')
      .set('Authorization', `Bearer ${doc1Token}`)
      .send({ doctorId: doc1Id });
    expect(docSendReq.status).toBe(403);

    const doc2PatientReadings = await request(app)
      .get(`/api/glucose/patient/${patId}`)
      .set('Authorization', `Bearer ${doc2Token}`);
    expect(doc2PatientReadings.status).toBe(403);
  });
});
