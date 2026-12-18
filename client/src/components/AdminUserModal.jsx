import React, { useState, useEffect } from 'react';
import { User, Stethoscope, Eye, EyeOff } from 'lucide-react';
import ErrorBanner from './ErrorBanner';
import { Button, Input, DateInput, Select, Modal } from './ui';
import { adminService } from '../services/adminService';
import { extractErrorMessage } from '../utils/helpers';
import toast from 'react-hot-toast';

const DIABETES_TYPES = ['Type 1', 'Type 2', 'Gestational', 'Pre-diabetes', 'Other'];
const GENDERS = ['', 'Male', 'Female', 'Other', 'Prefer not to say'];

function createDefaultForm(role = 'patient') {
  return {
    role,
    name: '',
    email: '',
    password: '',
    phone: '',
    dateOfBirth: '',
    gender: '',
    diabetesType: 'Type 2',
    targetMin: 70,
    targetMax: 180,
    specialization: '',
    hospitalName: '',
  };
}

export default function AdminUserModal({
  open,
  editingUser,
  initialRole = 'patient',
  onClose,
  onSaved,
}) {
  const [form, setForm] = useState(() => createDefaultForm(initialRole));
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editingUser) {
      setForm({
        role: editingUser.role,
        name: editingUser.name || '',
        email: editingUser.email || '',
        password: '',
        phone: editingUser.phone || '',
        dateOfBirth: editingUser.dateOfBirth || '',
        gender: editingUser.gender || '',
        diabetesType: editingUser.diabetesType || 'Type 2',
        targetMin: editingUser.targetMin ?? 70,
        targetMax: editingUser.targetMax ?? 180,
        specialization: editingUser.specialization || '',
        hospitalName: editingUser.hospitalName || '',
      });
    } else {
      setForm(createDefaultForm(initialRole));
    }
    setShowPassword(false);
    setFormError('');
  }, [open, editingUser, initialRole]);

  const handleClose = () => {
    if (submitting) return;
    setFormError('');
    onClose();
  };

  const validateForm = () => {
    if (!form.name.trim() || form.name.trim().length < 2) {
      return 'Full name must be at least 2 characters.';
    }
    if (!editingUser) {
      if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
        return 'Please enter a valid email address.';
      }
      if (!form.password || !form.password.trim() || form.password.length < 6) {
        return 'Initial password must be at least 6 non-whitespace characters.';
      }
    } else if (form.password) {
      if (!form.password.trim() || form.password.length < 6) {
        return 'New password must be at least 6 non-whitespace characters.';
      }
    }

    if (form.role === 'patient') {
      const min = Number(form.targetMin);
      const max = Number(form.targetMax);
      if (Number.isNaN(min) || min < 40 || min > 200) {
        return 'Target minimum must be between 40 and 200 mg/dL.';
      }
      if (Number.isNaN(max) || max < 100 || max > 400) {
        return 'Target maximum must be between 100 and 400 mg/dL.';
      }
      if (min >= max) {
        return 'Target maximum must be greater than target minimum.';
      }
    }
    return '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    const validationErr = validateForm();
    if (validationErr) {
      setFormError(validationErr);
      return;
    }

    setSubmitting(true);
    try {
      if (editingUser) {
        const updatePayload = {
          name: form.name.trim(),
          phone: form.phone.trim(),
          dateOfBirth: form.dateOfBirth,
          gender: form.gender,
        };
        if (form.password) {
          updatePayload.password = form.password;
        }
        if (editingUser.role === 'patient') {
          updatePayload.diabetesType = form.diabetesType;
          updatePayload.targetMin = Number(form.targetMin);
          updatePayload.targetMax = Number(form.targetMax);
        } else if (editingUser.role === 'doctor') {
          updatePayload.specialization = form.specialization.trim();
          updatePayload.hospitalName = form.hospitalName.trim();
        }
        await adminService.updateUser(editingUser.id, updatePayload);
        toast.success('Account updated.');
      } else {
        const createPayload = {
          role: form.role,
          name: form.name.trim(),
          email: form.email.trim(),
          password: form.password,
          phone: form.phone.trim(),
          dateOfBirth: form.dateOfBirth,
          gender: form.gender,
        };
        if (form.role === 'patient') {
          createPayload.diabetesType = form.diabetesType;
          createPayload.targetMin = Number(form.targetMin);
          createPayload.targetMax = Number(form.targetMax);
        } else if (form.role === 'doctor') {
          createPayload.specialization = form.specialization.trim() || 'General Medicine';
          createPayload.hospitalName = form.hospitalName.trim();
        }
        await adminService.createUser(createPayload);
        toast.success(
          `${form.role === 'doctor' ? 'Doctor' : 'Patient'} account created successfully.`
        );
      }

      onSaved();
    } catch (err) {
      const msg = extractErrorMessage(err, 'Failed to save user account.');
      setFormError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={
        editingUser
          ? `Edit ${editingUser.role.charAt(0).toUpperCase() + editingUser.role.slice(1)} Account`
          : `Create ${form.role === 'doctor' ? 'Doctor' : 'Patient'} Account`
      }
      description={
        editingUser
          ? 'Update account details or issue a replacement password.'
          : 'Provision credentials directly in the database for a Patient or Doctor.'
      }
      closeDisabled={submitting}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={handleClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" form="admin-user-form" loading={submitting}>
            {editingUser
              ? 'Save Changes'
              : `Create ${form.role === 'doctor' ? 'Doctor' : 'Patient'}`}
          </Button>
        </>
      }
    >
      <form id="admin-user-form" onSubmit={handleSubmit} className="space-y-4">
        {formError && <ErrorBanner message={formError} />}

        {!editingUser && (
          <div>
            <span className="mb-1.5 block text-xs font-medium text-slate-700">Account Role</span>
            <div className="grid grid-cols-2 gap-2 rounded-lg border border-slate-200 bg-slate-50 p-1">
              <button
                type="button"
                onClick={() => setForm((p) => ({ ...p, role: 'patient' }))}
                className={`flex items-center justify-center gap-2 rounded-md py-2 text-xs font-medium transition-colors ${
                  form.role === 'patient'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <User className="h-3.5 w-3.5 text-primary-600" />
                Patient Account
              </button>
              <button
                type="button"
                onClick={() => setForm((p) => ({ ...p, role: 'doctor' }))}
                className={`flex items-center justify-center gap-2 rounded-md py-2 text-xs font-medium transition-colors ${
                  form.role === 'doctor'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Stethoscope className="h-3.5 w-3.5 text-primary-600" />
                Doctor Account
              </button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Full Name"
            required
            placeholder={form.role === 'doctor' ? 'e.g., Dr. Kavitha Rajan' : 'e.g., Meera Nair'}
            value={form.name}
            onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
          />
          <Input
            label="Email Address"
            type="email"
            required={!editingUser}
            disabled={Boolean(editingUser)}
            placeholder="name@hospital.org"
            value={form.email}
            onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label={editingUser ? 'Reset Password (optional)' : 'Initial Password'}
            type={showPassword ? 'text' : 'password'}
            required={!editingUser}
            placeholder={
              editingUser ? 'Leave blank to keep current password' : 'Minimum 6 characters'
            }
            value={form.password}
            onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
            rightElement={
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="rounded p-1 text-slate-400 hover:text-slate-700"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            }
          />
          <Input
            label="Phone Number (optional)"
            placeholder="e.g., +91-9876543210"
            value={form.phone}
            onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <DateInput
            label="Date of Birth (optional)"
            value={form.dateOfBirth}
            onChange={(e) => setForm((p) => ({ ...p, dateOfBirth: e.target.value }))}
          />
          <Select
            label="Gender"
            value={form.gender}
            onChange={(e) => setForm((p) => ({ ...p, gender: e.target.value }))}
          >
            {GENDERS.map((g) => (
              <option key={g || 'none'} value={g}>
                {g || 'Not specified'}
              </option>
            ))}
          </Select>
        </div>

        {form.role === 'patient' && (
          <div className="grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-3">
            <Select
              label="Diabetes Profile"
              value={form.diabetesType}
              onChange={(e) => setForm((p) => ({ ...p, diabetesType: e.target.value }))}
            >
              {DIABETES_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </Select>
            <Input
              label="Target Min (mg/dL)"
              type="number"
              min={40}
              max={200}
              value={form.targetMin}
              onChange={(e) => setForm((p) => ({ ...p, targetMin: e.target.value }))}
            />
            <Input
              label="Target Max (mg/dL)"
              type="number"
              min={100}
              max={400}
              value={form.targetMax}
              onChange={(e) => setForm((p) => ({ ...p, targetMax: e.target.value }))}
            />
          </div>
        )}

        {form.role === 'doctor' && (
          <div className="grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2">
            <Input
              label="Specialization"
              placeholder="e.g., Endocrinology, Diabetology"
              value={form.specialization}
              onChange={(e) => setForm((p) => ({ ...p, specialization: e.target.value }))}
            />
            <Input
              label="Hospital / Clinic Name"
              placeholder="e.g., KCT Medical Center"
              value={form.hospitalName}
              onChange={(e) => setForm((p) => ({ ...p, hospitalName: e.target.value }))}
            />
          </div>
        )}
      </form>
    </Modal>
  );
}
