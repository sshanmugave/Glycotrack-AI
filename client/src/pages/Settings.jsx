import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Globe,
  Bell,
  Save,
  Stethoscope,
  LogOut,
  ShieldCheck,
} from 'lucide-react';
import toast from 'react-hot-toast';
import DashboardLayout from '../components/DashboardLayout';
import ErrorBanner from '../components/ErrorBanner';
import {
  PageHeader,
  Card,
  CardHeader,
  Badge,
  Button,
  Input,
  DateInput,
  Select,
  PageSkeleton,
} from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { authService } from '../services/authService';
import { extractErrorMessage } from '../utils/helpers';

export default function Settings() {
  const { user, updateUser, logout } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    dateOfBirth: user?.dateOfBirth || '',
    gender: user?.gender || '',
    diabetesType: user?.diabetesType || 'Type 2',
    specialization: user?.specialization || '',
    hospitalName: user?.hospitalName || '',
    targetMin: user?.targetMin || 70,
    targetMax: user?.targetMax || 180,
    language: user?.language || 'en',
    notificationsEnabled: user?.notificationsEnabled !== false,
  });

  const loadProfile = useCallback(async () => {
    setError('');
    setLoading(true);
    try {
      const { data } = await authService.getProfile();
      updateUser(data);
      setForm({
        name: data.name || '',
        phone: data.phone || '',
        dateOfBirth: data.dateOfBirth || '',
        gender: data.gender || '',
        diabetesType: data.diabetesType || 'Type 2',
        specialization: data.specialization || '',
        hospitalName: data.hospitalName || '',
        targetMin: data.targetMin ?? 70,
        targetMax: data.targetMax ?? 180,
        language: data.language || 'en',
        notificationsEnabled: data.notificationsEnabled !== false,
      });
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load profile from server.'));
    } finally {
      setLoading(false);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || form.name.trim().length < 2) {
      toast.error('Name must be at least 2 characters.');
      return;
    }

    const min = Number(form.targetMin);
    const max = Number(form.targetMax);
    if (
      user?.role === 'patient' &&
      (Number.isNaN(min) || Number.isNaN(max) || min < 40 || max > 400 || min >= max)
    ) {
      toast.error('Target min (40–200) must be less than target max (100–400).');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        phone: form.phone.trim(),
        dateOfBirth: form.dateOfBirth,
        gender: form.gender,
        targetMin: min,
        targetMax: max,
        language: form.language,
        notificationsEnabled: form.notificationsEnabled,
      };

      if (user?.role === 'patient') {
        payload.diabetesType = form.diabetesType;
      } else if (user?.role === 'doctor') {
        payload.specialization = form.specialization.trim();
        payload.hospitalName = form.hospitalName.trim();
      }

      const { data } = await authService.updateProfile(payload);
      updateUser(data);
      toast.success('Profile and settings saved.');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to save profile changes.'));
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const initials = (user?.name || 'U')
    .split(' ')
    .map((part) => part.charAt(0))
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <DashboardLayout title="Settings">
      <div className="space-y-6">
        {error && <ErrorBanner message={error} onRetry={loadProfile} />}

        <PageHeader
          title="Profile & Settings"
          description="Keep your personal details, reference glucose range, and application preferences up to date."
          actions={
            !loading && (
              <Button type="submit" form="settings-form" icon={Save} loading={saving}>
                Save Changes
              </Button>
            )
          }
        />

        {loading ? (
          <PageSkeleton cards={2} showChart={false} />
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Main Editable Form */}
            <form
              id="settings-form"
              onSubmit={handleSubmit}
              className="space-y-6 lg:col-span-8"
            >
              {/* Personal Profile */}
              <Card>
                <CardHeader
                  title="Personal Information"
                  description="Basic contact and profile details saved on your GlycoTrack-AI account."
                />
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Input
                    label="Full Name"
                    name="name"
                    required
                    value={form.name}
                    onChange={handleChange}
                  />
                  <Input
                    label="Email Address"
                    type="email"
                    value={user?.email || ''}
                    disabled
                    hint="Account email is fixed for authentication"
                  />
                  <Input
                    label="Phone Number"
                    name="phone"
                    value={form.phone}
                    onChange={handleChange}
                    placeholder="e.g., +91-9876543210"
                  />
                  <DateInput
                    label="Date of Birth"
                    name="dateOfBirth"
                    value={form.dateOfBirth}
                    onChange={handleChange}
                  />
                  <Select
                    label="Gender"
                    name="gender"
                    value={form.gender}
                    onChange={handleChange}
                  >
                    <option value="">Not specified</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                    <option value="Prefer not to say">Prefer not to say</option>
                  </Select>

                  {user?.role === 'patient' && (
                    <Select
                      label="Diabetes Profile"
                      name="diabetesType"
                      value={form.diabetesType}
                      onChange={handleChange}
                    >
                      <option value="Type 1">Type 1</option>
                      <option value="Type 2">Type 2</option>
                      <option value="Gestational">Gestational</option>
                      <option value="Pre-diabetes">Pre-diabetes</option>
                      <option value="Other">Other</option>
                    </Select>
                  )}

                  {user?.role === 'doctor' && (
                    <>
                      <Input
                        label="Clinical Specialization"
                        name="specialization"
                        value={form.specialization}
                        onChange={handleChange}
                        icon={Stethoscope}
                      />
                      <Input
                        label="Hospital / Clinic Name"
                        name="hospitalName"
                        value={form.hospitalName}
                        onChange={handleChange}
                      />
                      {user?.doctorUniqueId && (
                        <Input
                          label="Clinician Provider ID"
                          value={user.doctorUniqueId}
                          disabled
                          hint="Issued automatically when your doctor account was created"
                        />
                      )}
                    </>
                  )}
                </div>
              </Card>

              {/* Personal Glucose Reference Range (patients) */}
              {user?.role === 'patient' && (
                <Card>
                  <CardHeader
                    title="Personal Glucose Reference Range"
                    description="Used purely for chart reference lines and informational log highlights. Always align targets with your clinician."
                  />
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Input
                      label="Minimum Reference (mg/dL)"
                      type="number"
                      name="targetMin"
                      value={form.targetMin}
                      onChange={handleChange}
                      min={40}
                      max={200}
                    />
                    <Input
                      label="Maximum Reference (mg/dL)"
                      type="number"
                      name="targetMax"
                      value={form.targetMax}
                      onChange={handleChange}
                      min={100}
                      max={400}
                    />
                  </div>
                </Card>
              )}

              {/* Language & Reminders */}
              <Card>
                <CardHeader
                  title="Preferences"
                  description="Choose interface language and personal reminder visibility."
                />
                <div className="space-y-5">
                  <div>
                    <label className="mb-2 flex items-center gap-1.5 text-xs font-medium text-slate-700">
                      <Globe className="h-3.5 w-3.5 text-slate-500" />
                      Interface Language
                    </label>
                    <div className="grid grid-cols-2 gap-3 sm:max-w-sm">
                      <button
                        type="button"
                        onClick={() => setForm((p) => ({ ...p, language: 'en' }))}
                        className={`flex items-center justify-center rounded-lg border px-4 py-2.5 text-sm font-medium transition-colors ${
                          form.language === 'en'
                            ? 'border-primary-600 bg-primary-50 text-primary-700'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        English
                      </button>
                      <button
                        type="button"
                        onClick={() => setForm((p) => ({ ...p, language: 'ta' }))}
                        className={`flex items-center justify-center rounded-lg border px-4 py-2.5 text-sm font-medium transition-colors ${
                          form.language === 'ta'
                            ? 'border-primary-600 bg-primary-50 text-primary-700'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        தமிழ் (Tamil)
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-100 pt-4">
                    <div className="flex items-start gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                        <Bell className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-slate-900">
                          In-app Reminders & Notifications
                        </p>
                        <p className="text-xs text-slate-500">
                          Display medication and appointment reminders in the top notification menu.
                        </p>
                      </div>
                    </div>
                    <label className="relative inline-flex cursor-pointer items-center">
                      <input
                        type="checkbox"
                        name="notificationsEnabled"
                        aria-label="Enable reminders and notifications"
                        checked={form.notificationsEnabled}
                        onChange={handleChange}
                        className="peer sr-only"
                      />
                      <div className="h-6 w-11 rounded-full bg-slate-200 transition-colors after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow-xs after:transition-transform peer-checked:bg-primary-600 peer-checked:after:translate-x-5 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary-600" />
                    </label>
                  </div>
                </div>
              </Card>

              <div className="flex justify-end">
                <Button type="submit" icon={Save} loading={saving} size="lg">
                  Save Changes
                </Button>
              </div>
            </form>

            {/* Right Sidebar Account Info & Session */}
            <div className="space-y-5 lg:col-span-4">
              <Card>
                <div className="flex items-center gap-3.5">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary-600 text-sm font-semibold text-white">
                    {initials}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">{user?.name}</p>
                    <p className="truncate text-xs text-slate-500">{user?.email}</p>
                  </div>
                </div>

                <dl className="mt-5 space-y-3 border-t border-slate-100 pt-4 text-xs">
                  <div className="flex items-center justify-between">
                    <dt className="text-slate-500">Account Role</dt>
                    <dd>
                      <Badge
                        variant={
                          user?.role === 'admin'
                            ? 'warning'
                            : user?.role === 'doctor'
                            ? 'teal'
                            : 'success'
                        }
                      >
                        {user?.role === 'admin'
                          ? 'Administrator'
                          : user?.role === 'doctor'
                          ? 'Clinician / Doctor'
                          : 'Patient'}
                      </Badge>
                    </dd>
                  </div>
                  {user?.role === 'patient' && (
                    <div className="flex items-center justify-between">
                      <dt className="text-slate-500">Reference Range</dt>
                      <dd className="font-semibold tabular-nums text-slate-800">
                        {form.targetMin}–{form.targetMax} mg/dL
                      </dd>
                    </div>
                  )}
                  {user?.role === 'doctor' && user?.doctorUniqueId && (
                    <div className="flex items-center justify-between">
                      <dt className="text-slate-500">Provider ID</dt>
                      <dd className="font-mono font-medium text-slate-800">
                        {user.doctorUniqueId}
                      </dd>
                    </div>
                  )}
                  <div className="flex items-center justify-between">
                    <dt className="text-slate-500">Language</dt>
                    <dd className="font-medium text-slate-800">
                      {form.language === 'ta' ? 'தமிழ் (Tamil)' : 'English'}
                    </dd>
                  </div>
                </dl>

                <div className="mt-5 border-t border-slate-100 pt-4">
                  <Button
                    variant="danger-subtle"
                    icon={LogOut}
                    onClick={handleLogout}
                    className="w-full"
                  >
                    Sign Out
                  </Button>
                </div>
              </Card>

              <Card>
                <div className="flex items-start gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-700">
                    <ShieldCheck className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-900">Data & Privacy</p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-500">
                      Your personal health records are isolated to your account. Telemedicine clinicians can only view metrics after you explicitly approve a connection request.
                    </p>
                  </div>
                </div>
              </Card>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
