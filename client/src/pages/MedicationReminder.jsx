// ============================================
// GlycoTrack AI - Medication Reminder Page
// ============================================

import React, { useState, useEffect, useCallback } from 'react';
import { Pill, Plus, Trash2, Check, Clock, AlertCircle } from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import LoadingSpinner from '../components/LoadingSpinner';
import { medicationService } from '../services/medicationService';
import toast from 'react-hot-toast';

export default function MedicationReminder() {
  const [medications, setMedications] = useState([]);
  const [adherence, setAdherence] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: '', dose: '', scheduledTime: '08:00' });
  const [submitting, setSubmitting] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const [medsRes, adhRes] = await Promise.all([
        medicationService.getAll(),
        medicationService.getAdherence(),
      ]);
      setMedications(medsRes.data);
      setAdherence(adhRes.data);
    } catch (err) {
      toast.error('Failed to load medications');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Notification simulation
  useEffect(() => {
    const now = new Date();
    const currentTime = now.toTimeString().slice(0, 5);
    const dueMeds = medications.filter(
      (m) =>
        !m.taken &&
        m.date === now.toISOString().split('T')[0] &&
        m.scheduledTime === currentTime
    );
    dueMeds.forEach((med) => {
      toast(`⏰ Time to take ${med.name} (${med.dose})`, {
        duration: 5000,
        icon: '💊',
      });
    });
  }, [medications]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.dose || !form.scheduledTime) {
      toast.error('Please fill all fields');
      return;
    }
    setSubmitting(true);
    try {
      await medicationService.add(form);
      toast.success('Medication added!');
      setForm({ name: '', dose: '', scheduledTime: '08:00' });
      setShowForm(false);
      fetchData();
    } catch (err) {
      toast.error('Failed to add medication');
    } finally {
      setSubmitting(false);
    }
  };

  const handleMarkTaken = async (id) => {
    try {
      await medicationService.markTaken(id);
      toast.success('Marked as taken!');
      fetchData();
    } catch (err) {
      toast.error('Failed to update');
    }
  };

  const handleDelete = async (id) => {
    try {
      await medicationService.remove(id);
      toast.success('Medication removed');
      fetchData();
    } catch (err) {
      toast.error('Failed to delete');
    }
  };

  // Group by date
  const today = new Date().toISOString().split('T')[0];
  const todayMeds = medications.filter((m) => m.date === today);
  const historyMeds = medications.filter((m) => m.date !== today);

  if (loading) {
    return (
      <DashboardLayout title="Medications">
        <LoadingSpinner />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Medication Reminder">
      {/* Adherence Card */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl bg-white p-5 shadow-sm">
          <div className="mb-2 flex items-center gap-2">
            <div className="rounded-xl bg-purple-50 p-2">
              <Pill className="h-5 w-5 text-purple-600" />
            </div>
            <span className="text-sm text-gray-500">Adherence Rate</span>
          </div>
          <p className={`text-3xl font-bold ${(adherence?.adherencePercent || 0) >= 80 ? 'text-green-600' : (adherence?.adherencePercent || 0) >= 50 ? 'text-yellow-600' : 'text-red-600'}`}>
            {adherence?.adherencePercent || 0}%
          </p>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-gray-100">
            <div
              className={`h-full rounded-full transition-all ${(adherence?.adherencePercent || 0) >= 80 ? 'bg-green-500' : (adherence?.adherencePercent || 0) >= 50 ? 'bg-yellow-500' : 'bg-red-500'}`}
              style={{ width: `${adherence?.adherencePercent || 0}%` }}
            />
          </div>
        </div>
        <div className="rounded-2xl bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">Taken</p>
          <p className="text-3xl font-bold text-green-600">{adherence?.taken || 0}</p>
        </div>
        <div className="rounded-2xl bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">Total Scheduled</p>
          <p className="text-3xl font-bold text-gray-900">{adherence?.total || 0}</p>
        </div>
      </div>

      {/* Add Medication */}
      <div className="mb-6">
        <button
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 rounded-xl bg-purple-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-purple-200 transition-all hover:bg-purple-700"
        >
          <Plus className="h-4 w-4" />
          Add Medication
        </button>

        {showForm && (
          <form onSubmit={handleSubmit} className="mt-4 animate-slide-up rounded-2xl bg-white p-5 shadow-sm">
            <div className="grid gap-4 sm:grid-cols-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">Medication Name</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none focus:border-primary-500 focus:bg-white focus:ring-2 focus:ring-primary-100"
                  placeholder="e.g., Metformin"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">Dose</label>
                <input
                  type="text"
                  value={form.dose}
                  onChange={(e) => setForm({ ...form, dose: e.target.value })}
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none focus:border-primary-500 focus:bg-white focus:ring-2 focus:ring-primary-100"
                  placeholder="e.g., 500mg"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">Schedule Time</label>
                <input
                  type="time"
                  value={form.scheduledTime}
                  onChange={(e) => setForm({ ...form, scheduledTime: e.target.value })}
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none focus:border-primary-500 focus:bg-white focus:ring-2 focus:ring-primary-100"
                />
              </div>
              <div className="flex items-end">
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-xl bg-purple-600 py-3 text-sm font-semibold text-white transition-all hover:bg-purple-700 disabled:opacity-60"
                >
                  {submitting ? 'Adding...' : 'Add'}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>

      {/* Today's Medications */}
      <div className="mb-6 rounded-2xl bg-white p-5 shadow-sm">
        <h3 className="mb-4 text-base font-semibold text-gray-900">Today's Schedule</h3>
        {todayMeds.length === 0 ? (
          <p className="text-sm text-gray-400">No medications scheduled for today.</p>
        ) : (
          <div className="space-y-3">
            {todayMeds.map((med) => (
              <div
                key={med.id}
                className={`group flex items-center justify-between rounded-xl border p-4 transition-all ${
                  med.taken
                    ? 'border-green-200 bg-green-50'
                    : 'border-gray-100 hover:bg-gray-50'
                }`}
              >
                <div className="flex items-center gap-4">
                  <div className={`rounded-xl p-2.5 ${med.taken ? 'bg-green-100' : 'bg-purple-50'}`}>
                    {med.taken ? (
                      <Check className="h-5 w-5 text-green-600" />
                    ) : (
                      <Pill className="h-5 w-5 text-purple-600" />
                    )}
                  </div>
                  <div>
                    <p className={`font-medium ${med.taken ? 'text-green-700 line-through' : 'text-gray-900'}`}>
                      {med.name}
                    </p>
                    <p className="text-xs text-gray-500">
                      {med.dose} • <Clock className="mr-0.5 inline h-3 w-3" />
                      {med.scheduledTime}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {!med.taken && (
                    <button
                      onClick={() => handleMarkTaken(med.id)}
                      className="flex items-center gap-1 rounded-xl bg-green-600 px-4 py-2 text-xs font-semibold text-white transition-all hover:bg-green-700"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Take
                    </button>
                  )}
                  <button
                    onClick={() => handleDelete(med.id)}
                    className="rounded-lg p-1.5 text-gray-400 opacity-0 transition-all hover:bg-red-50 hover:text-red-600 group-hover:opacity-100"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* History */}
      <div className="rounded-2xl bg-white p-5 shadow-sm">
        <h3 className="mb-4 text-base font-semibold text-gray-900">History</h3>
        <div className="space-y-2">
          {historyMeds.slice(0, 15).map((med) => (
            <div
              key={med.id}
              className="flex items-center justify-between rounded-xl border border-gray-50 px-4 py-3 text-sm"
            >
              <div className="flex items-center gap-3">
                {med.taken ? (
                  <Check className="h-4 w-4 text-green-500" />
                ) : (
                  <AlertCircle className="h-4 w-4 text-red-400" />
                )}
                <span className="text-gray-700">{med.name}</span>
                <span className="text-gray-400">{med.dose}</span>
              </div>
              <div className="flex items-center gap-3 text-xs text-gray-400">
                <span>{med.scheduledTime}</span>
                <span>{med.date}</span>
                <span className={med.taken ? 'text-green-600' : 'text-red-500'}>
                  {med.taken ? 'Taken' : 'Missed'}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
}
