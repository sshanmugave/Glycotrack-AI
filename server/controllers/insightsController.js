// ============================================
// GlycoTrack AI - Insights Controller
// Simulated AI-powered health insights
// ============================================

const db = require('../data/mockData');

exports.getInsights = (req, res) => {
  const userId = req.user.id;
  const user = db.users.find((u) => u.id === userId);
  const targetMin = user ? user.targetMin : 70;
  const targetMax = user ? user.targetMax : 180;

  const now = new Date();
  const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  // Get recent data
  const recentGlucose = db.glucoseReadings.filter(
    (g) => g.userId === userId && new Date(g.timestamp) >= weekAgo
  );
  const recentMeals = db.meals.filter(
    (m) => m.userId === userId && new Date(m.timestamp) >= weekAgo
  );
  const recentMeds = db.medications.filter(
    (m) => m.userId === userId && new Date(m.date) >= weekAgo
  );
  const recentActivities = db.activities.filter(
    (a) => a.userId === userId && new Date(a.timestamp) >= weekAgo
  );

  const insights = [];
  const weeklySummary = {};

  // --- Glucose Analysis ---
  const highReadings = recentGlucose.filter((g) => g.value > targetMax);
  const lowReadings = recentGlucose.filter((g) => g.value < targetMin);
  const avgGlucose = recentGlucose.length > 0
    ? Math.round(recentGlucose.reduce((s, g) => s + g.value, 0) / recentGlucose.length)
    : 0;

  weeklySummary.avgGlucose = avgGlucose;
  weeklySummary.highCount = highReadings.length;
  weeklySummary.lowCount = lowReadings.length;
  weeklySummary.totalReadings = recentGlucose.length;

  if (highReadings.length >= 3) {
    insights.push({
      id: 'insight-high-freq',
      type: 'warning',
      title: 'Frequent High Readings Detected',
      message: `You had ${highReadings.length} high glucose readings this week. Consider reviewing your carb intake at dinner.`,
      suggestion: 'Reduce carbs at dinner',
      icon: 'alert-triangle',
      priority: 'high',
    });
  }

  if (lowReadings.length >= 2) {
    insights.push({
      id: 'insight-low-risk',
      type: 'danger',
      title: 'Low Glucose Risk',
      message: `${lowReadings.length} readings below ${targetMin} mg/dL detected. Please ensure you eat regular meals and monitor closely.`,
      suggestion: 'Have a small snack before bedtime',
      icon: 'alert-circle',
      priority: 'high',
    });
  }

  // Post-meal spikes
  const postMealHigh = recentGlucose.filter(
    (g) => g.type === 'After Meal' && g.value > targetMax
  );
  if (postMealHigh.length >= 2) {
    insights.push({
      id: 'insight-postmeal',
      type: 'warning',
      title: 'Post-Meal Spikes',
      message: 'Your post-meal glucose tends to spike. Consider eating slower and choosing low-GI foods.',
      suggestion: 'Try adding more fiber to meals',
      icon: 'trending-up',
      priority: 'medium',
    });
  }

  // --- Carb Analysis ---
  const avgCarbs = recentMeals.length > 0
    ? Math.round(recentMeals.reduce((s, m) => s + m.carbs, 0) / recentMeals.length)
    : 0;
  weeklySummary.avgCarbsPerMeal = avgCarbs;

  if (avgCarbs > 50) {
    insights.push({
      id: 'insight-high-carbs',
      type: 'info',
      title: 'High Average Carb Intake',
      message: `Your average carb intake is ${avgCarbs}g per meal. Reducing this may help improve glucose control.`,
      suggestion: 'Reduce carbs at dinner',
      icon: 'utensils',
      priority: 'medium',
    });
  }

  // --- Medication Adherence ---
  const medTotal = recentMeds.length;
  const medTaken = recentMeds.filter((m) => m.taken).length;
  const adherence = medTotal > 0 ? Math.round((medTaken / medTotal) * 100) : 0;
  weeklySummary.medicationAdherence = adherence;

  if (adherence < 80) {
    insights.push({
      id: 'insight-med-adherence',
      type: 'warning',
      title: 'Medication Adherence Low',
      message: `Your medication adherence is ${adherence}% this week. Consistent medication is key to glucose management.`,
      suggestion: 'Set phone alarms for medication times',
      icon: 'clock',
      priority: 'high',
    });
  }

  // --- Activity Analysis ---
  const totalActivityMin = recentActivities.reduce((s, a) => s + a.duration, 0);
  weeklySummary.totalActivityMinutes = totalActivityMin;

  if (totalActivityMin < 150) {
    insights.push({
      id: 'insight-low-activity',
      type: 'info',
      title: 'Activity Below Recommended',
      message: `You logged ${totalActivityMin} minutes of activity this week. WHO recommends at least 150 minutes per week.`,
      suggestion: 'Increase evening walk',
      icon: 'activity',
      priority: 'medium',
    });
  }

  // --- General Positive Insight ---
  if (highReadings.length === 0 && lowReadings.length === 0 && adherence >= 90) {
    insights.push({
      id: 'insight-great-week',
      type: 'success',
      title: 'Great Week!',
      message: 'Your glucose readings are within range and medication adherence is excellent. Keep up the great work!',
      suggestion: 'Maintain your current routine',
      icon: 'check-circle',
      priority: 'low',
    });
  }

  // Doctor consultation suggestion
  if (highReadings.length >= 5 || lowReadings.length >= 3) {
    insights.push({
      id: 'insight-consult',
      type: 'danger',
      title: 'Consult Your Doctor',
      message: 'Based on your recent readings, we recommend consulting your doctor for a dosage review.',
      suggestion: 'Consult doctor for dosage adjustment',
      icon: 'stethoscope',
      priority: 'high',
    });
  }

  res.json({ insights, weeklySummary });
};
