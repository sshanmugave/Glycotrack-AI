// ============================================
// GlycoTrack AI - Utility Helpers
// ============================================

/**
 * Format a date string to a readable format.
 */
export function formatDate(dateStr, locale = 'en-US') {
  return new Date(dateStr).toLocaleDateString(locale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

/**
 * Format a date string to time only.
 */
export function formatTime(dateStr) {
  return new Date(dateStr).toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Format a date string to date + time.
 */
export function formatDateTime(dateStr) {
  return `${formatDate(dateStr)} ${formatTime(dateStr)}`;
}

/**
 * Get glucose status color based on value and target range.
 */
export function getGlucoseStatus(value, min = 70, max = 180) {
  if (value < min) return { label: 'Low', color: 'text-red-600', bg: 'bg-red-100', border: 'border-red-300' };
  if (value > max) return { label: 'High', color: 'text-red-600', bg: 'bg-red-100', border: 'border-red-300' };
  if (value <= min + 20 || value >= max - 20) return { label: 'Borderline', color: 'text-yellow-600', bg: 'bg-yellow-100', border: 'border-yellow-300' };
  return { label: 'Normal', color: 'text-green-600', bg: 'bg-green-100', border: 'border-green-300' };
}

/**
 * Get day name from date string.
 */
export function getDayName(dateStr) {
  return new Date(dateStr).toLocaleDateString('en-US', { weekday: 'short' });
}

/**
 * Get last N days as array of date strings.
 */
export function getLastNDays(n) {
  const days = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push(d.toISOString().split('T')[0]);
  }
  return days;
}

/**
 * Translations (English / Tamil).
 */
export const translations = {
  en: {
    dashboard: 'Dashboard',
    glucose: 'Glucose',
    meals: 'Meals',
    medications: 'Medications',
    activity: 'Activity',
    insights: 'AI Insights',
    reports: 'Reports',
    settings: 'Settings',
    logout: 'Logout',
    login: 'Login',
    register: 'Register',
    welcome: 'Welcome',
    todayGlucose: "Today's Glucose",
    timeInRange: 'Time in Range',
    hba1cEstimate: 'HbA1c Estimate',
    medAdherence: 'Med Adherence',
    activityMin: 'Activity Minutes',
    logGlucose: 'Log Glucose',
    logMeal: 'Log Meal',
    logMedication: 'Log Medication',
    logActivity: 'Log Activity',
    appointments: 'Appointments',
    notifications: 'Notifications',
    videoCall: 'Video Call',
    doctorDashboard: 'Doctor Panel',
    patients: 'Patients',
  },
  ta: {
    dashboard: 'டாஷ்போர்ட்',
    glucose: 'குளுக்கோஸ்',
    meals: 'உணவு',
    medications: 'மருந்துகள்',
    activity: 'செயல்பாடு',
    insights: 'AI நுண்ணறிவு',
    reports: 'அறிக்கைகள்',
    settings: 'அமைப்புகள்',
    logout: 'வெளியேறு',
    login: 'உள்நுழைய',
    register: 'பதிவு செய்ய',
    welcome: 'வரவேற்கிறோம்',
    todayGlucose: 'இன்றைய குளுக்கோஸ்',
    timeInRange: 'வரம்பில் நேரம்',
    hba1cEstimate: 'HbA1c மதிப்பீடு',
    medAdherence: 'மருந்து இணக்கம்',
    activityMin: 'செயல்பாடு நிமிடங்கள்',
    logGlucose: 'குளுக்கோஸ் பதிவு',
    logMeal: 'உணவு பதிவு',
    logMedication: 'மருந்து பதிவு',
    logActivity: 'செயல்பாடு பதிவு',
    appointments: 'சந்திப்புகள்',
    notifications: 'அறிவிப்புகள்',
    videoCall: 'காணொலி அழைப்பு',
    doctorDashboard: 'மருத்துவர் பேனல்',
    patients: 'நோயாளிகள்',
  },
};

export function t(key, lang = 'en') {
  return translations[lang]?.[key] || translations.en[key] || key;
}
