/**
 * Builds a MongoDB date-range filter object for Date-typed fields.
 * End date is normalized to end-of-day (23:59:59.999 UTC) when passed as YYYY-MM-DD.
 */
function buildDateRangeFilter(startDate, endDate) {
  if (!startDate && !endDate) return null;

  const range = {};
  if (startDate) {
    const start = new Date(startDate);
    if (!Number.isNaN(start.getTime())) {
      range.$gte = start;
    }
  }
  if (endDate) {
    const isDateOnly = /^\d{4}-\d{2}-\d{2}$/.test(String(endDate));
    const end = isDateOnly
      ? new Date(`${endDate}T23:59:59.999Z`)
      : new Date(endDate);
    if (!Number.isNaN(end.getTime())) {
      range.$lte = end;
    }
  }

  return Object.keys(range).length > 0 ? range : null;
}

/**
 * Builds a string date-range filter for YYYY-MM-DD string fields.
 */
function buildStringDateRangeFilter(startDate, endDate) {
  if (!startDate && !endDate) return null;

  const range = {};
  if (startDate) range.$gte = String(startDate).slice(0, 10);
  if (endDate) range.$lte = String(endDate).slice(0, 10);
  return Object.keys(range).length > 0 ? range : null;
}

/**
 * Resolves a Date from either an explicit `timestamp` or separate `date` + `time` fields.
 */
function resolveTimestamp({ timestamp, date, time }) {
  if (timestamp) {
    const parsed = new Date(timestamp);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  if (date) {
    const timePart = time && /^([01]\d|2[0-3]):[0-5]\d$/.test(time) ? time : '12:00';
    const parsed = new Date(`${date}T${timePart}:00.000Z`);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  return new Date();
}

module.exports = {
  buildDateRangeFilter,
  buildStringDateRangeFilter,
  resolveTimestamp,
};
