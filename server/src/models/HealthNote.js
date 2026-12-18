const mongoose = require('mongoose');
const { applyStandardTransform } = require('./schemaOptions');

const NOTE_CATEGORIES = [
  'General',
  'Symptoms',
  'Diet',
  'Activity',
  'Medication',
  'Doctor Questions',
];

const healthNoteSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Note title is required.'],
      trim: true,
      minlength: [1, 'Title cannot be empty.'],
      maxlength: [150, 'Title cannot exceed 150 characters.'],
    },
    content: {
      type: String,
      required: [true, 'Note content is required.'],
      trim: true,
      minlength: [1, 'Content cannot be empty.'],
      maxlength: [2000, 'Content cannot exceed 2000 characters.'],
    },
    category: {
      type: String,
      enum: { values: NOTE_CATEGORIES, message: 'Invalid note category.' },
      default: 'General',
    },
    noteDate: {
      type: String,
      match: [/^\d{4}-\d{2}-\d{2}$/, 'Note date must use YYYY-MM-DD format.'],
      default: () => new Date().toISOString().split('T')[0],
    },
  },
  {
    timestamps: true,
  }
);

healthNoteSchema.index({ userId: 1, createdAt: -1 });

applyStandardTransform(healthNoteSchema);

module.exports = mongoose.model('HealthNote', healthNoteSchema);
module.exports.NOTE_CATEGORIES = NOTE_CATEGORIES;
