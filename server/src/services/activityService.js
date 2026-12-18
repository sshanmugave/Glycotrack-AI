const Activity = require('../models/Activity');
const { AppError } = require('../utils/errors');
const { findOwnedRecord } = require('../utils/ownership');
const { buildDateRangeFilter, resolveTimestamp } = require('../utils/dateRange');

async function getAll(userId, { startDate, endDate } = {}) {
  const query = { userId };
  const dateFilter = buildDateRangeFilter(startDate, endDate);
  if (dateFilter) query.timestamp = dateFilter;

  return Activity.find(query).sort({ timestamp: -1 });
}

async function create(userId, payload) {
  const resolvedTimestamp = resolveTimestamp(payload);
  if (!resolvedTimestamp) {
    throw new AppError('Invalid timestamp or date/time provided.', 400);
  }

  return Activity.create({
    userId,
    type: payload.type,
    duration: Number(payload.duration),
    notes: payload.notes || '',
    timestamp: resolvedTimestamp,
  });
}

async function update(userId, id, payload) {
  const activity = await findOwnedRecord(Activity, id, userId, 'Activity');

  if (payload.type !== undefined) activity.type = payload.type;
  if (payload.duration !== undefined) activity.duration = Number(payload.duration);
  if (payload.notes !== undefined) activity.notes = payload.notes;

  if (payload.timestamp || payload.date) {
    const resolvedTimestamp = resolveTimestamp(payload);
    if (!resolvedTimestamp) {
      throw new AppError('Invalid timestamp or date/time provided.', 400);
    }
    activity.timestamp = resolvedTimestamp;
  }

  await activity.save();
  return activity;
}

async function remove(userId, id) {
  const activity = await findOwnedRecord(Activity, id, userId, 'Activity');
  await activity.deleteOne();
  return { message: 'Deleted successfully.' };
}

async function getWeeklyStats(userId, { startDate, endDate } = {}) {
  const now = new Date();
  const defaultStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const explicitFilter = buildDateRangeFilter(startDate, endDate);
  const dateFilter = explicitFilter || { $gte: defaultStart };

  const activities = await Activity.find({
    userId,
    timestamp: dateFilter,
  }).sort({ timestamp: -1 });

  let daySpan = 7;
  if (explicitFilter) {
    const startMs = explicitFilter.$gte ? explicitFilter.$gte.getTime() : null;
    const endMs = explicitFilter.$lte ? explicitFilter.$lte.getTime() : now.getTime();
    if (startMs && endMs >= startMs) {
      daySpan = Math.max(1, Math.round((endMs - startMs) / (24 * 60 * 60 * 1000)));
    }
  }

  const totalMinutes = activities.reduce((sum, a) => sum + a.duration, 0);
  const avgMinutesPerDay = activities.length > 0 ? Math.round(totalMinutes / daySpan) : 0;

  return {
    totalMinutes,
    avgMinutesPerDay,
    sessionsThisWeek: activities.length,
    activities,
  };
}

module.exports = {
  getAll,
  create,
  update,
  remove,
  getWeeklyStats,
};
