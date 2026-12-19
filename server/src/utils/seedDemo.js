const { config, validateEnv, validateDemoPasswords } = require('../config/env');
const { connectDB, disconnectDB } = require('../config/db');
const {
  User,
  GlucoseReading,
  Meal,
  Medication,
  Activity,
  Appointment,
  HealthNote,
  DoctorPatientRequest,
  DoctorNote,
  Notification,
} = require('../models');

function daysAgoDate(days, hour = 12, minute = 0) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, minute, 0, 0);
  return d;
}

function dateStringOffset(daysOffset) {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  return d.toISOString().split('T')[0];
}

async function resolveDemoDoctorUniqueId() {
  const preferred = 'DOC-DEMO1';
  const taken = await User.exists({ doctorUniqueId: preferred });
  if (!taken) return preferred;
  return `DOC-D${Date.now().toString().slice(-5)}`;
}

async function upsertDemoAccount(spec, extraFields = {}) {
  const existing = await User.findOne({ email: spec.email }).select('+password');
  if (existing) {
    if (!existing.isDemo) {
      throw new Error(
        `Refusing to modify non-demo account "${spec.email}". Configure a dedicated DEMO_*_EMAIL.`
      );
    }

    const passwordMatches = await existing.comparePassword(spec.password);
    if (!passwordMatches) {
      existing.password = spec.password;
      await existing.save();
    }
    return { user: existing, created: false };
  }

  const created = await User.create({
    name: spec.name,
    email: spec.email,
    password: spec.password,
    isDemo: true,
    language: 'en',
    notificationsEnabled: true,
    ...extraFields,
  });

  return { user: created, created: true };
}

/**
 * Safely creates or syncs dedicated isolated evaluator demo accounts (Admin, Doctor, Patient)
 * with purely synthetic sample records. Safe for production because non-demo data is never modified.
 */
async function ensureDemoData({ resetDemo = false, connect = true } = {}) {
  if (!config.demoMode) {
    throw new Error('DEMO_MODE must be set to "true" to provision or sync demo accounts.');
  }
  if (connect && !config.mongodbUri) {
    throw new Error('MONGODB_URI is required to provision demo accounts.');
  }

  validateDemoPasswords();

  const { admin: adminSpec, doctor: doctorSpec, patient: patientSpec } = config.demoUsers;
  const distinctEmails = new Set([adminSpec.email, doctorSpec.email, patientSpec.email]);
  if (distinctEmails.size !== 3) {
    throw new Error('DEMO_ADMIN_EMAIL, DEMO_DOCTOR_EMAIL, and DEMO_PATIENT_EMAIL must be distinct.');
  }

  if (connect) {
    await connectDB(config.mongodbUri);
  }

  try {
    if (resetDemo) {
      const existingDemoUsers = await User.find({ isDemo: true }).select('_id');
      const demoIds = existingDemoUsers.map((u) => u._id);

      if (demoIds.length > 0) {
        await Promise.all([
          GlucoseReading.deleteMany({ userId: { $in: demoIds } }),
          Meal.deleteMany({ userId: { $in: demoIds } }),
          Medication.deleteMany({ userId: { $in: demoIds } }),
          Activity.deleteMany({ userId: { $in: demoIds } }),
          HealthNote.deleteMany({ userId: { $in: demoIds } }),
          Appointment.deleteMany({
            $or: [{ patientId: { $in: demoIds } }, { doctorId: { $in: demoIds } }],
          }),
          DoctorPatientRequest.deleteMany({
            $or: [{ patientId: { $in: demoIds } }, { doctorId: { $in: demoIds } }],
          }),
          DoctorNote.deleteMany({
            $or: [{ patientId: { $in: demoIds } }, { doctorId: { $in: demoIds } }],
          }),
          Notification.deleteMany({
            $or: [{ patientId: { $in: demoIds } }, { doctorId: { $in: demoIds } }],
          }),
          User.deleteMany({ _id: { $in: demoIds } }),
        ]);
      }
    }

    const { user: admin } = await upsertDemoAccount(adminSpec, {
      role: 'admin',
      diabetesType: null,
      phone: '',
    });

    const doctorUniqueId = await resolveDemoDoctorUniqueId();
    const { user: doctor } = await upsertDemoAccount(doctorSpec, {
      role: 'doctor',
      diabetesType: null,
      specialization: 'Endocrinology',
      hospitalName: 'GlycoTrack Demo Clinic',
      doctorUniqueId,
    });

    const { user: patient } = await upsertDemoAccount(patientSpec, {
      role: 'patient',
      diabetesType: 'Type 2',
      targetMin: 70,
      targetMax: 180,
      phone: '',
    });

    await DoctorPatientRequest.findOneAndUpdate(
      { patientId: patient._id, doctorId: doctor._id },
      { status: 'approved' },
      { upsert: true, returnDocument: 'after' }
    );

    const existingReadingsCount = await GlucoseReading.countDocuments({ userId: patient._id });
    let seededSampleRecords = false;

    if (existingReadingsCount === 0) {
      const glucoseSamples = [];
      for (let day = 0; day < 7; day += 1) {
        glucoseSamples.push(
          {
            userId: patient._id,
            value: 96 + (day % 4) * 5,
            type: 'Fasting',
            timestamp: daysAgoDate(day, 7, 15),
            notes: 'Synthetic fasting check',
          },
          {
            userId: patient._id,
            value: 142 + (day % 5) * 9,
            type: 'After Meal',
            timestamp: daysAgoDate(day, 14, 30),
            notes: 'Synthetic post-lunch check',
          },
          {
            userId: patient._id,
            value: 116 + (day % 3) * 6,
            type: 'Bedtime',
            timestamp: daysAgoDate(day, 22, 0),
            notes: '',
          }
        );
      }
      await GlucoseReading.insertMany(glucoseSamples);

      const mealSamples = [
        { name: 'Millet Dosa & Chutney', mealType: 'Breakfast', carbs: 32, days: 0, hour: 8 },
        { name: 'Quinoa Bowl with Grilled Tofu', mealType: 'Lunch', carbs: 42, days: 0, hour: 13 },
        { name: 'Whole Wheat Phulka & Palak Dal', mealType: 'Dinner', carbs: 36, days: 1, hour: 20 },
        { name: 'Overnight Oats with Chia', mealType: 'Breakfast', carbs: 28, days: 2, hour: 8 },
      ].map((m) => ({
        userId: patient._id,
        mealType: m.mealType,
        name: m.name,
        carbs: m.carbs,
        timestamp: daysAgoDate(m.days, m.hour, 0),
        notes: 'Synthetic sample meal entry',
      }));
      await Meal.insertMany(mealSamples);

      const today = dateStringOffset(0);
      const yesterday = dateStringOffset(-1);
      await Medication.insertMany([
        {
          userId: patient._id,
          name: 'Metformin (Sample)',
          dosage: '500mg',
          frequency: 'Twice Daily',
          scheduledTime: '08:00',
          date: today,
          taken: true,
          takenAt: daysAgoDate(0, 8, 5),
          notes: 'Synthetic morning medication sample',
        },
        {
          userId: patient._id,
          name: 'Metformin (Sample)',
          dosage: '500mg',
          frequency: 'Twice Daily',
          scheduledTime: '20:00',
          date: today,
          taken: false,
          notes: 'Synthetic evening medication sample',
        },
        {
          userId: patient._id,
          name: 'Metformin (Sample)',
          dosage: '500mg',
          frequency: 'Twice Daily',
          scheduledTime: '08:00',
          date: yesterday,
          taken: true,
          takenAt: daysAgoDate(1, 8, 10),
        },
      ]);

      await Activity.insertMany([
        {
          userId: patient._id,
          type: 'Walking',
          duration: 30,
          timestamp: daysAgoDate(0, 17, 30),
          notes: 'Synthetic brisk walk sample',
        },
        {
          userId: patient._id,
          type: 'Yoga',
          duration: 25,
          timestamp: daysAgoDate(1, 7, 15),
          notes: 'Synthetic stretching session',
        },
        {
          userId: patient._id,
          type: 'Cycling',
          duration: 35,
          timestamp: daysAgoDate(3, 18, 0),
          notes: 'Synthetic stationary cycling',
        },
      ]);

      await Appointment.insertMany([
        {
          patientId: patient._id,
          doctorId: doctor._id,
          patientName: patient.name,
          doctorName: doctor.name,
          date: dateStringOffset(3),
          time: '11:00',
          type: 'Follow-up',
          status: 'scheduled',
          notes: 'Synthetic telemedicine follow-up review.',
        },
        {
          patientId: patient._id,
          doctorId: null,
          patientName: patient.name,
          doctorName: 'Sample Dental & Eye Clinic',
          date: dateStringOffset(12),
          time: '15:30',
          type: 'Check-up',
          status: 'scheduled',
          notes: 'Synthetic personal preventive check-up.',
        },
      ]);

      await HealthNote.insertMany([
        {
          userId: patient._id,
          title: 'Synthetic Tracking Summary',
          content: 'Sample personal note demonstrating post-walk reflection tracking.',
          category: 'Activity',
          noteDate: today,
        },
        {
          userId: patient._id,
          title: 'Evaluator Questions Example',
          content: 'Sample note prepared for upcoming demo consultation.',
          category: 'Doctor Questions',
          noteDate: today,
        },
      ]);

      await DoctorNote.create({
        doctorId: doctor._id,
        patientId: patient._id,
        doctorName: doctor.name,
        note: 'Synthetic clinician review note: keep logging post-meal glucose entries and activity sessions.',
      });

      seededSampleRecords = true;
    }

    return {
      adminEmail: admin.email,
      doctorEmail: doctor.email,
      patientEmail: patient.email,
      seededSampleRecords,
    };
  } finally {
    if (connect) {
      await disconnectDB();
    }
  }
}

if (require.main === module) {
  validateEnv();
  ensureDemoData({ resetDemo: process.argv.includes('--reset'), connect: true })
    .then((summary) => {
      console.log(
        `Demo accounts verified (${summary.adminEmail}, ${summary.doctorEmail}, ${summary.patientEmail}). Sample records seeded: ${summary.seededSampleRecords}.`
      );
      process.exit(0);
    })
    .catch((err) => {
      console.error('Demo provisioning failed:', err.message);
      process.exit(1);
    });
}

module.exports = { ensureDemoData };
