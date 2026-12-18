const mongoose = require('mongoose');
const { applyStandardTransform } = require('./schemaOptions');

const APPOINTMENT_TYPES = [
  'Consultation',
  'Follow-up',
  'Check-up',
  'Lab Review',
  'Emergency',
  'Report Review',
  'Other',
];
const APPOINTMENT_STATUSES = ['scheduled', 'in-progress', 'completed', 'cancelled'];

const appointmentSchema = new mongoose.Schema(
  {
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    doctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    patientName: {
      type: String,
      required: true,
      trim: true,
    },
    doctorName: {
      type: String,
      required: [true, 'Doctor name is required.'],
      trim: true,
      minlength: [2, 'Doctor name must be at least 2 characters.'],
      maxlength: [120, 'Doctor name cannot exceed 120 characters.'],
    },
    date: {
      type: String,
      required: [true, 'Appointment date is required.'],
      match: [/^\d{4}-\d{2}-\d{2}$/, 'Date must use YYYY-MM-DD format.'],
    },
    time: {
      type: String,
      required: [true, 'Appointment time is required.'],
      match: [/^([01]\d|2[0-3]):[0-5]\d$/, 'Time must use HH:MM format.'],
    },
    type: {
      type: String,
      enum: { values: APPOINTMENT_TYPES, message: 'Invalid appointment type.' },
      default: 'Consultation',
    },
    status: {
      type: String,
      enum: { values: APPOINTMENT_STATUSES, message: 'Invalid appointment status.' },
      default: 'scheduled',
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [1000, 'Notes cannot exceed 1000 characters.'],
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

appointmentSchema.index({ patientId: 1, date: 1, time: 1 });
appointmentSchema.index({ doctorId: 1, date: 1, time: 1 });

applyStandardTransform(appointmentSchema);

module.exports = mongoose.model('Appointment', appointmentSchema);
module.exports.APPOINTMENT_TYPES = APPOINTMENT_TYPES;
module.exports.APPOINTMENT_STATUSES = APPOINTMENT_STATUSES;
