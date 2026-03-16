// ============================================
// GlycoTrack AI - Mock Database
// In-memory data store with seed data
// ============================================

const { v4: uuidv4 } = require('uuid');
const bcrypt = require('bcryptjs');

// ---- Helper: generate dates for last N days ----
function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString();
}

function todayAt(hour, min = 0) {
  const d = new Date();
  d.setHours(hour, min, 0, 0);
  return d.toISOString();
}

// ---- Seed Users ----
const hashedPassword = bcrypt.hashSync('password123', 10);

const users = [
  {
    id: 'user-1',
    name: 'Arun Kumar',
    email: 'arun@glycotrack.com',
    password: hashedPassword,
    diabetesType: 'Type 2',
    targetMin: 70,
    targetMax: 180,
    role: 'patient',
    language: 'en',
    notificationsEnabled: true,
  },
  {
    id: 'user-2',
    name: 'Dr. Priya Sharma',
    email: 'priya@glycotrack.com',
    password: hashedPassword,
    diabetesType: null,
    targetMin: 70,
    targetMax: 180,
    role: 'doctor',
    specialization: 'Endocrinology',
    hospitalName: 'KCT Medical Center',
    doctorUniqueId: 'DOC-10001',
    language: 'en',
    notificationsEnabled: true,
  },
  {
    id: 'user-3',
    name: 'Meena Devi',
    email: 'meena@glycotrack.com',
    password: hashedPassword,
    diabetesType: null,
    targetMin: 70,
    targetMax: 180,
    role: 'caregiver',
    language: 'en',
    notificationsEnabled: true,
  },
];

// ---- Seed Glucose Readings (last 14 days for user-1) ----
const glucoseTypes = ['Fasting', 'Before Meal', 'After Meal', 'Bedtime'];

const glucoseReadings = [];
for (let day = 0; day < 14; day++) {
  const readings = [
    { hour: 6, type: 'Fasting', range: [80, 130] },
    { hour: 12, type: 'Before Meal', range: [90, 150] },
    { hour: 14, type: 'After Meal', range: [120, 220] },
    { hour: 22, type: 'Bedtime', range: [100, 160] },
  ];
  readings.forEach((r) => {
    const value = Math.floor(Math.random() * (r.range[1] - r.range[0])) + r.range[0];
    const d = new Date();
    d.setDate(d.getDate() - day);
    d.setHours(r.hour, Math.floor(Math.random() * 60), 0, 0);
    glucoseReadings.push({
      id: uuidv4(),
      userId: 'user-1',
      value,
      type: r.type,
      timestamp: d.toISOString(),
    });
  });
}

// ---- Seed Meals (last 7 days for user-1) ----
const meals = [];
const mealNames = ['Idli with Sambar', 'Rice & Dal', 'Chapati & Sabzi', 'Dosa', 'Oats Porridge', 'Vegetable Biryani', 'Fruit Salad'];
for (let day = 0; day < 7; day++) {
  const d = new Date();
  d.setDate(d.getDate() - day);
  // Breakfast
  d.setHours(8, 0, 0, 0);
  meals.push({
    id: uuidv4(),
    userId: 'user-1',
    name: mealNames[day % mealNames.length],
    carbs: Math.floor(Math.random() * 40) + 20,
    image: null,
    timestamp: new Date(d).toISOString(),
  });
  // Lunch
  d.setHours(13, 0, 0, 0);
  meals.push({
    id: uuidv4(),
    userId: 'user-1',
    name: mealNames[(day + 1) % mealNames.length],
    carbs: Math.floor(Math.random() * 50) + 30,
    image: null,
    timestamp: new Date(d).toISOString(),
  });
  // Dinner
  d.setHours(20, 0, 0, 0);
  meals.push({
    id: uuidv4(),
    userId: 'user-1',
    name: mealNames[(day + 2) % mealNames.length],
    carbs: Math.floor(Math.random() * 50) + 25,
    image: null,
    timestamp: new Date(d).toISOString(),
  });
}

// ---- Seed Medications ----
const medications = [
  {
    id: uuidv4(),
    userId: 'user-1',
    name: 'Metformin',
    dose: '500mg',
    scheduledTime: '08:00',
    taken: true,
    date: new Date().toISOString().split('T')[0],
  },
  {
    id: uuidv4(),
    userId: 'user-1',
    name: 'Metformin',
    dose: '500mg',
    scheduledTime: '20:00',
    taken: false,
    date: new Date().toISOString().split('T')[0],
  },
  {
    id: uuidv4(),
    userId: 'user-1',
    name: 'Glimepiride',
    dose: '1mg',
    scheduledTime: '07:30',
    taken: true,
    date: new Date().toISOString().split('T')[0],
  },
];

// Add historical medication data
for (let day = 1; day <= 7; day++) {
  const d = new Date();
  d.setDate(d.getDate() - day);
  const dateStr = d.toISOString().split('T')[0];
  medications.push(
    { id: uuidv4(), userId: 'user-1', name: 'Metformin', dose: '500mg', scheduledTime: '08:00', taken: Math.random() > 0.15, date: dateStr },
    { id: uuidv4(), userId: 'user-1', name: 'Metformin', dose: '500mg', scheduledTime: '20:00', taken: Math.random() > 0.2, date: dateStr },
    { id: uuidv4(), userId: 'user-1', name: 'Glimepiride', dose: '1mg', scheduledTime: '07:30', taken: Math.random() > 0.1, date: dateStr }
  );
}

// ---- Seed Activities ----
const activityTypes = ['Walking', 'Yoga', 'Cycling', 'Swimming', 'Running', 'Stretching', 'Dancing'];
const activities = [];
for (let day = 0; day < 7; day++) {
  const d = new Date();
  d.setDate(d.getDate() - day);
  d.setHours(17, 0, 0, 0);
  activities.push({
    id: uuidv4(),
    userId: 'user-1',
    type: activityTypes[day % activityTypes.length],
    duration: Math.floor(Math.random() * 45) + 15,
    timestamp: d.toISOString(),
  });
}

// ---- Seed Doctor-Patient Requests ----
const doctorPatientRequests = [
  {
    id: uuidv4(),
    patientId: 'user-1',
    doctorId: 'user-2',
    status: 'approved',
    createdAt: daysAgo(10),
  },
];

// ---- Seed Appointments ----
const appointments = [
  {
    id: 'appt-1',
    patientId: 'user-1',
    doctorId: 'user-2',
    patientName: 'Arun Kumar',
    doctorName: 'Dr. Priya Sharma',
    date: new Date().toISOString().split('T')[0],
    time: '10:00',
    type: 'Follow-up',
    status: 'scheduled',
    notes: 'Discuss glucose trends from last week.',
    createdAt: daysAgo(3),
  },
  {
    id: 'appt-2',
    patientId: 'user-1',
    doctorId: 'user-2',
    patientName: 'Arun Kumar',
    doctorName: 'Dr. Priya Sharma',
    date: daysAgo(-2).split('T')[0],
    time: '14:30',
    type: 'Consultation',
    status: 'scheduled',
    notes: 'Review medication dosage.',
    createdAt: daysAgo(1),
  },
];

// ---- Seed Notifications ----
const notifications = [];

// ---- Seed Doctor Notes ----
const doctorNotes = [
  {
    id: uuidv4(),
    doctorId: 'user-2',
    patientId: 'user-1',
    doctorName: 'Dr. Priya Sharma',
    note: 'Patient showing good glucose control this week. Continue current medication. Recommend increasing evening walk to 30 minutes.',
    createdAt: daysAgo(2),
  },
];

// ---- Doctor Unique ID Counter ----
let doctorIdCounter = 10002;

// ---- Export DB ----
const db = {
  users,
  glucoseReadings,
  meals,
  medications,
  activities,
  doctorPatientRequests,
  appointments,
  notifications,
  doctorNotes,
  getNextDoctorId: () => `DOC-${doctorIdCounter++}`,
};

module.exports = db;
