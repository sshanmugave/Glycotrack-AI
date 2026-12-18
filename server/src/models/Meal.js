const mongoose = require('mongoose');
const { applyStandardTransform } = require('./schemaOptions');

const MEAL_TYPES = ['Breakfast', 'Lunch', 'Dinner', 'Snack'];

const mealSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    mealType: {
      type: String,
      enum: { values: MEAL_TYPES, message: 'Invalid meal type.' },
      default: 'Snack',
    },
    name: {
      type: String,
      required: [true, 'Food description / meal name is required.'],
      trim: true,
      minlength: [1, 'Food description cannot be empty.'],
      maxlength: [200, 'Food description cannot exceed 200 characters.'],
    },
    carbs: {
      type: Number,
      required: [true, 'Carbs amount is required.'],
      min: [0, 'Carbs cannot be negative.'],
      max: [500, 'Carbs cannot exceed 500g.'],
    },
    calories: {
      type: Number,
      min: [0, 'Calories cannot be negative.'],
      max: [5000, 'Calories cannot exceed 5000 kcal.'],
      default: null,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [500, 'Notes cannot exceed 500 characters.'],
      default: '',
    },
    image: {
      type: String,
      default: null,
    },
    timestamp: {
      type: Date,
      required: true,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

mealSchema.index({ userId: 1, timestamp: -1 });

applyStandardTransform(mealSchema);

module.exports = mongoose.model('Meal', mealSchema);
module.exports.MEAL_TYPES = MEAL_TYPES;
