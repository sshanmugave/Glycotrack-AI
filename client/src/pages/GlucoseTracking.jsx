// ============================================
// GlycoTrack AI - Glucose Tracking Page
// ============================================

import React, { useState, useEffect, useCallback } from 'react';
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
import {
  Droplets,
  Plus,
  Trash2,
  Edit3,
  Search,
  Hash,
  TrendingUp,
  Target,
  AlertTriangle,
} from 'lucide-react';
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
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableHeader,
  TableCell,
  PageHeader,
  PageSkeleton,
} from '../components/ui';
import { glucoseService } from '../services/glucoseService';
import {
  formatDateTime,
  getGlucoseStatus,
  getLastNDays,
  getDayName,
  toLocalDateString,
  toLocalTimeString,
  combineLocalDateAndTime,
  extractErrorMessage,
} from '../utils/helpers';
import { CHART_COLORS, createBaseChartOptions } from '../utils/chartTheme';
import toast from 'react-hot-toast';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler);

const GLUCOSE_TYPES = ['Fasting', 'Before Meal', 'After Meal', 'Bedtime', 'Random'];

function createDefaultForm() {
  const now = new Date();
  return {
    value: '',
    type: 'Fasting',
    date: toLocalDateString(now),
    time: toLocalTimeString(now),
    notes: '',
  };
}

export default function GlucoseTracking() {
  const [readings, setReadings] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [filters, setFilters] = useState({ startDate: '', endDate: '', type: '' });
  const [searchQuery, setSearchQuery] = useState('');
  const [chartView, setChartView] = useState('all');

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
      if (filters.type) params.type = filters.type;

      const [readingsRes, statsRes] = await Promise.all([
        glucoseService.getAll(params),
        glucoseService.getStats(params),
      ]);
      setReadings(readingsRes.data || []);
      setStats(statsRes.data);
    } catch (err) {
      const msg = extractErrorMessage(err, 'Failed to load glucose data.');
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [filters.startDate, filters.endDate, filters.type]);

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

  const openEditModal = (reading) => {
    const dt = new Date(reading.timestamp);
    setEditingId(reading.id);
    setForm({
      value: String(reading.value),
      type: reading.type,
      date: toLocalDateString(dt),
      time: toLocalTimeString(dt),
      notes: reading.notes || '',
    });
    setFieldErrors({});
    setFormError('');
    setModalOpen(true);
  };

  const validateForm = () => {
    const errs = {};
    const numVal = Number(form.value);
    if (!form.value || Number.isNaN(numVal) || numVal < 20 || numVal > 600) {
      errs.value = 'Enter a reading between 20 and 600 mg/dL.';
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
        value: Number(form.value),
        type: form.type,
        timestamp: combineLocalDateAndTime(form.date, form.time),
        notes: form.notes.trim(),
      };

      if (editingId) {
        await glucoseService.update(editingId, payload);
        toast.success('Glucose reading updated.');
      } else {
        await glucoseService.add(payload);
        toast.success('Glucose reading logged.');
      }

      setModalOpen(false);
      setEditingId(null);
      fetchData();
    } catch (err) {
      const msg = extractErrorMessage(err, 'Failed to save glucose reading.');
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
      await glucoseService.remove(deleteTarget.id);
      toast.success('Reading deleted.');
      setDeleteTarget(null);
      fetchData();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to delete reading.'));
    } finally {
      setDeleting(false);
    }
  };

  const filteredReadings = searchQuery.trim()
    ? readings.filter((r) =>
        `${r.type} ${r.notes || ''} ${r.value}`
          .toLowerCase()
          .includes(searchQuery.trim().toLowerCase())
      )
    : readings;

  const targetMin = stats?.targetMin ?? 70;
  const targetMax = stats?.targetMax ?? 180;

  const chartReadings = [...filteredReadings].reverse().slice(-25);
  const lineData = {
    labels: chartReadings.map((r) => formatDateTime(r.timestamp)),
    datasets: [
      {
        label: 'Glucose',
        data: chartReadings.map((r) => r.value),
        borderColor: CHART_COLORS.teal,
        backgroundColor: CHART_COLORS.tealSoft,
        borderWidth: 2,
        fill: true,
        tension: 0.3,
        pointRadius: 4.5,
        pointBorderColor: '#ffffff',
        pointBorderWidth: 1.5,
        pointBackgroundColor: chartReadings.map((r) => {
          const s = getGlucoseStatus(r.value, targetMin, targetMax);
          return s.variant === 'success'
            ? CHART_COLORS.mint
            : s.variant === 'warning'
            ? CHART_COLORS.amber
            : CHART_COLORS.danger;
        }),
      },
    ],
  };

  const last7 = getLastNDays(7);
  const weeklyPairs = last7
    .map((day) => {
      const dayReadings = filteredReadings.filter(
        (r) => toLocalDateString(new Date(r.timestamp)) === day
      );
      if (dayReadings.length === 0) return null;
      return {
        label: getDayName(day),
        avg: Math.round(dayReadings.reduce((s, r) => s + r.value, 0) / dayReadings.length),
      };
    })
    .filter(Boolean);

  const weeklyData = {
    labels: weeklyPairs.map((p) => p.label),
    datasets: [
      {
        label: 'Daily Average',
        data: weeklyPairs.map((p) => p.avg),
        borderColor: CHART_COLORS.mint,
        backgroundColor: CHART_COLORS.tealSoft,
        borderWidth: 2,
        fill: true,
        tension: 0.3,
        pointRadius: 5,
        pointBorderColor: '#ffffff',
        pointBorderWidth: 1.5,
        pointBackgroundColor: CHART_COLORS.mint,
      },
    ],
  };

  const chartOptions = createBaseChartOptions({
    yMin: 40,
    yMax: 320,
    yTitle: 'mg/dL',
    unit: 'mg/dL',
  });

  const hasChartData =
    chartView === 'all' ? chartReadings.length > 0 : weeklyPairs.length > 0;

  if (loading) {
    return (
      <DashboardLayout title="Glucose Tracking">
        <PageSkeleton cards={4} showChart />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Glucose Tracking">
      <PageHeader
        title="Glucose Tracking"
        description="Record, review, and filter blood glucose readings against your personal reference range."
        actions={
          <Button icon={Plus} onClick={openCreateModal}>
            Add Reading
          </Button>
        }
      />

      {error && <ErrorBanner message={error} onRetry={fetchData} />}

      {/* Summary Metrics */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Readings"
          value={stats?.total ?? 0}
          icon={Hash}
          tone="neutral"
          meta="Matching active filter"
        />
        <StatCard
          label="Average Glucose"
          value={stats?.average || '--'}
          unit={stats?.average ? 'mg/dL' : ''}
          icon={TrendingUp}
          tone="teal"
          meta={`Reference ${targetMin}–${targetMax} mg/dL`}
        />
        <StatCard
          label="In Reference Range"
          value={`${stats?.timeInRange ?? 0}%`}
          icon={Target}
          tone="mint"
          meta={`${stats?.inRange ?? 0} reading(s) in range`}
        />
        <StatCard
          label="Outside Reference"
          value={(stats?.high ?? 0) + (stats?.low ?? 0)}
          icon={AlertTriangle}
          tone={(stats?.high ?? 0) + (stats?.low ?? 0) > 0 ? 'warning' : 'neutral'}
          meta={`${stats?.high ?? 0} above · ${stats?.low ?? 0} below`}
        />
      </div>

      {/* Filters Toolbar */}
      <Card className="mb-6" padding="p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 max-w-xs">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search notes, type, or value..."
              aria-label="Search glucose readings"
              className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-600/15"
            />
          </div>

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
            <select
              value={filters.type}
              onChange={(e) => setFilters((p) => ({ ...p, type: e.target.value }))}
              aria-label="Filter by reading context"
              className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-700 focus:border-primary-600 focus:outline-none"
            >
              <option value="">All types</option>
              {GLUCOSE_TYPES.map((typeOpt) => (
                <option key={typeOpt} value={typeOpt}>
                  {typeOpt}
                </option>
              ))}
            </select>
            {(filters.startDate || filters.endDate || filters.type || searchQuery) && (
              <Button
                variant="ghost"
                size="xs"
                onClick={() => {
                  setFilters({ startDate: '', endDate: '', type: '' });
                  setSearchQuery('');
                }}
              >
                Reset
              </Button>
            )}
          </div>
        </div>
      </Card>

      {/* Trend Chart */}
      <Card className="mb-6">
        <CardHeader
          title={chartView === 'all' ? 'Glucose Trend' : '7-Day Daily Averages'}
          description="Only recorded readings are plotted; missing days are not interpolated"
          action={
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
              <button
                type="button"
                onClick={() => setChartView('all')}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  chartView === 'all'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Readings
              </button>
              <button
                type="button"
                onClick={() => setChartView('weekly')}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  chartView === 'weekly'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                7-Day Avg
              </button>
            </div>
          }
        />
        {hasChartData ? (
          <div className="h-64">
            <Line data={chartView === 'all' ? lineData : weeklyData} options={chartOptions} />
          </div>
        ) : (
          <EmptyState
            icon={Droplets}
            title="No glucose data to plot"
            description="Add glucose readings or clear your filters to view your trend line."
            actionLabel="Add Reading"
            onAction={openCreateModal}
          />
        )}
      </Card>

      {/* Reading History */}
      <Card>
        <CardHeader
          title={`Reading History (${filteredReadings.length})`}
          description="Chronological log sorted by most recent reading"
        />

        {filteredReadings.length === 0 ? (
          <EmptyState
            icon={Droplets}
            title="No readings found"
            description="Adjust your search or date filters, or add a new glucose reading."
            actionLabel="Add Reading"
            onAction={openCreateModal}
          />
        ) : (
          <>
            {/* Desktop & Tablet Table */}
            <div className="hidden md:block">
              <Table>
                <TableHead>
                  <tr>
                    <TableHeader>Reading</TableHeader>
                    <TableHeader>Context</TableHeader>
                    <TableHeader>Status</TableHeader>
                    <TableHeader>Date & Time</TableHeader>
                    <TableHeader>Notes</TableHeader>
                    <TableHeader align="right">Actions</TableHeader>
                  </tr>
                </TableHead>
                <TableBody>
                  {filteredReadings.map((r) => {
                    const status = getGlucoseStatus(r.value, targetMin, targetMax);
                    return (
                      <TableRow key={r.id}>
                        <TableCell className="tabular-nums font-semibold text-slate-900">
                          {r.value} mg/dL
                        </TableCell>
                        <TableCell>{r.type}</TableCell>
                        <TableCell>
                          <Badge variant={status.variant}>{status.label}</Badge>
                        </TableCell>
                        <TableCell className="tabular-nums text-xs text-slate-500">
                          {formatDateTime(r.timestamp)}
                        </TableCell>
                        <TableCell className="max-w-xs truncate text-xs text-slate-500">
                          {r.notes || '—'}
                        </TableCell>
                        <TableCell align="right">
                          <div className="inline-flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="xs"
                              onClick={() => openEditModal(r)}
                              aria-label="Edit reading"
                              icon={Edit3}
                            />
                            <Button
                              variant="ghost"
                              size="xs"
                              onClick={() => setDeleteTarget(r)}
                              aria-label="Delete reading"
                              icon={Trash2}
                              className="text-slate-500 hover:bg-red-50 hover:text-red-600"
                            />
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>

            {/* Mobile Card List */}
            <div className="space-y-3 md:hidden">
              {filteredReadings.map((r) => {
                const status = getGlucoseStatus(r.value, targetMin, targetMax);
                return (
                  <div
                    key={r.id}
                    className="rounded-lg border border-slate-200/90 bg-white p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="tabular-nums text-base font-semibold text-slate-900">
                          {r.value} mg/dL
                        </p>
                        <p className="text-xs text-slate-500">{r.type}</p>
                      </div>
                      <Badge variant={status.variant}>{status.label}</Badge>
                    </div>
                    <p className="mt-2 text-xs tabular-nums text-slate-500">
                      {formatDateTime(r.timestamp)}
                    </p>
                    {r.notes && <p className="mt-1.5 text-xs text-slate-600">{r.notes}</p>}
                    <div className="mt-3 flex justify-end gap-2 border-t border-slate-100 pt-2.5">
                      <Button variant="secondary" size="xs" icon={Edit3} onClick={() => openEditModal(r)}>
                        Edit
                      </Button>
                      <Button
                        variant="danger-subtle"
                        size="xs"
                        icon={Trash2}
                        onClick={() => setDeleteTarget(r)}
                      >
                        Delete
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </Card>

      {/* Add / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => {
          if (!submitting) setModalOpen(false);
        }}
        closeDisabled={submitting}
        title={editingId ? 'Edit Glucose Reading' : 'Add Glucose Reading'}
        description="Enter your blood glucose value, meal timing context, and optional notes."
        footer={
          <>
            <Button
              variant="secondary"
              disabled={submitting}
              onClick={() => setModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" form="glucose-form" loading={submitting}>
              {editingId ? 'Save changes' : 'Save reading'}
            </Button>
          </>
        }
      >
        <form id="glucose-form" onSubmit={handleSubmit} noValidate className="space-y-4">
          {formError && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
            >
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Glucose value (mg/dL)"
              type="number"
              required
              min="20"
              max="600"
              placeholder="e.g., 118"
              value={form.value}
              onChange={(e) => {
                setForm((p) => ({ ...p, value: e.target.value }));
                if (fieldErrors.value) setFieldErrors((p) => ({ ...p, value: '' }));
              }}
              error={fieldErrors.value}
            />

            <Select
              label="Reading context"
              required
              value={form.type}
              onChange={(e) => setForm((p) => ({ ...p, type: e.target.value }))}
            >
              {GLUCOSE_TYPES.map((typeOpt) => (
                <option key={typeOpt} value={typeOpt}>
                  {typeOpt}
                </option>
              ))}
            </Select>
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
            placeholder="e.g., Fasting morning check, post-walk reading..."
            value={form.notes}
            onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
          />
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Glucose Reading"
        message={
          deleteTarget
            ? `Delete the ${deleteTarget.value} mg/dL (${deleteTarget.type}) reading recorded on ${formatDateTime(
                deleteTarget.timestamp
              )}?`
            : ''
        }
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </DashboardLayout>
  );
}
