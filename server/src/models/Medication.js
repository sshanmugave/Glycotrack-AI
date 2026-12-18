const mongoose = require('mongoose');
const { applyStandardTransform } = require('./schemaOptions');

const MEDICATION_FREQUENCIES = [
  'Once Daily',
  'Twice Daily',
  'Three Times Daily',
  'Weekly',
  'As Needed',
];

const medicationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Medication name is required.'],
      trim: true,
      minlength: [1, 'Medication name cannot be empty.'],
      maxlength: [120, 'Medication name cannot exceed 120 characters.'],
    },
    dosage: {
      type: String,
      required: [true, 'Dosage is required.'],
      trim: true,
      minlength: [1, 'Dosage cannot be empty.'],
      maxlength: [80, 'Dosage cannot exceed 80 characters.'],
    },
    frequency: {
      type: String,
      enum: { values: MEDICATION_FREQUENCIES, message: 'Invalid medication frequency.' },
      default: 'Once Daily',
    },
    scheduledTime: {
      type: String,
      required: [true, 'Scheduled time is required.'],
      match: [/^([01]\d|2[0-3]):[0-5]\d$/, 'Scheduled time must use HH:MM format.'],
    },
    date: {
      type: String,
      required: true,
      match: [/^\d{4}-\d{2}-\d{2}$/, 'Date must use YYYY-MM-DD format.'],
      default: () => new Date().toISOString().split('T')[0],
    },
    taken: {
      type: Boolean,
      default: false,
    },
    takenAt: {
      type: Date,
      default: null,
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

medicationSchema.virtual('dose').get(function () {
  return this.dosage;
});

medicationSchema.index({ userId: 1, date: -1, scheduledTime: 1 });

applyStandardTransform(medicationSchema);

module.exports = mongoose.model('Medication', medicationSchema);
module.exports.MEDICATION_FREQUENCIES = MEDICATION_FREQUENCIES;
