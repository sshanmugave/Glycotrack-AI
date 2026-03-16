// ============================================
// GlycoTrack AI - Meal Controller
// CRUD operations for meal logging
// ============================================

const { v4: uuidv4 } = require('uuid');
const db = require('../data/mockData');

// Get all meals for current user
exports.getAll = (req, res) => {
  const meals = db.meals
    .filter((m) => m.userId === req.user.id)
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  res.json(meals);
};

// Add a new meal
exports.add = (req, res) => {
  const { name, carbs, image, timestamp } = req.body;

  if (carbs === undefined) {
    return res.status(400).json({ error: 'Carbs value is required.' });
  }

  const meal = {
    id: uuidv4(),
    userId: req.user.id,
    name: name || 'Unnamed Meal',
    carbs: Number(carbs),
    image: image || null,
    timestamp: timestamp || new Date().toISOString(),
  };

  db.meals.push(meal);
  res.status(201).json(meal);
};

// Delete a meal
exports.remove = (req, res) => {
  const index = db.meals.findIndex(
    (m) => m.id === req.params.id && m.userId === req.user.id
  );
  if (index === -1) {
    return res.status(404).json({ error: 'Meal not found.' });
  }
  db.meals.splice(index, 1);
  res.json({ message: 'Deleted successfully.' });
};

// Mock AI carb estimation
exports.estimateCarbs = (req, res) => {
  // Simulated AI analysis of a meal image/description
  const { description } = req.body;
  const estimates = {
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

  let estimatedCarbs = estimates.default;
  if (description) {
    const lower = description.toLowerCase();
    for (const [key, value] of Object.entries(estimates)) {
      if (lower.includes(key)) {
        estimatedCarbs = value;
        break;
      }
    }
  }

  // Add some randomness to simulate AI variance
  const variance = Math.floor(Math.random() * 10) - 5;
  estimatedCarbs = Math.max(5, estimatedCarbs + variance);

  res.json({
    estimatedCarbs,
    confidence: (Math.random() * 0.2 + 0.75).toFixed(2),
    message: `AI estimated ~${estimatedCarbs}g carbs for "${description || 'meal'}"`,
  });
};
