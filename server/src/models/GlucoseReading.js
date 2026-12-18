const mongoose = require('mongoose');
const { applyStandardTransform } = require('./schemaOptions');

const GLUCOSE_TYPES = ['Fasting', 'Before Meal', 'After Meal', 'Bedtime', 'Random'];

const glucoseReadingSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    value: {
      type: Number,
      required: [true, 'Glucose value is required.'],
      min: [20, 'Glucose value must be at least 20 mg/dL.'],
      max: [600, 'Glucose value cannot exceed 600 mg/dL.'],
    },
    type: {
      type: String,
      required: [true, 'Reading type is required.'],
      enum: { values: GLUCOSE_TYPES, message: 'Invalid glucose reading type.' },
    },
    timestamp: {
      type: Date,
      required: true,
      default: Date.now,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [500, 'Notes cannot exceed 500 characters.'],
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

glucoseReadingSchema.index({ userId: 1, timestamp: -1 });

applyStandardTransform(glucoseReadingSchema);

module.exports = mongoose.model('GlucoseReading', glucoseReadingSchema);
module.exports.GLUCOSE_TYPES = GLUCOSE_TYPES;
