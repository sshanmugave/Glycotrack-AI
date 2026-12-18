// ============================================
// GlycoTrack AI - Utility Helpers
// ============================================

/**
 * Format a Date or date string to YYYY-MM-DD in local timezone.
 */
export function toLocalDateString(dateInput = new Date()) {
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '';
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getPresetRange(preset) {
  if (preset === 'all') return { startDate: '', endDate: '' };
  const days = preset === '7d' ? 7 : preset === '14d' ? 14 : 30;
  const end = new Date();
  const start = new Date();
  start.setDate(start.getDate() - (days - 1));
  return {
    startDate: toLocalDateString(start),
    endDate: toLocalDateString(end),
  };
}

/**
 * Format a Date or date string to HH:MM (24-hour) in local timezone.
 */
export function toLocalTimeString(dateInput = new Date()) {
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '12:00';
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

/**
 * Combine local YYYY-MM-DD and HH:MM strings into an ISO-8601 timestamp.
 */
export function combineLocalDateAndTime(dateStr, timeStr = '12:00') {
  if (!dateStr) return new Date().toISOString();
  const safeTime = timeStr || '12:00';
  const localDate = new Date(`${dateStr}T${safeTime}:00`);
  if (Number.isNaN(localDate.getTime())) return new Date().toISOString();
  return localDate.toISOString();
}

/**
 * Format a date string to a readable format.
 */
export function formatDate(dateStr, locale = 'en-US') {
  if (!dateStr) return '';
  const d = /^\d{4}-\d{2}-\d{2}$/.test(String(dateStr))
    ? new Date(`${dateStr}T12:00:00`)
    : new Date(dateStr);
  return d.toLocaleDateString(locale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

/**
 * Format a date string to time only.
 */
export function formatTime(dateStr) {
  if (!dateStr) return '';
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
 * Get glucose status color based on value and user's configured target range.
 */
export function getGlucoseStatus(value, min = 70, max = 180) {
  if (value < min) {
    return {
      label: 'Below Target',
      variant: 'danger',
      color: 'text-red-700',
      bg: 'bg-red-50',
      border: 'border-red-200',
    };
  }
  if (value > max) {
    return {
      label: 'Above Target',
      variant: 'danger',
      color: 'text-red-700',
      bg: 'bg-red-50',
      border: 'border-red-200',
    };
  }
  if (value <= min + 15 || value >= max - 15) {
    return {
      label: 'Near Boundary',
      variant: 'warning',
      color: 'text-amber-700',
      bg: 'bg-amber-50',
      border: 'border-amber-200',
    };
  }
  return {
    label: 'In Range',
    variant: 'success',
    color: 'text-emerald-700',
    bg: 'bg-emerald-50',
    border: 'border-emerald-200',
  };
}

/**
 * Get short weekday name from YYYY-MM-DD or ISO string.
 */
export function getDayName(dateStr) {
  const d = /^\d{4}-\d{2}-\d{2}$/.test(String(dateStr))
    ? new Date(`${dateStr}T12:00:00`)
    : new Date(dateStr);
  return d.toLocaleDateString('en-US', { weekday: 'short' });
}

/**
 * Get last N days as array of local YYYY-MM-DD strings.
 */
export function getLastNDays(n) {
  const days = [];
  for (let i = n - 1; i >= 0; i -= 1) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push(toLocalDateString(d));
  }
  return days;
}

/**
 * Extract readable message from an Axios error response.
 */
export function extractErrorMessage(err, fallback = 'Something went wrong. Please try again.') {
  return err?.response?.data?.error || err?.message || fallback;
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
    healthNotes: 'Health Notes',
    insights: 'Educational Insights',
    reports: 'Reports',
    settings: 'Profile & Settings',
    logout: 'Logout',
    login: 'Login',
    register: 'Register',
    welcome: 'Welcome',
    todayGlucose: 'Latest Glucose',
    totalReadings: 'Total Readings',
    timeInRange: 'In Target Range',
    hba1cEstimate: 'Avg Estimate',
    medAdherence: 'Med Adherence',
    activityMin: 'Activity Minutes',
    logGlucose: 'Log Glucose',
    logMeal: 'Log Meal',
    logMedication: 'Log Medication',
    logActivity: 'Log Activity',
    logHealthNote: 'Add Health Note',
    appointments: 'Appointments',
    notifications: 'Notifications',
    videoCall: 'Video Call',
    doctorDashboard: 'Doctor Panel',
    patients: 'Patients',
    userManagement: 'User Provisioning',
  },
  ta: {
    dashboard: 'டாஷ்போர்ட்',
    glucose: 'குளுக்கோஸ்',
    meals: 'உணவு',
    medications: 'மருந்துகள்',
    activity: 'செயல்பாடு',
    healthNotes: 'சுகாதார குறிப்புகள்',
    insights: 'கல்வி நுண்ணறிவு',
    reports: 'அறிக்கைகள்',
    settings: 'சுயவிவரம் & அமைப்புகள்',
    logout: 'வெளியேறு',
    login: 'உள்நுழைய',
    register: 'பதிவு செய்ய',
    welcome: 'வரவேற்கிறோம்',
    todayGlucose: 'சமீபத்திய குளுக்கோஸ்',
    totalReadings: 'மொத்த அளவுகள்',
    timeInRange: 'இலக்கு வரம்பு',
    hba1cEstimate: 'சராசரி மதிப்பீடு',
    medAdherence: 'மருந்து இணக்கம்',
    activityMin: 'செயல்பாடு நிமிடங்கள்',
    logGlucose: 'குளுக்கோஸ் பதிவு',
    logMeal: 'உணவு பதிவு',
    logMedication: 'மருந்து பதிவு',
    logActivity: 'செயல்பாடு பதிவு',
    logHealthNote: 'குறிப்பு சேர்',
    appointments: 'சந்திப்புகள்',
    notifications: 'அறிவிப்புகள்',
    videoCall: 'காணொலி அழைப்பு',
    doctorDashboard: 'மருத்துவர் பேனல்',
    patients: 'நோயாளிகள்',
    userManagement: 'பயனர் நிர்வாகம்',
  },
};

export function t(key, lang = 'en') {
  return translations[lang]?.[key] || translations.en[key] || key;
}
