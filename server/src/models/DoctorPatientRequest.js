const mongoose = require('mongoose');
const { applyStandardTransform } = require('./schemaOptions');

const REQUEST_STATUSES = ['pending', 'approved', 'rejected'];

const doctorPatientRequestSchema = new mongoose.Schema(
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
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: { values: REQUEST_STATUSES, message: 'Invalid request status.' },
      default: 'pending',
    },
  },
  {
    timestamps: true,
  }
);

doctorPatientRequestSchema.index({ patientId: 1, doctorId: 1 });
doctorPatientRequestSchema.index({ doctorId: 1, status: 1 });

applyStandardTransform(doctorPatientRequestSchema);

module.exports = mongoose.model('DoctorPatientRequest', doctorPatientRequestSchema);
module.exports.REQUEST_STATUSES = REQUEST_STATUSES;
