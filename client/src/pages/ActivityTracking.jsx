// ============================================
// GlycoTrack AI - Physical Activity Tracking Page
// ============================================

import React, { useState, useEffect, useCallback } from 'react';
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
import { Activity, Plus, Trash2, Edit3, Timer, Clock, Hash } from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import ErrorBanner from '../components/ErrorBanner';
import EmptyState from '../components/EmptyState';
import ConfirmModal from '../components/ConfirmModal';
import {
  Button,
  Input,
  Select,
  Textarea,
  Card,
  CardHeader,
  StatCard,
  Badge,
  Modal,
  PageHeader,
  PageSkeleton,
} from '../components/ui';
import { activityService } from '../services/activityService';
import {
  formatDateTime,
  getLastNDays,
  getDayName,
  toLocalDateString,
  toLocalTimeString,
  combineLocalDateAndTime,
  extractErrorMessage,
} from '../utils/helpers';
import { CHART_COLORS, createBaseChartOptions } from '../utils/chartTheme';
import toast from 'react-hot-toast';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

const ACTIVITY_OPTIONS = [
  'Walking',
  'Yoga',
  'Cycling',
  'Swimming',
  'Running',
  'Stretching',
  'Dancing',
  'Gym Workout',
  'Aerobics',
  'Other',
];

function createDefaultForm() {
  const now = new Date();
  return {
    type: 'Walking',
    duration: '',
    date: toLocalDateString(now),
    time: toLocalTimeString(now),
    notes: '',
  };
}

export default function ActivityTracking() {
  const [activities, setActivities] = useState([]);
  const [weeklyStats, setWeeklyStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({ startDate: '', endDate: '' });

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(createDefaultForm);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchData = useCallback(async () => {
    setError('');
    setLoading(true);
    try {
      const params = {};
      if (filters.startDate) params.startDate = filters.startDate;
      if (filters.endDate) params.endDate = filters.endDate;

      const [activitiesRes, weeklyRes] = await Promise.all([
        activityService.getAll(params),
        activityService.getWeeklyStats(params),
      ]);
      setActivities(activitiesRes.data || []);
      setWeeklyStats(weeklyRes.data);
    } catch (err) {
      const msg = extractErrorMessage(err, 'Failed to load activities.');
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [filters.startDate, filters.endDate]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const openCreateModal = () => {
    setEditingId(null);
    setForm(createDefaultForm());
    setFieldErrors({});
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (activity) => {
    const dt = new Date(activity.timestamp);
    setEditingId(activity.id);
    setForm({
      type: activity.type || 'Walking',
      duration: String(activity.duration ?? ''),
      date: toLocalDateString(dt),
      time: toLocalTimeString(dt),
      notes: activity.notes || '',
    });
    setFieldErrors({});
    setFormError('');
    setModalOpen(true);
  };

  const validateForm = () => {
    const errs = {};
    const dur = Number(form.duration);
    if (!form.duration || Number.isNaN(dur) || dur < 1 || dur > 600) {
      errs.duration = 'Enter duration between 1 and 600 minutes.';
    }
    if (!form.date) errs.date = 'Date is required.';
    if (!form.time) errs.time = 'Time is required.';
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!validateForm()) return;

    setSubmitting(true);
    try {
      const payload = {
        type: form.type,
        duration: Number(form.duration),
        timestamp: combineLocalDateAndTime(form.date, form.time),
        notes: form.notes.trim(),
      };

      if (editingId) {
        await activityService.update(editingId, payload);
        toast.success('Activity updated.');
      } else {
        await activityService.add(payload);
        toast.success('Activity logged.');
      }

      setModalOpen(false);
      setEditingId(null);
      fetchData();
    } catch (err) {
      const msg = extractErrorMessage(err, 'Failed to save activity.');
      setFormError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await activityService.remove(deleteTarget.id);
      toast.success('Activity deleted.');
      setDeleteTarget(null);
      fetchData();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to delete activity.'));
    } finally {
      setDeleting(false);
    }
  };

  const last7 = getLastNDays(7);
  const dailyMinutes = last7.map((day) => {
    const dayActivities = activities.filter(
      (a) => toLocalDateString(new Date(a.timestamp)) === day
    );
    return dayActivities.reduce((s, a) => s + a.duration, 0);
  });

  const hasChartData = dailyMinutes.some((m) => m > 0);
  const chartData = {
    labels: last7.map((d) => getDayName(d)),
    datasets: [
      {
        label: 'Minutes',
        data: dailyMinutes,
        backgroundColor: CHART_COLORS.tealSoft.replace('0.08', '0.78'),
        borderColor: CHART_COLORS.teal,
        borderWidth: 1,
        borderRadius: 6,
      },
    ],
  };

  const chartOptions = createBaseChartOptions({
    beginAtZero: true,
    yTitle: 'minutes',
    unit: 'min',
  });

  if (loading) {
    return (
      <DashboardLayout title="Physical Activity">
        <PageSkeleton cards={3} showChart />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Physical Activity">
      <PageHeader
        title="Physical Activity"
        description="Log movement sessions, durations, and personal reflections."
        actions={
          <Button icon={Plus} onClick={openCreateModal}>
            Log Activity
          </Button>
        }
      />

      {error && <ErrorBanner message={error} onRetry={fetchData} />}

      {/* Summary Stats */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Period Total"
          value={weeklyStats?.totalMinutes ?? 0}
          unit="min"
          icon={Timer}
          tone="teal"
          meta="Reference: 150 min/week general benchmark"
        />
        <StatCard
          label="7-Day Daily Average"
          value={weeklyStats?.avgMinutesPerDay ?? 0}
          unit="min/day"
          icon={Clock}
          tone="mint"
          meta="Averaged over 7 days"
        />
        <StatCard
          label="Sessions Logged"
          value={weeklyStats?.sessionsThisWeek ?? 0}
          icon={Hash}
          tone="neutral"
          meta="In selected period"
        />
      </div>

      {/* Filters */}
      <Card className="mb-6" padding="p-4">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <input
            type="date"
            value={filters.startDate}
            onChange={(e) => setFilters((p) => ({ ...p, startDate: e.target.value }))}
            aria-label="Filter start date"
            className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs tabular-nums text-slate-700 focus:border-primary-600 focus:outline-none"
          />
          <span className="text-slate-400">to</span>
          <input
            type="date"
            value={filters.endDate}
            onChange={(e) => setFilters((p) => ({ ...p, endDate: e.target.value }))}
            aria-label="Filter end date"
            className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs tabular-nums text-slate-700 focus:border-primary-600 focus:outline-none"
          />
          {(filters.startDate || filters.endDate) && (
            <Button
              variant="ghost"
              size="xs"
              onClick={() => setFilters({ startDate: '', endDate: '' })}
            >
              Reset
            </Button>
          )}
        </div>
      </Card>

      {/* Chart */}
      <Card className="mb-6">
        <CardHeader
          title="7-Day Activity Minutes"
          description="Daily recorded physical activity duration"
        />
        {hasChartData ? (
          <div className="h-56">
            <Bar data={chartData} options={chartOptions} />
          </div>
        ) : (
          <EmptyState
            icon={Activity}
            title="No activity data in the past 7 days"
            description="Record an exercise session to generate your 7-day activity summary."
          />
        )}
      </Card>

      {/* Activity History */}
      <Card>
        <CardHeader title={`Activity History (${activities.length})`} />
        {activities.length === 0 ? (
          <EmptyState
            icon={Activity}
            title="No activities logged"
            description="Log walking, cycling, yoga, or any movement session."
            actionLabel="Log Activity"
            onAction={openCreateModal}
          />
        ) : (
          <div className="divide-y divide-slate-100">
            {activities.map((activity) => (
              <div
                key={activity.id}
                className="flex flex-col gap-3 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-3.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-700">
                    <Activity className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-900">{activity.type}</p>
                    <p className="text-xs tabular-nums text-slate-500">
                      {formatDateTime(activity.timestamp)}
                    </p>
                    {activity.notes && <p className="mt-1 text-xs text-slate-600">{activity.notes}</p>}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 sm:justify-end">
                  <Badge variant="teal" className="tabular-nums">
                    {activity.duration} min
                  </Badge>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="xs"
                      icon={Edit3}
                      aria-label="Edit activity"
                      onClick={() => openEditModal(activity)}
                    />
                    <Button
                      variant="ghost"
                      size="xs"
                      icon={Trash2}
                      aria-label="Delete activity"
                      onClick={() => setDeleteTarget(activity)}
                      className="text-slate-500 hover:bg-red-50 hover:text-red-600"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Add / Edit Activity Modal */}
      <Modal
        open={modalOpen}
        onClose={() => {
          if (!submitting) setModalOpen(false);
        }}
        closeDisabled={submitting}
        title={editingId ? 'Edit Activity' : 'Log Physical Activity'}
        description="Record the activity type, duration in minutes, date, and optional notes."
        footer={
          <>
            <Button variant="secondary" disabled={submitting} onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="activity-form" loading={submitting}>
              {editingId ? 'Save changes' : 'Save activity'}
            </Button>
          </>
        }
      >
        <form id="activity-form" onSubmit={handleSubmit} noValidate className="space-y-4">
          {formError && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
            >
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              label="Activity type"
              required
              value={form.type}
              onChange={(e) => setForm((p) => ({ ...p, type: e.target.value }))}
            >
              {ACTIVITY_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </Select>

            <Input
              label="Duration (minutes)"
              type="number"
              required
              min="1"
              max="600"
              placeholder="e.g., 30"
              value={form.duration}
              onChange={(e) => {
                setForm((p) => ({ ...p, duration: e.target.value }));
                if (fieldErrors.duration) setFieldErrors((p) => ({ ...p, duration: '' }));
              }}
              error={fieldErrors.duration}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Date"
              type="date"
              required
              value={form.date}
              onChange={(e) => {
                setForm((p) => ({ ...p, date: e.target.value }));
                if (fieldErrors.date) setFieldErrors((p) => ({ ...p, date: '' }));
              }}
              error={fieldErrors.date}
            />
            <Input
              label="Time"
              type="time"
              required
              value={form.time}
              onChange={(e) => {
                setForm((p) => ({ ...p, time: e.target.value }));
                if (fieldErrors.time) setFieldErrors((p) => ({ ...p, time: '' }));
              }}
              error={fieldErrors.time}
            />
          </div>

          <Textarea
            label="Notes (optional)"
            rows={2}
            maxLength={500}
            placeholder="Intensity, distance, or how you felt..."
            value={form.notes}
            onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
          />
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Activity"
        message={
          deleteTarget ? `Delete ${deleteTarget.type} (${deleteTarget.duration} min)?` : ''
        }
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </DashboardLayout>
  );
}
