// ============================================
// GlycoTrack AI - AI Insights Page
// ============================================

import React, { useState, useEffect } from 'react';
import {
  Brain,
  AlertTriangle,
  AlertCircle,
  TrendingUp,
  CheckCircle,
  Info,
  Activity,
  Pill,
  UtensilsCrossed,
  Droplets,
} from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import LoadingSpinner from '../components/LoadingSpinner';
import { insightsService } from '../services/insightsService';
import toast from 'react-hot-toast';

const iconMap = {
  'alert-triangle': AlertTriangle,
  'alert-circle': AlertCircle,
  'trending-up': TrendingUp,
  'check-circle': CheckCircle,
  activity: Activity,
  clock: Pill,
  utensils: UtensilsCrossed,
  stethoscope: Info,
};

const typeStyles = {
  danger: {
    bg: 'bg-red-50',
    border: 'border-red-200',
    icon: 'text-red-600',
    badge: 'bg-red-100 text-red-700',
  },
  warning: {
    bg: 'bg-yellow-50',
    border: 'border-yellow-200',
    icon: 'text-yellow-600',
    badge: 'bg-yellow-100 text-yellow-700',
  },
  success: {
    bg: 'bg-green-50',
    border: 'border-green-200',
    icon: 'text-green-600',
    badge: 'bg-green-100 text-green-700',
  },
  info: {
    bg: 'bg-blue-50',
    border: 'border-blue-200',
    icon: 'text-blue-600',
    badge: 'bg-blue-100 text-blue-700',
  },
};

export default function AIInsights() {
  const [insights, setInsights] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchInsights();
  }, []);

  const fetchInsights = async () => {
    try {
      const { data } = await insightsService.getInsights();
      setInsights(data.insights || []);
      setSummary(data.weeklySummary || null);
    } catch (err) {
      toast.error('Failed to load insights');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout title="AI Insights">
        <LoadingSpinner />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="AI Insights">
      {/* AI Header */}
      <div className="mb-6 rounded-2xl gradient-primary p-6 text-white shadow-lg">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-white/20 p-3 backdrop-blur-sm">
            <Brain className="h-6 w-6" />
          </div>
          <div>
            <h3 className="text-xl font-bold">AI-Powered Health Insights</h3>
            <p className="text-sm text-blue-100">
              Based on your last 7 days of data, here's what our AI found.
            </p>
          </div>
        </div>
      </div>

      {/* Weekly Summary Cards */}
      {summary && (
        <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-5">
          <div className="rounded-2xl bg-white p-4 shadow-sm">
            <div className="mb-1 flex items-center gap-2">
              <Droplets className="h-4 w-4 text-blue-600" />
              <span className="text-xs text-gray-500">Avg Glucose</span>
            </div>
            <p className="text-xl font-bold text-gray-900">{summary.avgGlucose} <span className="text-xs text-gray-400">mg/dL</span></p>
          </div>
          <div className="rounded-2xl bg-white p-4 shadow-sm">
            <div className="mb-1 flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-red-500" />
              <span className="text-xs text-gray-500">High Readings</span>
            </div>
            <p className="text-xl font-bold text-red-600">{summary.highCount}</p>
          </div>
          <div className="rounded-2xl bg-white p-4 shadow-sm">
            <div className="mb-1 flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-yellow-500" />
              <span className="text-xs text-gray-500">Low Readings</span>
            </div>
            <p className="text-xl font-bold text-yellow-600">{summary.lowCount}</p>
          </div>
          <div className="rounded-2xl bg-white p-4 shadow-sm">
            <div className="mb-1 flex items-center gap-2">
              <Pill className="h-4 w-4 text-purple-600" />
              <span className="text-xs text-gray-500">Med Adherence</span>
            </div>
            <p className="text-xl font-bold text-purple-600">{summary.medicationAdherence}%</p>
          </div>
          <div className="col-span-2 rounded-2xl bg-white p-4 shadow-sm lg:col-span-1">
            <div className="mb-1 flex items-center gap-2">
              <Activity className="h-4 w-4 text-orange-600" />
              <span className="text-xs text-gray-500">Activity</span>
            </div>
            <p className="text-xl font-bold text-orange-600">{summary.totalActivityMinutes} <span className="text-xs text-gray-400">min</span></p>
          </div>
        </div>
      )}

      {/* Insights List */}
      <div className="space-y-4">
        {insights.length === 0 ? (
          <div className="rounded-2xl bg-white p-8 text-center shadow-sm">
            <Brain className="mx-auto mb-3 h-12 w-12 text-gray-300" />
            <p className="text-gray-500">No insights available yet. Keep logging your data!</p>
          </div>
        ) : (
          insights.map((insight) => {
            const style = typeStyles[insight.type] || typeStyles.info;
            const IconComponent = iconMap[insight.icon] || Info;
            return (
              <div
                key={insight.id}
                className={`card-hover rounded-2xl border ${style.border} ${style.bg} p-5 shadow-sm`}
              >
                <div className="flex items-start gap-4">
                  <div className={`rounded-xl bg-white p-2.5 shadow-sm ${style.icon}`}>
                    <IconComponent className="h-5 w-5" />
                  </div>
                  <div className="flex-1">
                    <div className="mb-1 flex items-center gap-2">
                      <h4 className="font-semibold text-gray-900">{insight.title}</h4>
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${style.badge}`}>
                        {insight.priority}
                      </span>
                    </div>
                    <p className="mb-3 text-sm text-gray-700">{insight.message}</p>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-medium text-gray-500">Suggestion:</span>
                      <span className="rounded-lg bg-white px-3 py-1 text-xs font-medium text-gray-700 shadow-sm">
                        💡 {insight.suggestion}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </DashboardLayout>
  );
}
