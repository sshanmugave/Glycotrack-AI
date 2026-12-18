const { config, validateEnv } = require('../config/env');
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

async function seedDatabase({ reset = false } = {}) {
  if (config.nodeEnv === 'production') {
    throw new Error('Default demo seeding is disabled in production.');
  }
  if (!config.mongodbUri) {
    throw new Error('MONGODB_URI is required to run the seed script.');
  }

  await connectDB(config.mongodbUri);

  if (reset) {
    await Promise.all([
      User.deleteMany({}),
      GlucoseReading.deleteMany({}),
      Meal.deleteMany({}),
      Medication.deleteMany({}),
      Activity.deleteMany({}),
      Appointment.deleteMany({}),
      HealthNote.deleteMany({}),
      DoctorPatientRequest.deleteMany({}),
      DoctorNote.deleteMany({}),
      Notification.deleteMany({}),
    ]);
  }

  const existingAdmin = await User.findOne({ email: 'admin@glycotrack.com' });
  const existingPatient = await User.findOne({ email: 'arun@glycotrack.com' });
  const existingDoctor = await User.findOne({ email: 'priya@glycotrack.com' });

  if (existingAdmin && existingPatient && existingDoctor && !reset) {
    console.log('Seed users already exist. Run with --reset to recreate demo data.');
    await disconnectDB();
    return;
  }

  if (!existingAdmin) {
    await User.create({
      name: 'System Administrator',
      email: 'admin@glycotrack.com',
      password: 'password123',
      role: 'admin',
      diabetesType: null,
      phone: '+91-9000000000',
      language: 'en',
      notificationsEnabled: true,
    });
  }

  const patient =
    existingPatient ||
    (await User.create({
      name: 'Arun Kumar',
      email: 'arun@glycotrack.com',
      password: 'password123',
      role: 'patient',
      diabetesType: 'Type 2',
      targetMin: 70,
      targetMax: 180,
      phone: '+91-9876543210',
      language: 'en',
      notificationsEnabled: true,
    }));

  const doctor =
    existingDoctor ||
    (await User.create({
      name: 'Dr. Priya Sharma',
      email: 'priya@glycotrack.com',
      password: 'password123',
      role: 'doctor',
      diabetesType: null,
      specialization: 'Endocrinology',
      hospitalName: 'KCT Medical Center',
      doctorUniqueId: 'DOC-10001',
      language: 'en',
      notificationsEnabled: true,
    }));

  await DoctorPatientRequest.findOneAndUpdate(
    { patientId: patient._id, doctorId: doctor._id },
    { status: 'approved' },
    { upsert: true, returnDocument: 'after' }
  );

  // Seed 7 days of glucose readings
  const glucoseSamples = [];
  for (let day = 0; day < 7; day += 1) {
    glucoseSamples.push(
      {
        userId: patient._id,
        value: 98 + (day % 4) * 5,
        type: 'Fasting',
        timestamp: daysAgoDate(day, 7, 15),
        notes: 'Morning fasting check',
      },
      {
        userId: patient._id,
        value: 145 + (day % 5) * 10,
        type: 'After Meal',
        timestamp: daysAgoDate(day, 14, 30),
        notes: '2 hours after lunch',
      },
      {
        userId: patient._id,
        value: 118 + (day % 3) * 6,
        type: 'Bedtime',
        timestamp: daysAgoDate(day, 22, 0),
        notes: '',
      }
    );
  }
  await GlucoseReading.insertMany(glucoseSamples);

  // Seed meals
  const mealSamples = [
    { name: 'Idli with Sambar', mealType: 'Breakfast', carbs: 34, days: 0, hour: 8 },
    { name: 'Brown Rice & Dal', mealType: 'Lunch', carbs: 48, days: 0, hour: 13 },
    { name: 'Chapati & Vegetable Sabzi', mealType: 'Dinner', carbs: 38, days: 1, hour: 20 },
    { name: 'Oats Porridge with Nuts', mealType: 'Breakfast', carbs: 29, days: 2, hour: 8 },
  ].map((m) => ({
    userId: patient._id,
    mealType: m.mealType,
    name: m.name,
    carbs: m.carbs,
    timestamp: daysAgoDate(m.days, m.hour, 0),
    notes: 'Home prepared',
  }));
  await Meal.insertMany(mealSamples);

  // Seed medications
  const today = dateStringOffset(0);
  const yesterday = dateStringOffset(-1);
  await Medication.insertMany([
    {
      userId: patient._id,
      name: 'Metformin',
      dosage: '500mg',
      frequency: 'Twice Daily',
      scheduledTime: '08:00',
      date: today,
      taken: true,
      takenAt: daysAgoDate(0, 8, 5),
      notes: 'Take with breakfast',
    },
    {
      userId: patient._id,
      name: 'Metformin',
      dosage: '500mg',
      frequency: 'Twice Daily',
      scheduledTime: '20:00',
      date: today,
      taken: false,
      notes: 'Take with dinner',
    },
    {
      userId: patient._id,
      name: 'Metformin',
      dosage: '500mg',
      frequency: 'Twice Daily',
      scheduledTime: '08:00',
      date: yesterday,
      taken: true,
      takenAt: daysAgoDate(1, 8, 10),
    },
  ]);

  // Seed activities
  await Activity.insertMany([
    {
      userId: patient._id,
      type: 'Walking',
      duration: 35,
      timestamp: daysAgoDate(0, 17, 30),
      notes: 'Evening brisk walk',
    },
    {
      userId: patient._id,
      type: 'Yoga',
      duration: 30,
      timestamp: daysAgoDate(1, 7, 0),
      notes: 'Morning mobility flow',
    },
    {
      userId: patient._id,
      type: 'Cycling',
      duration: 40,
      timestamp: daysAgoDate(3, 18, 0),
      notes: 'Park loop',
    },
  ]);

  // Seed appointments (both linked doctor and personal appointment)
  await Appointment.insertMany([
    {
      patientId: patient._id,
      doctorId: doctor._id,
      patientName: patient.name,
      doctorName: doctor.name,
      date: dateStringOffset(2),
      time: '10:30',
      type: 'Follow-up',
      status: 'scheduled',
      notes: 'Review 2-week glucose trend summary.',
    },
    {
      patientId: patient._id,
      doctorId: null,
      patientName: patient.name,
      doctorName: 'Dr. Ramesh Eye Clinic',
      date: dateStringOffset(10),
      time: '16:00',
      type: 'Check-up',
      status: 'scheduled',
      notes: 'Annual routine eye check-up.',
    },
  ]);

  // Seed personal health notes & doctor note
  await HealthNote.insertMany([
    {
      userId: patient._id,
      title: 'Post-walk energy log',
      content: 'Felt steady energy after a 35-minute evening walk.',
      category: 'Activity',
      noteDate: today,
    },
    {
      userId: patient._id,
      title: 'Questions for next check-up',
      content: 'Ask about timing of evening walk relative to dinner.',
      category: 'Doctor Questions',
      noteDate: today,
    },
  ]);

  await DoctorNote.create({
    doctorId: doctor._id,
    patientId: patient._id,
    doctorName: doctor.name,
    note: 'Consistent tracking this week. Please keep logging post-meal readings and activity notes before our follow-up.',
  });

  console.log(
    'Database seeded successfully with admin (admin@glycotrack.com), patient (arun@glycotrack.com), and doctor (priya@glycotrack.com).'
  );
  await disconnectDB();
}

if (require.main === module) {
  validateEnv();
  seedDatabase({ reset: process.argv.includes('--reset') })
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Seed failed:', err.message);
      process.exit(1);
    });
}

module.exports = { seedDatabase };
