// ============================================
// GlycoTrack AI - Educational Insights Page
// ============================================

import React, { useState, useEffect, useCallback } from 'react';
import {
  Sparkles,
  AlertTriangle,
  AlertCircle,
  TrendingUp,
  CheckCircle2,
  Info,
  Activity,
  Pill,
  UtensilsCrossed,
  Droplets,
} from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import ErrorBanner from '../components/ErrorBanner';
import EmptyState from '../components/EmptyState';
import EducationalDisclaimer from '../components/EducationalDisclaimer';
import { Card, StatCard, Badge, PageHeader, PageSkeleton } from '../components/ui';
import { insightsService } from '../services/insightsService';
import { extractErrorMessage } from '../utils/helpers';
import toast from 'react-hot-toast';

const ICON_MAP = {
  'alert-triangle': AlertTriangle,
  'alert-circle': AlertCircle,
  'trending-up': TrendingUp,
  'check-circle': CheckCircle2,
  activity: Activity,
  clock: Pill,
  utensils: UtensilsCrossed,
  stethoscope: Info,
};

const PRIORITY_BADGE = {
  high: 'danger',
  medium: 'warning',
  low: 'teal',
};

export default function AIInsights() {
  const [insights, setInsights] = useState([]);
  const [summary, setSummary] = useState(null);
  const [disclaimer, setDisclaimer] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchInsights = useCallback(async () => {
    setError('');
    setLoading(true);
    try {
      const { data } = await insightsService.getInsights();
      setInsights(data.insights || []);
      setSummary(data.weeklySummary || null);
      setDisclaimer(data.disclaimer || '');
    } catch (err) {
      const msg = extractErrorMessage(err, 'Failed to load educational insights.');
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchInsights();
  }, [fetchInsights]);

  if (loading) {
    return (
      <DashboardLayout title="Educational Insights">
        <PageSkeleton cards={5} showChart={false} />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Educational Insights">
      <PageHeader
        title="Educational Insights"
        description="Transparent, explainable observations derived from your recent 14-day self-tracking logs."
      />

      {error && <ErrorBanner message={error} onRetry={fetchInsights} />}

      <div className="mb-6">
        <EducationalDisclaimer text={disclaimer} />
      </div>

      {summary && (
        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <StatCard
            label="7-Day Avg Glucose"
            value={summary.avgGlucose || '--'}
            unit={summary.avgGlucose ? 'mg/dL' : ''}
            icon={Droplets}
            tone="teal"
            meta={
              summary.glucoseChange !== null && summary.glucoseChange !== undefined
                ? `${summary.glucoseChange >= 0 ? `+${summary.glucoseChange}` : summary.glucoseChange} mg/dL vs prior 7d`
                : 'Baseline window'
            }
          />
          <StatCard
            label="Within Reference"
            value={summary.inTargetCount ?? 0}
            icon={CheckCircle2}
            tone="mint"
            meta={`of ${summary.totalReadings ?? 0} readings`}
          />
          <StatCard
            label="Outside Reference"
            value={(summary.highCount ?? 0) + (summary.lowCount ?? 0)}
            icon={AlertTriangle}
            tone="warning"
            meta={`${summary.highCount ?? 0} above · ${summary.lowCount ?? 0} below`}
          />
          <StatCard
            label="Med Check-offs"
            value={`${summary.medicationAdherence ?? 0}%`}
            icon={Pill}
            tone="neutral"
            meta={`${summary.medTakenCount ?? 0}/${summary.medTotalCount ?? 0} doses`}
          />
          <StatCard
            label="7-Day Activity"
            value={summary.totalActivityMinutes ?? 0}
            unit="min"
            icon={Activity}
            tone="mint"
            meta={`${summary.activitySessions ?? 0} session(s)`}
          />
        </div>
      )}

      {insights.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title="No insights available yet"
          description="Record glucose readings, meals, medications, or activities to view transparent weekly summaries."
        />
      ) : (
        <div className="space-y-3">
          {insights.map((insight) => {
            const IconComponent = ICON_MAP[insight.icon] || Info;
            return (
              <Card key={insight.id} padding="p-5">
                <div className="flex items-start gap-4">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-700">
                    <IconComponent className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold text-slate-900">{insight.title}</h3>
                      <Badge variant={PRIORITY_BADGE[insight.priority] || 'neutral'}>
                        Informational · {insight.priority}
                      </Badge>
                    </div>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                      {insight.message}
                    </p>
                    <div className="mt-3 rounded-lg border border-slate-100 bg-slate-50/80 px-3 py-2 text-xs text-slate-600">
                      <span className="font-medium text-slate-700">Tracking note: </span>
                      {insight.suggestion}
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </DashboardLayout>
  );
}
