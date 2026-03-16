// ============================================
// GlycoTrack AI - Express Server Entry Point
// ============================================

const express = require('express');
const cors = require('cors');

const authRoutes = require('./routes/auth');
const glucoseRoutes = require('./routes/glucose');
const mealRoutes = require('./routes/meals');
const medicationRoutes = require('./routes/medications');
const activityRoutes = require('./routes/activities');
const insightRoutes = require('./routes/insights');
const requestRoutes = require('./routes/requests');
const appointmentRoutes = require('./routes/appointments');
const notificationRoutes = require('./routes/notifications');
const notesRoutes = require('./routes/notes');

const app = express();
const PORT = process.env.PORT || 5000;

// ---- Middleware ----
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// ---- API Routes ----
app.use('/api/auth', authRoutes);
app.use('/api/glucose', glucoseRoutes);
app.use('/api/meals', mealRoutes);
app.use('/api/medications', medicationRoutes);
app.use('/api/activities', activityRoutes);
app.use('/api/insights', insightRoutes);
app.use('/api/requests', requestRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/notes', notesRoutes);

// ---- Health Check ----
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', name: 'GlycoTrack AI API', version: '1.0.0' });
});

// ---- Error Handler ----
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal server error.' });
});

// ---- Start Server ----
app.listen(PORT, () => {
  console.log(`\n🩺 GlycoTrack AI Server running on http://localhost:${PORT}`);
  console.log(`   Health check: http://localhost:${PORT}/api/health\n`);
});
