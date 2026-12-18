const User = require('../models/User');
const GlucoseReading = require('../models/GlucoseReading');
const Meal = require('../models/Meal');
const Medication = require('../models/Medication');
const Activity = require('../models/Activity');
const HealthNote = require('../models/HealthNote');

const EDUCATIONAL_DISCLAIMER =
  'Educational and self-tracking summary only. GlycoTrack-AI does not provide medical diagnoses, clinical risk thresholds, or treatment/dosage advice. Always consult a qualified healthcare professional for medical guidance.';

function averageOf(items, getter) {
  if (items.length === 0) return 0;
  return Math.round(items.reduce((sum, item) => sum + getter(item), 0) / items.length);
}

/**
 * Generates transparent, explainable educational insights strictly from recorded user logs.
 */
async function getInsights(userId) {
  const now = new Date();
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const fourteenDaysAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);
  const sevenDaysAgoStr = sevenDaysAgo.toISOString().split('T')[0];

  const [user, glucose14d, meals7d, meds7d, activities7d, notes7d] = await Promise.all([
    User.findById(userId).select('targetMin targetMax'),
    GlucoseReading.find({ userId, timestamp: { $gte: fourteenDaysAgo } }).sort({ timestamp: -1 }),
    Meal.find({ userId, timestamp: { $gte: sevenDaysAgo } }),
    Medication.find({ userId, date: { $gte: sevenDaysAgoStr } }),
    Activity.find({ userId, timestamp: { $gte: sevenDaysAgo } }),
    HealthNote.countDocuments({ userId, createdAt: { $gte: sevenDaysAgo } }),
  ]);

  const targetMin = user ? user.targetMin : 70;
  const targetMax = user ? user.targetMax : 180;

  const recentGlucose = glucose14d.filter((g) => new Date(g.timestamp) >= sevenDaysAgo);
  const previousGlucose = glucose14d.filter((g) => new Date(g.timestamp) < sevenDaysAgo);

  const avgGlucose = averageOf(recentGlucose, (g) => g.value);
  const previousAvgGlucose = averageOf(previousGlucose, (g) => g.value);
  const glucoseChange =
    recentGlucose.length > 0 && previousGlucose.length > 0
      ? avgGlucose - previousAvgGlucose
      : null;

  const aboveTargetCount = recentGlucose.filter((g) => g.value > targetMax).length;
  const belowTargetCount = recentGlucose.filter((g) => g.value < targetMin).length;
  const inTargetCount = recentGlucose.length - aboveTargetCount - belowTargetCount;

  const avgCarbsPerMeal = averageOf(meals7d, (m) => m.carbs);
  const medTotal = meds7d.length;
  const medTaken = meds7d.filter((m) => m.taken).length;
  const medicationAdherence = medTotal > 0 ? Math.round((medTaken / medTotal) * 100) : 0;
  const totalActivityMinutes = activities7d.reduce((sum, a) => sum + a.duration, 0);

  const insights = [];

  // 1. Changes in recorded glucose readings (7d vs prior 7d)
  if (glucoseChange !== null) {
    const direction =
      glucoseChange > 0
        ? `increased by ${glucoseChange} mg/dL`
        : glucoseChange < 0
        ? `decreased by ${Math.abs(glucoseChange)} mg/dL`
        : 'remained unchanged';
    insights.push({
      id: 'insight-glucose-change',
      type: Math.abs(glucoseChange) >= 15 ? 'warning' : 'info',
      title: 'Recorded Glucose Trend Change',
      message: `Your 7-day average recorded glucose (${avgGlucose} mg/dL across ${recentGlucose.length} entries) ${direction} compared to the previous 7 days (${previousAvgGlucose} mg/dL across ${previousGlucose.length} entries).`,
      suggestion: 'Review your recent meal, medication, and activity logs side by side to observe personal patterns.',
      icon: 'trending-up',
      priority: Math.abs(glucoseChange) >= 15 ? 'medium' : 'low',
    });
  } else if (recentGlucose.length > 0) {
    insights.push({
      id: 'insight-glucose-summary',
      type: 'info',
      title: '7-Day Recorded Glucose Summary',
      message: `You logged ${recentGlucose.length} glucose reading(s) this week with an average of ${avgGlucose} mg/dL. ${inTargetCount} entry/entries were within your configured target range (${targetMin}–${targetMax} mg/dL).`,
      suggestion: 'Continue logging readings consistently to enable week-over-week comparisons.',
      icon: 'trending-up',
      priority: 'low',
    });
  }

  // 2. Entries outside user-configured target range (informational only)
  if (aboveTargetCount > 0 || belowTargetCount > 0) {
    insights.push({
      id: 'insight-target-range-summary',
      type: 'warning',
      title: 'Readings Outside Your Configured Target Range',
      message: `Over the past 7 days, ${aboveTargetCount} reading(s) were above ${targetMax} mg/dL and ${belowTargetCount} reading(s) were below ${targetMin} mg/dL based on your saved profile target range.`,
      suggestion: 'You can share this tracking history with your healthcare provider during your next visit.',
      icon: 'alert-triangle',
      priority: 'medium',
    });
  }

  // 3. Activity tracking summary
  if (activities7d.length > 0) {
    insights.push({
      id: 'insight-activity-summary',
      type: totalActivityMinutes >= 150 ? 'success' : 'info',
      title: 'Weekly Physical Activity Summary',
      message: `You logged ${totalActivityMinutes} minutes across ${activities7d.length} activity session(s) in the last 7 days (average ${Math.round(totalActivityMinutes / activities7d.length)} minutes per session).`,
      suggestion:
        totalActivityMinutes >= 150
          ? 'Consistent activity tracking helps you observe how movement aligns with your glucose logs.'
          : 'Try logging short daily sessions like walking or stretching to track consistency over time.',
      icon: 'activity',
      priority: 'low',
    });
  }

  // 4. Medication check-off summary (when entries exist)
  if (medTotal > 0) {
    insights.push({
      id: 'insight-medication-summary',
      type: medicationAdherence >= 80 ? 'success' : 'warning',
      title: 'Medication Schedule Log Summary',
      message: `${medTaken} of ${medTotal} scheduled medication entries (${medicationAdherence}%) were marked as taken in the past 7 days.`,
      suggestion:
        medicationAdherence >= 80
          ? 'Your medication log is up to date.'
          : 'Check your medication schedule page to update any doses you already took or review missed entries.',
      icon: 'clock',
      priority: medicationAdherence < 80 ? 'medium' : 'low',
    });
  }

  // 5. Missing or incomplete tracking records
  const missingModules = [];
  if (recentGlucose.length === 0) missingModules.push('glucose readings');
  if (meals7d.length === 0) missingModules.push('meals');
  if (activities7d.length === 0) missingModules.push('physical activities');

  if (missingModules.length > 0) {
    insights.push({
      id: 'insight-missing-records',
      type: 'info',
      title: 'Incomplete Weekly Tracking Records',
      message: `No ${missingModules.join(', ')} were recorded during the past 7 days.`,
      suggestion: 'Logging entries across glucose, meals, and activity gives you a more complete self-management overview.',
      icon: 'alert-circle',
      priority: 'medium',
    });
  }

  const readingsWithoutNotes = recentGlucose.filter((g) => !g.notes || !g.notes.trim()).length;
  if (recentGlucose.length >= 3 && readingsWithoutNotes === recentGlucose.length) {
    insights.push({
      id: 'insight-missing-context-notes',
      type: 'info',
      title: 'Add Context Notes to Glucose Entries',
      message: `All ${recentGlucose.length} glucose readings recorded this week have empty notes.`,
      suggestion: 'Adding brief notes (for example, meal timing, stress, or exercise) makes historical trends easier to interpret.',
      icon: 'check-circle',
      priority: 'low',
    });
  }

  return {
    isEducational: true,
    disclaimer: EDUCATIONAL_DISCLAIMER,
    insights,
    weeklySummary: {
      avgGlucose,
      previousAvgGlucose,
      glucoseChange,
      totalReadings: recentGlucose.length,
      inTargetCount,
      highCount: aboveTargetCount,
      lowCount: belowTargetCount,
      avgCarbsPerMeal,
      mealCount: meals7d.length,
      medicationAdherence,
      medTakenCount: medTaken,
      medTotalCount: medTotal,
      totalActivityMinutes,
      activitySessions: activities7d.length,
      healthNotesCount: notes7d,
    },
  };
}

module.exports = {
  getInsights,
  EDUCATIONAL_DISCLAIMER,
};
