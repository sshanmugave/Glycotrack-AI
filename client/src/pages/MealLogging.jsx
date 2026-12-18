// ============================================
// GlycoTrack AI - Meal Tracking Page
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
import {
  UtensilsCrossed,
  Plus,
  Trash2,
  Edit3,
  Sparkles,
  Upload,
  X,
  Hash,
  TrendingUp,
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
  PageHeader,
  PageSkeleton,
} from '../components/ui';
import { mealService } from '../services/mealService';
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

const MEAL_TYPES = ['Breakfast', 'Lunch', 'Dinner', 'Snack'];

function createDefaultForm() {
  const now = new Date();
  return {
    mealType: 'Breakfast',
    name: '',
    carbs: '',
    date: toLocalDateString(now),
    time: toLocalTimeString(now),
    notes: '',
    image: null,
  };
}

export default function MealLogging() {
  const [meals, setMeals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({ startDate: '', endDate: '', mealType: '' });

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(createDefaultForm);
  const [imagePreview, setImagePreview] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [aiEstimating, setAiEstimating] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchMeals = useCallback(async () => {
    setError('');
    setLoading(true);
    try {
      const params = {};
      if (filters.startDate) params.startDate = filters.startDate;
      if (filters.endDate) params.endDate = filters.endDate;
      if (filters.mealType) params.mealType = filters.mealType;

      const { data } = await mealService.getAll(params);
      setMeals(data || []);
    } catch (err) {
      const msg = extractErrorMessage(err, 'Failed to load meal history.');
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [filters.startDate, filters.endDate, filters.mealType]);

  useEffect(() => {
    fetchMeals();
  }, [fetchMeals]);

  const openCreateModal = () => {
    setEditingId(null);
    setForm(createDefaultForm());
    setImagePreview(null);
    setFieldErrors({});
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (meal) => {
    const dt = new Date(meal.timestamp);
    setEditingId(meal.id);
    setForm({
      mealType: meal.mealType || 'Snack',
      name: meal.name || '',
      carbs: String(meal.carbs ?? ''),
      date: toLocalDateString(dt),
      time: toLocalTimeString(dt),
      notes: meal.notes || '',
      image: meal.image || null,
    });
    setImagePreview(meal.image && meal.image.startsWith('data:') ? meal.image : null);
    setFieldErrors({});
    setFormError('');
    setModalOpen(true);
  };

  const validateForm = () => {
    const errs = {};
    if (!form.name.trim()) errs.name = 'Food description is required.';
    const carbsNum = Number(form.carbs);
    if (form.carbs === '' || Number.isNaN(carbsNum) || carbsNum < 0 || carbsNum > 500) {
      errs.carbs = 'Enter carbohydrates between 0 and 500g.';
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
        mealType: form.mealType,
        name: form.name.trim(),
        carbs: Number(form.carbs),
        timestamp: combineLocalDateAndTime(form.date, form.time),
        notes: form.notes.trim(),
        image: form.image || null,
      };

      if (editingId) {
        await mealService.update(editingId, payload);
        toast.success('Meal updated.');
      } else {
        await mealService.add(payload);
        toast.success('Meal logged.');
      }

      setModalOpen(false);
      setEditingId(null);
      fetchMeals();
    } catch (err) {
      const msg = extractErrorMessage(err, 'Failed to save meal.');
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
      await mealService.remove(deleteTarget.id);
      toast.success('Meal deleted.');
      setDeleteTarget(null);
      fetchMeals();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to delete meal.'));
    } finally {
      setDeleting(false);
    }
  };

  const handleCarbReference = async () => {
    if (!form.name.trim()) {
      setFieldErrors((p) => ({ ...p, name: 'Enter a food description first.' }));
      return;
    }
    setAiEstimating(true);
    try {
      const { data } = await mealService.estimateCarbs(form.name.trim());
      setForm((prev) => ({ ...prev, carbs: String(data.estimatedCarbs) }));
      setFieldErrors((p) => ({ ...p, carbs: '' }));
      toast.success(data.message);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Reference lookup failed.'));
    } finally {
      setAiEstimating(false);
    }
  };

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1024 * 1024) {
      toast.error('Image must be smaller than 1 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      setImagePreview(reader.result);
      setForm((prev) => ({ ...prev, image: reader.result }));
    };
    reader.readAsDataURL(file);
  };

  const totalCarbs = meals.reduce((sum, m) => sum + (m.carbs || 0), 0);
  const avgCarbs = meals.length > 0 ? Math.round(totalCarbs / meals.length) : 0;

  const last7 = getLastNDays(7);
  const dailyCarbs = last7.map((day) => {
    const dayMeals = meals.filter((m) => toLocalDateString(new Date(m.timestamp)) === day);
    return dayMeals.reduce((s, m) => s + m.carbs, 0);
  });

  const hasChartData = dailyCarbs.some((val) => val > 0);
  const chartData = {
    labels: last7.map((d) => getDayName(d)),
    datasets: [
      {
        label: 'Carbohydrates',
        data: dailyCarbs,
        backgroundColor: CHART_COLORS.mintBar,
        borderColor: CHART_COLORS.mint,
        borderWidth: 1,
        borderRadius: 6,
      },
    ],
  };

  const chartOptions = createBaseChartOptions({
    beginAtZero: true,
    yTitle: 'grams',
    unit: 'g',
  });

  if (loading) {
    return (
      <DashboardLayout title="Meal Tracking">
        <PageSkeleton cards={3} showChart />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Meal Tracking">
      <PageHeader
        title="Meal Tracking"
        description="Log meals, meal timing, carbohydrate estimates, and preparation notes."
        actions={
          <Button icon={Plus} onClick={openCreateModal}>
            Add Meal
          </Button>
        }
      />

      {error && <ErrorBanner message={error} onRetry={fetchMeals} />}

      {/* Meal Summary */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Meals Logged" value={meals.length} icon={Hash} tone="neutral" meta="In active view" />
        <StatCard
          label="Average Carbs / Meal"
          value={avgCarbs}
          unit="g"
          icon={TrendingUp}
          tone="teal"
          meta="Across recorded entries"
        />
        <StatCard
          label="Total Recorded Carbs"
          value={totalCarbs}
          unit="g"
          icon={UtensilsCrossed}
          tone="mint"
          meta="Sum of logged meals"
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
          <select
            value={filters.mealType}
            onChange={(e) => setFilters((p) => ({ ...p, mealType: e.target.value }))}
            aria-label="Filter by meal type"
            className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-700 focus:border-primary-600 focus:outline-none"
          >
            <option value="">All meal types</option>
            {MEAL_TYPES.map((mt) => (
              <option key={mt} value={mt}>
                {mt}
              </option>
            ))}
          </select>
          {(filters.startDate || filters.endDate || filters.mealType) && (
            <Button
              variant="ghost"
              size="xs"
              onClick={() => setFilters({ startDate: '', endDate: '', mealType: '' })}
            >
              Reset
            </Button>
          )}
        </div>
      </Card>

      {/* 7-Day Carb Intake Chart */}
      <Card className="mb-6">
        <CardHeader
          title="7-Day Carbohydrate Intake"
          description="Daily carbohydrate totals across the past 7 days"
        />
        {hasChartData ? (
          <div className="h-56">
            <Bar data={chartData} options={chartOptions} />
          </div>
        ) : (
          <EmptyState
            icon={UtensilsCrossed}
            title="No carbohydrate chart data"
            description="Log meals over the last 7 days to display daily carbohydrate totals."
          />
        )}
      </Card>

      {/* Meal History */}
      <Card>
        <CardHeader title={`Meal History (${meals.length})`} />
        {meals.length === 0 ? (
          <EmptyState
            icon={UtensilsCrossed}
            title="No meals recorded"
            description="Add your first meal entry to track meal types and carbohydrate intake."
            actionLabel="Add Meal"
            onAction={openCreateModal}
          />
        ) : (
          <div className="divide-y divide-slate-100">
            {meals.map((meal) => (
              <div
                key={meal.id}
                className="flex flex-col gap-3 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  {meal.image && meal.image.startsWith('data:') ? (
                    <img
                      src={meal.image}
                      alt={meal.name}
                      className="h-11 w-11 shrink-0 rounded-lg border border-slate-200 object-cover"
                    />
                  ) : (
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-mint-50 text-primary-700">
                      <UtensilsCrossed className="h-4 w-4" aria-hidden="true" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-medium text-slate-900">{meal.name}</p>
                      <Badge variant="neutral">{meal.mealType || 'Snack'}</Badge>
                    </div>
                    <p className="mt-0.5 text-xs tabular-nums text-slate-500">
                      {formatDateTime(meal.timestamp)}
                    </p>
                    {meal.notes && <p className="mt-1 text-xs text-slate-600">{meal.notes}</p>}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 sm:justify-end">
                  <Badge variant="teal" className="tabular-nums">
                    {meal.carbs}g carbs
                  </Badge>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="xs"
                      onClick={() => openEditModal(meal)}
                      aria-label="Edit meal"
                      icon={Edit3}
                    />
                    <Button
                      variant="ghost"
                      size="xs"
                      onClick={() => setDeleteTarget(meal)}
                      aria-label="Delete meal"
                      icon={Trash2}
                      className="text-slate-500 hover:bg-red-50 hover:text-red-600"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Add / Edit Meal Modal */}
      <Modal
        open={modalOpen}
        onClose={() => {
          if (!submitting) setModalOpen(false);
        }}
        closeDisabled={submitting}
        title={editingId ? 'Edit Meal Record' : 'Add Meal Record'}
        description="Specify the meal type, food description, carbohydrate amount, and timing."
        footer={
          <>
            <Button variant="secondary" disabled={submitting} onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="meal-form" loading={submitting}>
              {editingId ? 'Save changes' : 'Save meal'}
            </Button>
          </>
        }
      >
        <form id="meal-form" onSubmit={handleSubmit} noValidate className="space-y-4">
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
              label="Meal type"
              required
              value={form.mealType}
              onChange={(e) => setForm((p) => ({ ...p, mealType: e.target.value }))}
            >
              {MEAL_TYPES.map((mt) => (
                <option key={mt} value={mt}>
                  {mt}
                </option>
              ))}
            </Select>

            <Input
              label="Food description"
              required
              placeholder="e.g., 2 Idli with Sambar"
              value={form.name}
              onChange={(e) => {
                setForm((p) => ({ ...p, name: e.target.value }));
                if (fieldErrors.name) setFieldErrors((p) => ({ ...p, name: '' }));
              }}
              error={fieldErrors.name}
            />
          </div>

          <div className="flex items-end gap-2">
            <Input
              label="Carbohydrates (g)"
              type="number"
              required
              min="0"
              max="500"
              placeholder="e.g., 40"
              className="flex-1"
              value={form.carbs}
              onChange={(e) => {
                setForm((p) => ({ ...p, carbs: e.target.value }));
                if (fieldErrors.carbs) setFieldErrors((p) => ({ ...p, carbs: '' }));
              }}
              error={fieldErrors.carbs}
            />
            <Button
              variant="mint"
              size="lg"
              icon={Sparkles}
              loading={aiEstimating}
              onClick={handleCarbReference}
              className={fieldErrors.carbs ? 'mb-5' : ''}
            >
              {aiEstimating ? 'Checking...' : 'Ref Carbs'}
            </Button>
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
            placeholder="Portion size or preparation details..."
            value={form.notes}
            onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
          />

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700">
              Meal photo (optional)
            </label>
            <div className="flex items-center gap-3">
              <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50/70 px-3.5 text-xs font-medium text-slate-600 hover:border-primary-500 hover:bg-primary-50/50 hover:text-primary-700">
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                Upload photo
                <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
              </label>
              {imagePreview && (
                <div className="relative">
                  <img
                    src={imagePreview}
                    alt="Meal preview"
                    className="h-12 w-12 rounded-lg border border-slate-200 object-cover"
                  />
                  <button
                    type="button"
                    aria-label="Remove meal image"
                    onClick={() => {
                      setImagePreview(null);
                      setForm((prev) => ({ ...prev, image: null }));
                    }}
                    className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-white"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Meal Record"
        message={deleteTarget ? `Delete meal "${deleteTarget.name}"?` : ''}
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </DashboardLayout>
  );
}
