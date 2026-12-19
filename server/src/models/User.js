const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { applyStandardTransform } = require('./schemaOptions');

const DIABETES_TYPES = ['Type 1', 'Type 2', 'Gestational', 'Pre-diabetes', 'Other'];
const LANGUAGES = ['en', 'ta'];
const ROLES = ['patient', 'doctor', 'admin'];
const GENDERS = ['', 'Male', 'Female', 'Other', 'Prefer not to say'];

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required.'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters.'],
      maxlength: [100, 'Name cannot exceed 100 characters.'],
    },
    email: {
      type: String,
      required: [true, 'Email is required.'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please provide a valid email address.'],
    },
    password: {
      type: String,
      required: [true, 'Password is required.'],
      minlength: [6, 'Password must be at least 6 characters.'],
      select: false,
    },
    role: {
      type: String,
      enum: { values: ROLES, message: 'Role must be patient, doctor, or admin.' },
      default: 'patient',
    },
    diabetesType: {
      type: String,
      enum: { values: [...DIABETES_TYPES, null], message: 'Invalid diabetes type.' },
      default: function () {
        return this.role === 'patient' ? 'Type 2' : null;
      },
    },
    targetMin: {
      type: Number,
      default: 70,
      min: [40, 'Target minimum must be at least 40 mg/dL.'],
      max: [200, 'Target minimum cannot exceed 200 mg/dL.'],
    },
    targetMax: {
      type: Number,
      default: 180,
      min: [100, 'Target maximum must be at least 100 mg/dL.'],
      max: [400, 'Target maximum cannot exceed 400 mg/dL.'],
      validate: {
        validator: function (val) {
          return this.targetMin === undefined || val > this.targetMin;
        },
        message: 'Target maximum must be greater than target minimum.',
      },
    },
    phone: {
      type: String,
      trim: true,
      maxlength: [30, 'Phone number cannot exceed 30 characters.'],
      default: '',
    },
    dateOfBirth: {
      type: String,
      trim: true,
      default: '',
    },
    gender: {
      type: String,
      enum: { values: GENDERS, message: 'Invalid gender selection.' },
      default: '',
    },
    language: {
      type: String,
      enum: { values: LANGUAGES, message: 'Language must be en or ta.' },
      default: 'en',
    },
    notificationsEnabled: {
      type: Boolean,
      default: true,
    },
    specialization: {
      type: String,
      trim: true,
      maxlength: [120, 'Specialization cannot exceed 120 characters.'],
      default: '',
    },
    hospitalName: {
      type: String,
      trim: true,
      maxlength: [150, 'Hospital name cannot exceed 150 characters.'],
      default: '',
    },
    doctorUniqueId: {
      type: String,
      sparse: true,
      unique: true,
    },
    isDemo: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

userSchema.index({ role: 1 });

userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 10);
});

userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

applyStandardTransform(userSchema, { stripFields: ['password'] });

module.exports = mongoose.model('User', userSchema);
module.exports.DIABETES_TYPES = DIABETES_TYPES;
module.exports.LANGUAGES = LANGUAGES;
module.exports.ROLES = ROLES;
module.exports.GENDERS = GENDERS;
