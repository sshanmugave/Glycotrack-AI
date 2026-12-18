const {
  User,
  GlucoseReading,
  Meal,
  Medication,
  Activity,
  Appointment,
  HealthNote,
  DoctorPatientRequest,
  DoctorNote,
  Notification,
} = require('../models');
const authService = require('./authService');
const { AppError } = require('../utils/errors');

async function listUsers({ role, search } = {}) {
  const allUsers = await User.find({}).sort({ createdAt: -1 });

  const stats = {
    total: allUsers.length,
    patients: allUsers.filter((u) => u.role === 'patient').length,
    doctors: allUsers.filter((u) => u.role === 'doctor').length,
    admins: allUsers.filter((u) => u.role === 'admin').length,
  };

  let filtered = allUsers;
  if (role && role !== 'all') {
    filtered = filtered.filter((u) => u.role === role);
  }
  if (search && String(search).trim()) {
    const q = String(search).trim().toLowerCase();
    filtered = filtered.filter((u) =>
      [u.name, u.email, u.doctorUniqueId, u.specialization, u.hospitalName, u.diabetesType]
        .filter(Boolean)
        .some((val) => String(val).toLowerCase().includes(q))
    );
  }

  return {
    users: filtered.map((u) => u.toJSON()),
    stats,
  };
}

async function createUser(payload) {
  const { user } = await authService.createAccount(payload);
  return user;
}

async function updateUser(userId, updates) {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError('User not found.', 404);
  }

  const nextTargetMin =
    updates.targetMin !== undefined ? Number(updates.targetMin) : user.targetMin;
  const nextTargetMax =
    updates.targetMax !== undefined ? Number(updates.targetMax) : user.targetMax;

  if (nextTargetMin >= nextTargetMax) {
    throw new AppError('Target minimum must be less than target maximum.', 400);
  }

  const editableCommon = ['name', 'phone', 'dateOfBirth', 'gender'];
  for (const field of editableCommon) {
    if (updates[field] !== undefined) {
      user[field] = updates[field];
    }
  }

  if (updates.password && String(updates.password).trim()) {
    user.password = String(updates.password);
  }

  user.targetMin = nextTargetMin;
  user.targetMax = nextTargetMax;

  if (user.role === 'patient' && updates.diabetesType !== undefined) {
    user.diabetesType = updates.diabetesType || 'Type 2';
  }

  if (user.role === 'doctor') {
    if (updates.specialization !== undefined) user.specialization = updates.specialization;
    if (updates.hospitalName !== undefined) user.hospitalName = updates.hospitalName;
  }

  await user.save();
  return user.toJSON();
}

async function deleteUser(adminId, userId) {
  if (String(adminId) === String(userId)) {
    throw new AppError('You cannot delete your own administrator account.', 400);
  }

  const user = await User.findById(userId);
  if (!user) {
    throw new AppError('User not found.', 404);
  }

  await Promise.all([
    GlucoseReading.deleteMany({ userId: user._id }),
    Meal.deleteMany({ userId: user._id }),
    Medication.deleteMany({ userId: user._id }),
    Activity.deleteMany({ userId: user._id }),
    HealthNote.deleteMany({ userId: user._id }),
    Appointment.deleteMany({ $or: [{ patientId: user._id }, { doctorId: user._id }] }),
    DoctorPatientRequest.deleteMany({ $or: [{ patientId: user._id }, { doctorId: user._id }] }),
    DoctorNote.deleteMany({ $or: [{ patientId: user._id }, { doctorId: user._id }] }),
    Notification.deleteMany({ $or: [{ patientId: user._id }, { doctorId: user._id }] }),
    user.deleteOne(),
  ]);

  return { message: 'User account removed successfully.' };
}

module.exports = {
  listUsers,
  createUser,
  updateUser,
  deleteUser,
};
