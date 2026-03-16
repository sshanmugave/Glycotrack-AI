// ============================================
// GlycoTrack AI - Settings Page
// ============================================

import React, { useState } from 'react';
import { Settings as SettingsIcon, Target, Globe, Bell, Save } from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import { authService } from '../services/authService';
import toast from 'react-hot-toast';

export default function Settings() {
  const { user, updateUser } = useAuth();
  const [form, setForm] = useState({
    targetMin: user?.targetMin || 70,
    targetMax: user?.targetMax || 180,
    language: user?.language || 'en',
    notificationsEnabled: user?.notificationsEnabled !== false,
  });
  const [saving, setSaving] = useState(false);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm({ ...form, [name]: type === 'checkbox' ? checked : value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (Number(form.targetMin) >= Number(form.targetMax)) {
      toast.error('Target min must be less than target max');
      return;
    }
    setSaving(true);
    try {
      const { data } = await authService.updateSettings({
        targetMin: Number(form.targetMin),
        targetMax: Number(form.targetMax),
        language: form.language,
        notificationsEnabled: form.notificationsEnabled,
      });
      updateUser(data);
      toast.success('Settings saved!');
    } catch (err) {
      toast.error('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout title="Settings">
      <div className="mx-auto max-w-2xl">
        {/* Profile Info */}
        <div className="mb-6 rounded-2xl bg-white p-6 shadow-sm">
          <h3 className="mb-4 flex items-center gap-2 text-base font-semibold text-gray-900">
            <SettingsIcon className="h-5 w-5 text-gray-600" />
            Profile Information
          </h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs text-gray-500">Name</label>
              <p className="font-medium text-gray-900">{user?.name}</p>
            </div>
            <div>
              <label className="text-xs text-gray-500">Email</label>
              <p className="font-medium text-gray-900">{user?.email}</p>
            </div>
            <div>
              <label className="text-xs text-gray-500">Diabetes Type</label>
              <p className="font-medium text-gray-900">{user?.diabetesType || 'N/A'}</p>
            </div>
            <div>
              <label className="text-xs text-gray-500">Role</label>
              <p className="font-medium capitalize text-gray-900">{user?.role}</p>
            </div>
          </div>
        </div>

        {/* Glucose Target Range */}
        <form onSubmit={handleSubmit}>
          <div className="mb-6 rounded-2xl bg-white p-6 shadow-sm">
            <h3 className="mb-4 flex items-center gap-2 text-base font-semibold text-gray-900">
              <Target className="h-5 w-5 text-green-600" />
              Glucose Target Range
            </h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Minimum (mg/dL)
                </label>
                <input
                  type="number"
                  name="targetMin"
                  value={form.targetMin}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none focus:border-primary-500 focus:bg-white focus:ring-2 focus:ring-primary-100"
                  min="40"
                  max="200"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Maximum (mg/dL)
                </label>
                <input
                  type="number"
                  name="targetMax"
                  value={form.targetMax}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none focus:border-primary-500 focus:bg-white focus:ring-2 focus:ring-primary-100"
                  min="100"
                  max="400"
                />
              </div>
            </div>
            <p className="mt-2 text-xs text-gray-500">
              Standard range: 70 – 180 mg/dL. Adjust based on your doctor's advice.
            </p>
          </div>

          {/* Language */}
          <div className="mb-6 rounded-2xl bg-white p-6 shadow-sm">
            <h3 className="mb-4 flex items-center gap-2 text-base font-semibold text-gray-900">
              <Globe className="h-5 w-5 text-blue-600" />
              Language
            </h3>
            <div className="flex gap-3">
              <label className={`flex cursor-pointer items-center gap-2 rounded-xl border-2 px-5 py-3 transition-all ${form.language === 'en' ? 'border-primary-500 bg-primary-50' : 'border-gray-200'}`}>
                <input
                  type="radio"
                  name="language"
                  value="en"
                  checked={form.language === 'en'}
                  onChange={handleChange}
                  className="hidden"
                />
                <span className="text-sm font-medium text-gray-900">🇬🇧 English</span>
              </label>
              <label className={`flex cursor-pointer items-center gap-2 rounded-xl border-2 px-5 py-3 transition-all ${form.language === 'ta' ? 'border-primary-500 bg-primary-50' : 'border-gray-200'}`}>
                <input
                  type="radio"
                  name="language"
                  value="ta"
                  checked={form.language === 'ta'}
                  onChange={handleChange}
                  className="hidden"
                />
                <span className="text-sm font-medium text-gray-900">🇮🇳 தமிழ் (Tamil)</span>
              </label>
            </div>
          </div>

          {/* Notifications */}
          <div className="mb-6 rounded-2xl bg-white p-6 shadow-sm">
            <h3 className="mb-4 flex items-center gap-2 text-base font-semibold text-gray-900">
              <Bell className="h-5 w-5 text-amber-600" />
              Notifications
            </h3>
            <label className="flex cursor-pointer items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-900">Enable Notifications</p>
                <p className="text-xs text-gray-500">
                  Receive medication reminders and health alerts
                </p>
              </div>
              <div className="relative">
                <input
                  type="checkbox"
                  name="notificationsEnabled"
                  checked={form.notificationsEnabled}
                  onChange={handleChange}
                  className="peer sr-only"
                />
                <div className="h-6 w-11 rounded-full bg-gray-200 transition-all peer-checked:bg-primary-600" />
                <div className="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-all peer-checked:translate-x-5" />
              </div>
            </label>
          </div>

          {/* Save */}
          <button
            type="submit"
            disabled={saving}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary-600 py-3.5 text-sm font-semibold text-white shadow-lg shadow-primary-200 transition-all hover:bg-primary-700 disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </form>
      </div>
    </DashboardLayout>
  );
}
