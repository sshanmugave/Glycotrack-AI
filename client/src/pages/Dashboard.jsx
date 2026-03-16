// ============================================
// GlycoTrack AI - Dashboard Page
// Main overview with stats, charts, quick actions
// ============================================

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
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
  Target,
  Activity,
  Pill,
  TrendingUp,
  Plus,
  ArrowUp,
  ArrowDown,
  AlertTriangle,
} from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import LoadingSpinner from '../components/LoadingSpinner';
import { useAuth } from '../context/AuthContext';
import { glucoseService } from '../services/glucoseService';
import { medicationService } from '../services/medicationService';
import { activityService } from '../services/activityService';
import { insightsService } from '../services/insightsService';
import { t, formatTime, formatDate, getGlucoseStatus } from '../utils/helpers';
import { notesService } from '../services/notesService';
import toast from 'react-hot-toast';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler);

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const lang = user?.language || 'en';
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [recentReadings, setRecentReadings] = useState([]);
  const [adherence, setAdherence] = useState(null);
  const [activityStats, setActivityStats] = useState(null);
  const [insights, setInsights] = useState([]);
  const [doctorNotes, setDoctorNotes] = useState([]);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [statsRes, glucoseRes, adherenceRes, activityRes, insightsRes] = await Promise.all([
        glucoseService.getStats(),
        glucoseService.getAll(),
        medicationService.getAdherence(),
        activityService.getWeeklyStats(),
        insightsService.getInsights(),
      ]);
      setStats(statsRes.data);
      setRecentReadings(glucoseRes.data.slice(0, 20));
      setAdherence(adherenceRes.data);
      setActivityStats(activityRes.data);
      setInsights(insightsRes.data.insights?.slice(0, 3) || []);

      // Load doctor notes for patient
      try {
        const notesRes = await notesService.getPatientNotes(user.id);
        setDoctorNotes(notesRes.data.slice(0, 3));
      } catch (e) {
        // Doctor notes may not exist yet, ignore
      }
    } catch (err) {
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  // Latest glucose reading
  const latestGlucose = recentReadings[0];
  const glucoseStatus = latestGlucose
    ? getGlucoseStatus(latestGlucose.value, stats?.targetMin, stats?.targetMax)
    : null;

  // Chart data — last 10 readings reversed for chronological order
  const chartReadings = [...recentReadings].reverse().slice(-10);
  const chartData = {
    labels: chartReadings.map((r) => formatTime(r.timestamp)),
    datasets: [
      {
        label: 'Glucose (mg/dL)',
        data: chartReadings.map((r) => r.value),
        borderColor: '#0ea5e9',
        backgroundColor: 'rgba(14, 165, 233, 0.1)',
        fill: true,
        tension: 0.4,
        pointRadius: 4,
        pointBackgroundColor: chartReadings.map((r) => {
          if (r.value > (stats?.targetMax || 180)) return '#ef4444';
          if (r.value < (stats?.targetMin || 70)) return '#ef4444';
          return '#22c55e';
        }),
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: '#1e293b',
        titleFont: { size: 12 },
        bodyFont: { size: 13 },
        cornerRadius: 8,
        padding: 10,
      },
    },
    scales: {
      y: {
        min: 40,
        max: 300,
        grid: { color: 'rgba(0,0,0,0.04)' },
        ticks: { font: { size: 11 }, color: '#94a3b8' },
      },
      x: {
        grid: { display: false },
        ticks: { font: { size: 11 }, color: '#94a3b8' },
      },
    },
  };

  // Quick action buttons
  const quickActions = [
    { label: t('logGlucose', lang), icon: Droplets, path: '/glucose', color: 'bg-blue-500' },
    { label: t('logMeal', lang), icon: Plus, path: '/meals', color: 'bg-green-500' },
    { label: t('logMedication', lang), icon: Pill, path: '/medications', color: 'bg-purple-500' },
    { label: t('logActivity', lang), icon: Activity, path: '/activity', color: 'bg-orange-500' },
  ];

  if (loading) {
    return (
      <DashboardLayout title={t('dashboard', lang)}>
        <LoadingSpinner text="Loading dashboard..." />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title={`${t('welcome', lang)}, ${user?.name?.split(' ')[0]}`}>
      {/* Stats Cards */}
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-5">
        {/* Today's Glucose */}
        <div className="card-hover rounded-2xl bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <div className="rounded-xl bg-blue-50 p-2">
              <Droplets className="h-5 w-5 text-blue-600" />
            </div>
            {glucoseStatus && (
              <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${glucoseStatus.bg} ${glucoseStatus.color}`}>
                {glucoseStatus.label}
              </span>
            )}
          </div>
          <p className="text-2xl font-bold text-gray-900">
            {latestGlucose ? `${latestGlucose.value}` : '--'}
            <span className="ml-1 text-sm font-normal text-gray-500">mg/dL</span>
          </p>
          <p className="mt-1 text-xs text-gray-500">{t('todayGlucose', lang)}</p>
        </div>

        {/* Time in Range */}
        <div className="card-hover rounded-2xl bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <div className="rounded-xl bg-green-50 p-2">
              <Target className="h-5 w-5 text-green-600" />
            </div>
            <span className={`text-xs font-medium ${(stats?.timeInRange || 0) >= 70 ? 'text-green-600' : (stats?.timeInRange || 0) >= 50 ? 'text-yellow-600' : 'text-red-600'}`}>
              {(stats?.timeInRange || 0) >= 70 ? <ArrowUp className="inline h-3 w-3" /> : <ArrowDown className="inline h-3 w-3" />}
            </span>
          </div>
          <p className="text-2xl font-bold text-gray-900">
            {stats?.timeInRange || 0}
            <span className="ml-1 text-sm font-normal text-gray-500">%</span>
          </p>
          <p className="mt-1 text-xs text-gray-500">{t('timeInRange', lang)}</p>
        </div>

        {/* HbA1c Estimate */}
        <div className="card-hover rounded-2xl bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <div className="rounded-xl bg-purple-50 p-2">
              <TrendingUp className="h-5 w-5 text-purple-600" />
            </div>
          </div>
          <p className="text-2xl font-bold text-gray-900">
            {stats?.hba1cEstimate || '--'}
            <span className="ml-1 text-sm font-normal text-gray-500">%</span>
          </p>
          <p className="mt-1 text-xs text-gray-500">{t('hba1cEstimate', lang)}</p>
        </div>

        {/* Medication Adherence */}
        <div className="card-hover rounded-2xl bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <div className="rounded-xl bg-amber-50 p-2">
              <Pill className="h-5 w-5 text-amber-600" />
            </div>
          </div>
          <p className="text-2xl font-bold text-gray-900">
            {adherence?.adherencePercent || 0}
            <span className="ml-1 text-sm font-normal text-gray-500">%</span>
          </p>
          <p className="mt-1 text-xs text-gray-500">{t('medAdherence', lang)}</p>
        </div>

        {/* Activity Minutes */}
        <div className="card-hover col-span-2 rounded-2xl bg-white p-5 shadow-sm lg:col-span-1">
          <div className="mb-3 flex items-center justify-between">
            <div className="rounded-xl bg-orange-50 p-2">
              <Activity className="h-5 w-5 text-orange-600" />
            </div>
          </div>
          <p className="text-2xl font-bold text-gray-900">
            {activityStats?.totalMinutes || 0}
            <span className="ml-1 text-sm font-normal text-gray-500">min</span>
          </p>
          <p className="mt-1 text-xs text-gray-500">{t('activityMin', lang)}</p>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="mb-6">
        <h3 className="mb-3 text-sm font-semibold text-gray-600">Quick Actions</h3>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {quickActions.map((action) => (
            <button
              key={action.path}
              onClick={() => navigate(action.path)}
              className="card-hover flex items-center gap-3 rounded-2xl bg-white p-4 shadow-sm"
            >
              <div className={`rounded-xl p-2.5 ${action.color}`}>
                <action.icon className="h-5 w-5 text-white" />
              </div>
              <span className="text-sm font-medium text-gray-700">{action.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Charts and Insights Grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Glucose Trend Chart */}
        <div className="rounded-2xl bg-white p-5 shadow-sm lg:col-span-2">
          <h3 className="mb-4 text-base font-semibold text-gray-900">Glucose Trend</h3>
          <div className="h-64">
            {chartReadings.length > 0 ? (
              <Line data={chartData} options={chartOptions} />
            ) : (
              <div className="flex h-full items-center justify-center text-gray-400">
                No glucose data available
              </div>
            )}
          </div>
          {/* Target range indicator */}
          <div className="mt-3 flex items-center gap-4 text-xs text-gray-500">
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-green-500" />
              In Range ({stats?.targetMin}–{stats?.targetMax} mg/dL)
            </span>
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-red-500" />
              Out of Range
            </span>
          </div>
        </div>

        {/* AI Insights */}
        <div className="rounded-2xl bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-base font-semibold text-gray-900">AI Insights</h3>
            <button
              onClick={() => navigate('/insights')}
              className="text-xs font-medium text-primary-600 hover:text-primary-700"
            >
              View All
            </button>
          </div>
          <div className="space-y-3">
            {insights.length > 0 ? (
              insights.map((insight) => (
                <div
                  key={insight.id}
                  className={`rounded-xl border p-3 ${
                    insight.type === 'danger'
                      ? 'border-red-200 bg-red-50'
                      : insight.type === 'warning'
                      ? 'border-yellow-200 bg-yellow-50'
                      : insight.type === 'success'
                      ? 'border-green-200 bg-green-50'
                      : 'border-blue-200 bg-blue-50'
                  }`}
                >
                  <div className="flex items-start gap-2">
                    <AlertTriangle
                      className={`mt-0.5 h-4 w-4 flex-shrink-0 ${
                        insight.type === 'danger'
                          ? 'text-red-600'
                          : insight.type === 'warning'
                          ? 'text-yellow-600'
                          : insight.type === 'success'
                          ? 'text-green-600'
                          : 'text-blue-600'
                      }`}
                    />
                    <div>
                      <p className="text-sm font-medium text-gray-900">{insight.title}</p>
                      <p className="mt-0.5 text-xs text-gray-600">{insight.suggestion}</p>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-sm text-gray-400">No insights yet. Keep logging data!</p>
            )}
          </div>
        </div>
      </div>

      {/* Doctor Notes Section */}
      {doctorNotes.length > 0 && (
        <div className="mt-6 rounded-2xl bg-white p-5 shadow-sm">
          <h3 className="mb-4 text-base font-semibold text-gray-900 flex items-center gap-2">
            <Pill className="h-4 w-4 text-healthcare" />
            Notes from Your Doctor
          </h3>
          <div className="space-y-3">
            {doctorNotes.map((note) => (
              <div key={note.id} className="rounded-xl bg-blue-50 border border-blue-100 p-3">
                <p className="text-sm text-gray-800">{note.note}</p>
                <p className="mt-1.5 text-xs text-gray-500">
                  {note.doctorName} &middot; {formatDate(note.createdAt)}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
