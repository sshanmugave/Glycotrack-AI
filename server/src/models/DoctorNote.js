const mongoose = require('mongoose');
const { applyStandardTransform } = require('./schemaOptions');

const doctorNoteSchema = new mongoose.Schema(
  {
    doctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    doctorName: {
      type: String,
      required: true,
      trim: true,
    },
    note: {
      type: String,
      required: [true, 'Note content is required.'],
      trim: true,
      minlength: [1, 'Note cannot be empty.'],
      maxlength: [2000, 'Note cannot exceed 2000 characters.'],
    },
  },
  {
    timestamps: true,
  }
);

doctorNoteSchema.index({ patientId: 1, createdAt: -1 });
doctorNoteSchema.index({ doctorId: 1, createdAt: -1 });

applyStandardTransform(doctorNoteSchema);

module.exports = mongoose.model('DoctorNote', doctorNoteSchema);
