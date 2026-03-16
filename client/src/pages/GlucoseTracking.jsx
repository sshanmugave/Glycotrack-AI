// ============================================
// GlycoTrack AI - Glucose Tracking Page
// ============================================

import React, { useState, useEffect } from 'react';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { Droplets, Plus, Trash2, AlertTriangle, TrendingUp } from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import LoadingSpinner from '../components/LoadingSpinner';
import { useAuth } from '../context/AuthContext';
import { glucoseService } from '../services/glucoseService';
import { formatDateTime, getGlucoseStatus, getLastNDays, getDayName } from '../utils/helpers';
import toast from 'react-hot-toast';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler);

export default function GlucoseTracking() {
  const { user } = useAuth();
  const [readings, setReadings] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ value: '', type: 'Fasting' });
  const [submitting, setSubmitting] = useState(false);
  const [view, setView] = useState('all'); // 'all' | 'weekly'

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [readingsRes, statsRes] = await Promise.all([
        glucoseService.getAll(),
        glucoseService.getStats(),
      ]);
      setReadings(readingsRes.data);
      setStats(statsRes.data);
    } catch (err) {
      toast.error('Failed to load glucose data');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.value) {
      toast.error('Please enter a glucose value');
      return;
    }
    setSubmitting(true);
    try {
      await glucoseService.add({ value: Number(form.value), type: form.type });
      toast.success('Glucose reading logged!');
      setForm({ value: '', type: 'Fasting' });
      setShowForm(false);
      fetchData();
    } catch (err) {
      toast.error('Failed to log reading');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await glucoseService.remove(id);
      toast.success('Reading deleted');
      fetchData();
    } catch (err) {
      toast.error('Failed to delete reading');
    }
  };

  // Prepare chart data
  const chartReadings = [...readings].reverse().slice(-20);
  const lineData = {
    labels: chartReadings.map((r) => formatDateTime(r.timestamp).split(',')[0]),
    datasets: [
      {
        label: 'Glucose (mg/dL)',
        data: chartReadings.map((r) => r.value),
        borderColor: '#0ea5e9',
        backgroundColor: 'rgba(14, 165, 233, 0.08)',
        fill: true,
        tension: 0.4,
        pointRadius: 5,
        pointBackgroundColor: chartReadings.map((r) => {
          const s = getGlucoseStatus(r.value, stats?.targetMin, stats?.targetMax);
          return s.label === 'Normal' ? '#22c55e' : s.label === 'Borderline' ? '#f59e0b' : '#ef4444';
        }),
      },
    ],
  };

  // Weekly trend: average per day for last 7 days
  const last7 = getLastNDays(7);
  const weeklyAvg = last7.map((day) => {
    const dayReadings = readings.filter((r) => r.timestamp.startsWith(day));
    if (dayReadings.length === 0) return 0;
    return Math.round(dayReadings.reduce((s, r) => s + r.value, 0) / dayReadings.length);
  });

  const weeklyData = {
    labels: last7.map((d) => getDayName(d)),
    datasets: [
      {
        label: 'Avg Glucose (mg/dL)',
        data: weeklyAvg,
        borderColor: '#8b5cf6',
        backgroundColor: 'rgba(139, 92, 246, 0.08)',
        fill: true,
        tension: 0.4,
        pointRadius: 5,
        pointBackgroundColor: '#8b5cf6',
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      y: { min: 40, max: 300, grid: { color: 'rgba(0,0,0,0.04)' } },
      x: { grid: { display: false } },
    },
  };

  // Alerts
  const highAlerts = readings.filter((r) => r.value > (stats?.targetMax || 180)).slice(0, 3);
  const lowAlerts = readings.filter((r) => r.value < (stats?.targetMin || 70)).slice(0, 3);

  if (loading) {
    return (
      <DashboardLayout title="Glucose Tracking">
        <LoadingSpinner />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Glucose Tracking">
      {/* Stats Summary */}
      <div className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-2xl bg-white p-4 shadow-sm">
          <p className="text-xs text-gray-500">Average</p>
          <p className="text-xl font-bold text-gray-900">{stats?.average || 0} <span className="text-sm font-normal text-gray-400">mg/dL</span></p>
        </div>
        <div className="rounded-2xl bg-white p-4 shadow-sm">
          <p className="text-xs text-gray-500">Time in Range</p>
          <p className="text-xl font-bold text-green-600">{stats?.timeInRange || 0}%</p>
        </div>
        <div className="rounded-2xl bg-white p-4 shadow-sm">
          <p className="text-xs text-gray-500">High Readings</p>
          <p className="text-xl font-bold text-red-600">{stats?.high || 0}</p>
        </div>
        <div className="rounded-2xl bg-white p-4 shadow-sm">
          <p className="text-xs text-gray-500">Low Readings</p>
          <p className="text-xl font-bold text-yellow-600">{stats?.low || 0}</p>
        </div>
      </div>

      {/* Add Glucose Button & Form */}
      <div className="mb-6">
        <button
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 rounded-xl bg-primary-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-primary-200 transition-all hover:bg-primary-700"
        >
          <Plus className="h-4 w-4" />
          Log Glucose Reading
        </button>

        {showForm && (
          <form
            onSubmit={handleSubmit}
            className="mt-4 animate-slide-up rounded-2xl bg-white p-5 shadow-sm"
          >
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Glucose Value (mg/dL)
                </label>
                <input
                  type="number"
                  value={form.value}
                  onChange={(e) => setForm({ ...form, value: e.target.value })}
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none focus:border-primary-500 focus:bg-white focus:ring-2 focus:ring-primary-100"
                  placeholder="e.g., 120"
                  min="20"
                  max="600"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">Time/Type</label>
                <select
                  value={form.type}
                  onChange={(e) => setForm({ ...form, type: e.target.value })}
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none focus:border-primary-500 focus:bg-white focus:ring-2 focus:ring-primary-100"
                >
                  <option value="Fasting">Fasting</option>
                  <option value="Before Meal">Before Meal</option>
                  <option value="After Meal">After Meal</option>
                  <option value="Bedtime">Bedtime</option>
                </select>
              </div>
              <div className="flex items-end">
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-xl bg-green-600 px-5 py-3 text-sm font-semibold text-white transition-all hover:bg-green-700 disabled:opacity-60"
                >
                  {submitting ? 'Saving...' : 'Save Reading'}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>

      {/* Alerts */}
      {(highAlerts.length > 0 || lowAlerts.length > 0) && (
        <div className="mb-6 space-y-2">
          {highAlerts.map((r) => (
            <div key={r.id} className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm">
              <AlertTriangle className="h-4 w-4 text-red-600" />
              <span className="text-red-700">
                High: <strong>{r.value} mg/dL</strong> ({r.type}) at {formatDateTime(r.timestamp)}
              </span>
            </div>
          ))}
          {lowAlerts.map((r) => (
            <div key={r.id} className="flex items-center gap-2 rounded-xl border border-yellow-200 bg-yellow-50 px-4 py-2 text-sm">
              <AlertTriangle className="h-4 w-4 text-yellow-600" />
              <span className="text-yellow-700">
                Low: <strong>{r.value} mg/dL</strong> ({r.type}) at {formatDateTime(r.timestamp)}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Chart Tabs */}
      <div className="mb-6 rounded-2xl bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-base font-semibold text-gray-900">
            {view === 'all' ? 'Recent Readings' : 'Weekly Trend'}
          </h3>
          <div className="flex gap-1 rounded-xl bg-gray-100 p-1">
            <button
              onClick={() => setView('all')}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${view === 'all' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500'}`}
            >
              All Readings
            </button>
            <button
              onClick={() => setView('weekly')}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${view === 'weekly' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500'}`}
            >
              Weekly Avg
            </button>
          </div>
        </div>
        <div className="h-64">
          <Line data={view === 'all' ? lineData : weeklyData} options={chartOptions} />
        </div>
      </div>

      {/* Readings Table */}
      <div className="rounded-2xl bg-white p-5 shadow-sm">
        <h3 className="mb-4 text-base font-semibold text-gray-900">Reading Log</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="pb-3 text-left font-medium text-gray-500">Value</th>
                <th className="pb-3 text-left font-medium text-gray-500">Type</th>
                <th className="pb-3 text-left font-medium text-gray-500">Status</th>
                <th className="pb-3 text-left font-medium text-gray-500">Date & Time</th>
                <th className="pb-3 text-right font-medium text-gray-500">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {readings.slice(0, 15).map((r) => {
                const status = getGlucoseStatus(r.value, stats?.targetMin, stats?.targetMax);
                return (
                  <tr key={r.id} className="group hover:bg-gray-50">
                    <td className="py-3 font-semibold text-gray-900">{r.value} mg/dL</td>
                    <td className="py-3 text-gray-600">{r.type}</td>
                    <td className="py-3">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${status.bg} ${status.color}`}>
                        {status.label}
                      </span>
                    </td>
                    <td className="py-3 text-gray-500">{formatDateTime(r.timestamp)}</td>
                    <td className="py-3 text-right">
                      <button
                        onClick={() => handleDelete(r.id)}
                        className="rounded-lg p-1.5 text-gray-400 opacity-0 transition-all hover:bg-red-50 hover:text-red-600 group-hover:opacity-100"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardLayout>
  );
}
