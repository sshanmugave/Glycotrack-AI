// ============================================
// GlycoTrack AI - Activity Controller
// CRUD operations for activity tracking
// ============================================

const { v4: uuidv4 } = require('uuid');
const db = require('../data/mockData');

// Get all activities for current user
exports.getAll = (req, res) => {
  const activities = db.activities
    .filter((a) => a.userId === req.user.id)
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  res.json(activities);
};

// Add a new activity
exports.add = (req, res) => {
  const { type, duration, timestamp } = req.body;

  if (!type || !duration) {
    return res.status(400).json({ error: 'Activity type and duration are required.' });
  }

  const activity = {
    id: uuidv4(),
    userId: req.user.id,
    type,
    duration: Number(duration),
    timestamp: timestamp || new Date().toISOString(),
  };

  db.activities.push(activity);
  res.status(201).json(activity);
};

// Delete an activity
exports.remove = (req, res) => {
  const index = db.activities.findIndex(
    (a) => a.id === req.params.id && a.userId === req.user.id
  );
  if (index === -1) {
    return res.status(404).json({ error: 'Activity not found.' });
  }
  db.activities.splice(index, 1);
  res.json({ message: 'Deleted successfully.' });
};

// Get weekly stats
exports.getWeeklyStats = (req, res) => {
  const now = new Date();
  const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  const weekActivities = db.activities.filter(
    (a) => a.userId === req.user.id && new Date(a.timestamp) >= weekAgo
  );

  const totalMinutes = weekActivities.reduce((sum, a) => sum + a.duration, 0);
  const avgMinutes = weekActivities.length > 0 ? Math.round(totalMinutes / 7) : 0;

  res.json({
    totalMinutes,
    avgMinutesPerDay: avgMinutes,
    sessionsThisWeek: weekActivities.length,
    activities: weekActivities,
  });
};
