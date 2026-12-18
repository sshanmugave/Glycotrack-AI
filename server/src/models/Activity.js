const mongoose = require('mongoose');
const { applyStandardTransform } = require('./schemaOptions');

const ACTIVITY_TYPES = [
  'Walking',
  'Running',
  'Cycling',
  'Swimming',
  'Yoga',
  'Stretching',
  'Dancing',
  'Gym Workout',
  'Aerobics',
  'Other',
];

const activitySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    type: {
      type: String,
      required: [true, 'Activity type is required.'],
      trim: true,
      minlength: [1, 'Activity type cannot be empty.'],
      maxlength: [80, 'Activity type cannot exceed 80 characters.'],
    },
    duration: {
      type: Number,
      required: [true, 'Duration is required.'],
      min: [1, 'Duration must be at least 1 minute.'],
      max: [600, 'Duration cannot exceed 600 minutes.'],
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [500, 'Notes cannot exceed 500 characters.'],
      default: '',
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

activitySchema.index({ userId: 1, timestamp: -1 });

applyStandardTransform(activitySchema);

module.exports = mongoose.model('Activity', activitySchema);
module.exports.ACTIVITY_TYPES = ACTIVITY_TYPES;
