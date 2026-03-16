// ============================================
// GlycoTrack AI - Activity Tracking Page
// ============================================

import React, { useState, useEffect } from 'react';
import { Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Activity, Plus, Trash2, Timer, Flame } from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import LoadingSpinner from '../components/LoadingSpinner';
import { activityService } from '../services/activityService';
import { formatDateTime, getLastNDays, getDayName } from '../utils/helpers';
import toast from 'react-hot-toast';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

const activityOptions = [
  'Walking', 'Yoga', 'Cycling', 'Swimming', 'Running',
  'Stretching', 'Dancing', 'Gym Workout', 'Aerobics', 'Other',
];

export default function ActivityTracking() {
  const [activities, setActivities] = useState([]);
  const [weeklyStats, setWeeklyStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ type: 'Walking', duration: '' });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [activitiesRes, weeklyRes] = await Promise.all([
        activityService.getAll(),
        activityService.getWeeklyStats(),
      ]);
      setActivities(activitiesRes.data);
      setWeeklyStats(weeklyRes.data);
    } catch (err) {
      toast.error('Failed to load activities');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.duration) {
      toast.error('Please enter duration');
      return;
    }
    setSubmitting(true);
    try {
      await activityService.add({ type: form.type, duration: Number(form.duration) });
      toast.success('Activity logged!');
      setForm({ type: 'Walking', duration: '' });
      setShowForm(false);
      fetchData();
    } catch (err) {
      toast.error('Failed to log activity');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await activityService.remove(id);
      toast.success('Activity deleted');
      fetchData();
    } catch (err) {
      toast.error('Failed to delete');
    }
  };

  // Weekly chart
  const last7 = getLastNDays(7);
  const dailyMinutes = last7.map((day) => {
    const dayActivities = activities.filter((a) => a.timestamp.startsWith(day));
    return dayActivities.reduce((s, a) => s + a.duration, 0);
  });

  const chartData = {
    labels: last7.map((d) => getDayName(d)),
    datasets: [
      {
        label: 'Minutes',
        data: dailyMinutes,
        backgroundColor: 'rgba(249, 115, 22, 0.7)',
        borderColor: '#f97316',
        borderWidth: 1,
        borderRadius: 8,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      y: { beginAtZero: true, grid: { color: 'rgba(0,0,0,0.04)' } },
      x: { grid: { display: false } },
    },
  };

  // Activity type icons color map
  const getActivityColor = (type) => {
    const colors = {
      Walking: 'bg-green-50 text-green-600',
      Running: 'bg-red-50 text-red-600',
      Cycling: 'bg-blue-50 text-blue-600',
      Swimming: 'bg-cyan-50 text-cyan-600',
      Yoga: 'bg-purple-50 text-purple-600',
      Dancing: 'bg-pink-50 text-pink-600',
      default: 'bg-orange-50 text-orange-600',
    };
    return colors[type] || colors.default;
  };

  if (loading) {
    return (
      <DashboardLayout title="Activity Tracking">
        <LoadingSpinner />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Activity Tracking">
      {/* Stats */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="card-hover rounded-2xl bg-white p-5 shadow-sm">
          <div className="mb-2 flex items-center gap-2">
            <Timer className="h-5 w-5 text-orange-600" />
            <span className="text-sm text-gray-500">This Week</span>
          </div>
          <p className="text-3xl font-bold text-gray-900">{weeklyStats?.totalMinutes || 0} <span className="text-sm font-normal text-gray-400">min</span></p>
          <p className="mt-1 text-xs text-gray-500">Goal: 150 min/week (WHO)</p>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-gray-100">
            <div
              className="h-full rounded-full bg-orange-500 transition-all"
              style={{ width: `${Math.min(100, ((weeklyStats?.totalMinutes || 0) / 150) * 100)}%` }}
            />
          </div>
        </div>
        <div className="card-hover rounded-2xl bg-white p-5 shadow-sm">
          <div className="mb-2 flex items-center gap-2">
            <Flame className="h-5 w-5 text-red-500" />
            <span className="text-sm text-gray-500">Daily Average</span>
          </div>
          <p className="text-3xl font-bold text-gray-900">{weeklyStats?.avgMinutesPerDay || 0} <span className="text-sm font-normal text-gray-400">min/day</span></p>
        </div>
        <div className="card-hover rounded-2xl bg-white p-5 shadow-sm">
          <div className="mb-2 flex items-center gap-2">
            <Activity className="h-5 w-5 text-blue-600" />
            <span className="text-sm text-gray-500">Sessions</span>
          </div>
          <p className="text-3xl font-bold text-gray-900">{weeklyStats?.sessionsThisWeek || 0}</p>
        </div>
      </div>

      {/* Add Activity */}
      <div className="mb-6">
        <button
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 rounded-xl bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-orange-200 transition-all hover:bg-orange-700"
        >
          <Plus className="h-4 w-4" />
          Log Activity
        </button>

        {showForm && (
          <form onSubmit={handleSubmit} className="mt-4 animate-slide-up rounded-2xl bg-white p-5 shadow-sm">
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">Activity Type</label>
                <select
                  value={form.type}
                  onChange={(e) => setForm({ ...form, type: e.target.value })}
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none focus:border-primary-500 focus:bg-white focus:ring-2 focus:ring-primary-100"
                >
                  {activityOptions.map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">Duration (minutes)</label>
                <input
                  type="number"
                  value={form.duration}
                  onChange={(e) => setForm({ ...form, duration: e.target.value })}
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none focus:border-primary-500 focus:bg-white focus:ring-2 focus:ring-primary-100"
                  placeholder="e.g., 30"
                  min="1"
                  max="300"
                />
              </div>
              <div className="flex items-end">
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-xl bg-orange-600 py-3 text-sm font-semibold text-white transition-all hover:bg-orange-700 disabled:opacity-60"
                >
                  {submitting ? 'Saving...' : 'Save Activity'}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>

      {/* Weekly Chart */}
      <div className="mb-6 rounded-2xl bg-white p-5 shadow-sm">
        <h3 className="mb-4 text-base font-semibold text-gray-900">Weekly Activity</h3>
        <div className="h-56">
          <Bar data={chartData} options={chartOptions} />
        </div>
      </div>

      {/* Activity Log */}
      <div className="rounded-2xl bg-white p-5 shadow-sm">
        <h3 className="mb-4 text-base font-semibold text-gray-900">Activity Log</h3>
        <div className="space-y-3">
          {activities.slice(0, 15).map((activity) => (
            <div
              key={activity.id}
              className="group flex items-center justify-between rounded-xl border border-gray-100 p-4 transition-all hover:bg-gray-50"
            >
              <div className="flex items-center gap-4">
                <div className={`rounded-xl p-2.5 ${getActivityColor(activity.type)}`}>
                  <Activity className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-medium text-gray-900">{activity.type}</p>
                  <p className="text-xs text-gray-500">{formatDateTime(activity.timestamp)}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="rounded-lg bg-orange-50 px-3 py-1 text-sm font-semibold text-orange-700">
                  {activity.duration} min
                </span>
                <button
                  onClick={() => handleDelete(activity.id)}
                  className="rounded-lg p-1.5 text-gray-400 opacity-0 transition-all hover:bg-red-50 hover:text-red-600 group-hover:opacity-100"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
}
