const Meal = require('../models/Meal');
const { AppError } = require('../utils/errors');
const { findOwnedRecord } = require('../utils/ownership');
const { buildDateRangeFilter, resolveTimestamp } = require('../utils/dateRange');

const REFERENCE_CARB_ESTIMATES = {
  rice: 45,
  chapati: 30,
  dosa: 35,
  idli: 20,
  biryani: 55,
  salad: 10,
  fruit: 15,
  bread: 25,
  pasta: 50,
  oats: 27,
  default: 35,
};

async function getAll(userId, { startDate, endDate, mealType } = {}) {
  const query = { userId };
  const dateFilter = buildDateRangeFilter(startDate, endDate);
  if (dateFilter) query.timestamp = dateFilter;
  if (mealType) query.mealType = mealType;

  return Meal.find(query).sort({ timestamp: -1 });
}

async function create(userId, payload) {
  const resolvedTimestamp = resolveTimestamp(payload);
  if (!resolvedTimestamp) {
    throw new AppError('Invalid timestamp or date/time provided.', 400);
  }

  return Meal.create({
    userId,
    mealType: payload.mealType || 'Snack',
    name: (payload.name || payload.description).trim(),
    carbs: Number(payload.carbs),
    calories: payload.calories !== undefined && payload.calories !== null ? Number(payload.calories) : null,
    notes: payload.notes || '',
    image: payload.image || null,
    timestamp: resolvedTimestamp,
  });
}

async function update(userId, id, payload) {
  const meal = await findOwnedRecord(Meal, id, userId, 'Meal');

  if (payload.mealType !== undefined) meal.mealType = payload.mealType;
  if (payload.name !== undefined) meal.name = payload.name;
  if (payload.carbs !== undefined) meal.carbs = Number(payload.carbs);
  if (payload.calories !== undefined) {
    meal.calories = payload.calories === null ? null : Number(payload.calories);
  }
  if (payload.notes !== undefined) meal.notes = payload.notes;
  if (payload.image !== undefined) meal.image = payload.image;

  if (payload.timestamp || payload.date) {
    const resolvedTimestamp = resolveTimestamp(payload);
    if (!resolvedTimestamp) {
      throw new AppError('Invalid timestamp or date/time provided.', 400);
    }
    meal.timestamp = resolvedTimestamp;
  }

  await meal.save();
  return meal;
}

async function remove(userId, id) {
  const meal = await findOwnedRecord(Meal, id, userId, 'Meal');
  await meal.deleteOne();
  return { message: 'Deleted successfully.' };
}

/**
 * Deterministic reference lookup for typical carbohydrate ranges per food keyword.
 */
function estimateCarbs(description) {
  const lower = String(description || '').toLowerCase();
  let estimatedCarbs = REFERENCE_CARB_ESTIMATES.default;
  let matchedKeyword = null;

  for (const [key, value] of Object.entries(REFERENCE_CARB_ESTIMATES)) {
    if (key !== 'default' && lower.includes(key)) {
      estimatedCarbs = value;
      matchedKeyword = key;
      break;
    }
  }

  return {
    estimatedCarbs,
    matchedKeyword,
    isReferenceEstimate: true,
    message: `Reference estimate: ~${estimatedCarbs}g carbs for "${description}". Adjust based on actual portion size and nutrition labels.`,
  };
}

module.exports = {
  getAll,
  create,
  update,
  remove,
  estimateCarbs,
};
