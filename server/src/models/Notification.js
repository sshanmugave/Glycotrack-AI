const mongoose = require('mongoose');
const { applyStandardTransform } = require('./schemaOptions');

const NOTIFICATION_TYPES = ['critical-high', 'critical-low'];

const notificationSchema = new mongoose.Schema(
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
    patientName: {
      type: String,
      required: true,
      trim: true,
    },
    type: {
      type: String,
      enum: { values: NOTIFICATION_TYPES, message: 'Invalid notification type.' },
      required: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    glucoseValue: {
      type: Number,
      required: true,
    },
    read: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

notificationSchema.index({ doctorId: 1, read: 1, createdAt: -1 });

applyStandardTransform(notificationSchema);

module.exports = mongoose.model('Notification', notificationSchema);
module.exports.NOTIFICATION_TYPES = NOTIFICATION_TYPES;
