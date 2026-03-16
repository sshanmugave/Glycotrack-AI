// ============================================
// GlycoTrack AI - Meal Logging Page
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
import { UtensilsCrossed, Plus, Trash2, Sparkles, Upload, X } from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import LoadingSpinner from '../components/LoadingSpinner';
import { mealService } from '../services/mealService';
import { formatDateTime, getLastNDays, getDayName } from '../utils/helpers';
import toast from 'react-hot-toast';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

export default function MealLogging() {
  const [meals, setMeals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: '', carbs: '', image: null });
  const [imagePreview, setImagePreview] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [aiEstimating, setAiEstimating] = useState(false);

  useEffect(() => {
    fetchMeals();
  }, []);

  const fetchMeals = async () => {
    try {
      const { data } = await mealService.getAll();
      setMeals(data);
    } catch (err) {
      toast.error('Failed to load meals');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.carbs) {
      toast.error('Please enter carb amount');
      return;
    }
    setSubmitting(true);
    try {
      await mealService.add({ name: form.name, carbs: Number(form.carbs) });
      toast.success('Meal logged!');
      setForm({ name: '', carbs: '', image: null });
      setImagePreview(null);
      setShowForm(false);
      fetchMeals();
    } catch (err) {
      toast.error('Failed to log meal');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await mealService.remove(id);
      toast.success('Meal deleted');
      fetchMeals();
    } catch (err) {
      toast.error('Failed to delete');
    }
  };

  const handleAiEstimate = async () => {
    if (!form.name) {
      toast.error('Enter a meal name for AI estimation');
      return;
    }
    setAiEstimating(true);
    try {
      const { data } = await mealService.estimateCarbs(form.name);
      setForm({ ...form, carbs: String(data.estimatedCarbs) });
      toast.success(data.message);
    } catch (err) {
      toast.error('AI estimation failed');
    } finally {
      setAiEstimating(false);
    }
  };

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setImagePreview(reader.result);
      reader.readAsDataURL(file);
      setForm({ ...form, image: file.name });
    }
  };

  // Chart: daily carbs over last 7 days
  const last7 = getLastNDays(7);
  const dailyCarbs = last7.map((day) => {
    const dayMeals = meals.filter((m) => m.timestamp.startsWith(day));
    return dayMeals.reduce((s, m) => s + m.carbs, 0);
  });

  const chartData = {
    labels: last7.map((d) => getDayName(d)),
    datasets: [
      {
        label: 'Carbs (g)',
        data: dailyCarbs,
        backgroundColor: 'rgba(16, 185, 129, 0.7)',
        borderColor: '#10b981',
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

  if (loading) {
    return (
      <DashboardLayout title="Meal Logging">
        <LoadingSpinner />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Meal Logging">
      {/* Add Meal Button */}
      <div className="mb-6">
        <button
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 rounded-xl bg-green-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-green-200 transition-all hover:bg-green-700"
        >
          <Plus className="h-4 w-4" />
          Log Meal
        </button>

        {showForm && (
          <form onSubmit={handleSubmit} className="mt-4 animate-slide-up rounded-2xl bg-white p-5 shadow-sm">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">Meal Name</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none focus:border-primary-500 focus:bg-white focus:ring-2 focus:ring-primary-100"
                  placeholder="e.g., Rice, Dosa, Chapati"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">Carbs (g)</label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    value={form.carbs}
                    onChange={(e) => setForm({ ...form, carbs: e.target.value })}
                    className="flex-1 rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none focus:border-primary-500 focus:bg-white focus:ring-2 focus:ring-primary-100"
                    placeholder="e.g., 45"
                    min="0"
                  />
                  <button
                    type="button"
                    onClick={handleAiEstimate}
                    disabled={aiEstimating}
                    className="flex items-center gap-1.5 rounded-xl bg-purple-100 px-4 py-3 text-sm font-medium text-purple-700 transition-all hover:bg-purple-200 disabled:opacity-60"
                  >
                    <Sparkles className="h-4 w-4" />
                    {aiEstimating ? 'Estimating...' : 'AI Estimate'}
                  </button>
                </div>
              </div>
            </div>

            {/* Image Upload */}
            <div className="mt-4">
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                Meal Image (optional)
              </label>
              <div className="flex items-center gap-4">
                <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-gray-300 px-4 py-3 text-sm text-gray-500 transition-all hover:border-primary-400 hover:bg-primary-50">
                  <Upload className="h-4 w-4" />
                  Upload Photo
                  <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                </label>
                {imagePreview && (
                  <div className="relative">
                    <img src={imagePreview} alt="meal" className="h-16 w-16 rounded-xl object-cover" />
                    <button
                      type="button"
                      onClick={() => {
                        setImagePreview(null);
                        setForm({ ...form, image: null });
                      }}
                      className="absolute -right-1 -top-1 rounded-full bg-red-500 p-0.5 text-white"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                )}
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-4 w-full rounded-xl bg-green-600 py-3 text-sm font-semibold text-white transition-all hover:bg-green-700 disabled:opacity-60 sm:w-auto sm:px-8"
            >
              {submitting ? 'Saving...' : 'Save Meal'}
            </button>
          </form>
        )}
      </div>

      {/* Carb Trend Chart */}
      <div className="mb-6 rounded-2xl bg-white p-5 shadow-sm">
        <h3 className="mb-4 text-base font-semibold text-gray-900">Weekly Carb Intake</h3>
        <div className="h-56">
          <Bar data={chartData} options={chartOptions} />
        </div>
      </div>

      {/* Meal Log */}
      <div className="rounded-2xl bg-white p-5 shadow-sm">
        <h3 className="mb-4 text-base font-semibold text-gray-900">Meal Log</h3>
        <div className="space-y-3">
          {meals.slice(0, 15).map((meal) => (
            <div
              key={meal.id}
              className="group flex items-center justify-between rounded-xl border border-gray-100 p-4 transition-all hover:bg-gray-50"
            >
              <div className="flex items-center gap-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-50">
                  <UtensilsCrossed className="h-5 w-5 text-green-600" />
                </div>
                <div>
                  <p className="font-medium text-gray-900">{meal.name}</p>
                  <p className="text-xs text-gray-500">{formatDateTime(meal.timestamp)}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="rounded-lg bg-green-50 px-3 py-1 text-sm font-semibold text-green-700">
                  {meal.carbs}g carbs
                </span>
                <button
                  onClick={() => handleDelete(meal.id)}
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
