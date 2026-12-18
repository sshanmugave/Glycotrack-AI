import React, { useState, useEffect, useCallback } from 'react';
import {
  Download,
  RefreshCw,
  Droplets,
  Pill,
  Footprints,
  Utensils,
} from 'lucide-react';
import toast from 'react-hot-toast';
import DashboardLayout from '../components/DashboardLayout';
import ErrorBanner from '../components/ErrorBanner';
import EmptyState from '../components/EmptyState';
import EducationalDisclaimer from '../components/EducationalDisclaimer';
import {
  PageHeader,
  Card,
  CardHeader,
  StatCard,
  Badge,
  Button,
  DateRangeBar,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableHeader,
  TableCell,
  PageSkeleton,
} from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { glucoseService } from '../services/glucoseService';
import { medicationService } from '../services/medicationService';
import { activityService } from '../services/activityService';
import { mealService } from '../services/mealService';
import {
  extractErrorMessage,
  formatDate,
  formatTime,
  getGlucoseStatus,
  getPresetRange,
} from '../utils/helpers';
import { generatePatientSelfReportPDF } from '../utils/pdfReport';

export default function Reports() {
  const { user } = useAuth();
  const [preset, setPreset] = useState('all');
  const [dateRange, setDateRange] = useState(() => getPresetRange('all'));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [generating, setGenerating] = useState(false);
  const [reportData, setReportData] = useState(null);

  const periodLabel =
    dateRange.startDate && dateRange.endDate
      ? `${formatDate(dateRange.startDate)} – ${formatDate(dateRange.endDate)}`
      : dateRange.startDate
      ? `From ${formatDate(dateRange.startDate)}`
      : dateRange.endDate
      ? `Up to ${formatDate(dateRange.endDate)}`
      : 'All recorded entries';

  const fetchReportData = useCallback(async () => {
    setError('');
    setLoading(true);
    try {
      const params = {};
      if (dateRange.startDate) params.startDate = dateRange.startDate;
      if (dateRange.endDate) params.endDate = dateRange.endDate;

      const [statsRes, glucoseRes, adhRes, activityRes, mealsRes] = await Promise.all([
        glucoseService.getStats(params),
        glucoseService.getAll(params),
        medicationService.getAdherence(params),
        activityService.getWeeklyStats(params),
        mealService.getAll(params),
      ]);
      setReportData({
        stats: statsRes.data,
        glucose: glucoseRes.data || [],
        adherence: adhRes.data,
        activity: activityRes.data,
        meals: mealsRes.data || [],
      });
    } catch (err) {
      const msg = extractErrorMessage(err, 'Failed to load report data.');
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [dateRange.startDate, dateRange.endDate]);

  useEffect(() => {
    fetchReportData();
  }, [fetchReportData]);

  const handlePresetChange = (nextPreset) => {
    setPreset(nextPreset);
    setDateRange(getPresetRange(nextPreset));
  };

  const handleDateChange = (field, value) => {
    setPreset('custom');
    setDateRange((prev) => ({ ...prev, [field]: value }));
  };

  const handleClearDates = () => {
    setPreset('all');
    setDateRange({ startDate: '', endDate: '' });
  };

  const handleDownloadPDF = async () => {
    if (!reportData) return;
    setGenerating(true);
    try {
      await generatePatientSelfReportPDF({
        reportData,
        periodLabel,
        hasCustomDates: Boolean(dateRange.startDate || dateRange.endDate),
        userName: user?.name,
      });
      toast.success('PDF report downloaded.');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to generate PDF report.'));
    } finally {
      setGenerating(false);
    }
  };

  const stats = reportData?.stats || {};
  const adherence = reportData?.adherence || {};
  const activity = reportData?.activity || {};
  const targetMin = stats.targetMin ?? 70;
  const targetMax = stats.targetMax ?? 180;

  return (
    <DashboardLayout title="Reports">
      <div className="space-y-6">
        {error && <ErrorBanner message={error} onRetry={fetchReportData} />}

        <PageHeader
          title="Health Summary & Export"
          description="Review your recorded glucose, medication, meal, and activity logs or download a printable PDF summary."
          actions={
            <>
              <Button variant="secondary" icon={RefreshCw} onClick={fetchReportData} disabled={loading}>
                Refresh
              </Button>
              <Button
                icon={Download}
                loading={generating}
                disabled={loading || !reportData}
                onClick={handleDownloadPDF}
              >
                Export PDF
              </Button>
            </>
          }
        />

        <DateRangeBar
          preset={preset}
          startDate={dateRange.startDate}
          endDate={dateRange.endDate}
          onPresetChange={handlePresetChange}
          onDateChange={handleDateChange}
          onClear={handleClearDates}
        />

        <EducationalDisclaimer compact />

        {loading || !reportData ? (
          <PageSkeleton cards={4} showChart={false} />
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard
                label="Average Glucose"
                value={stats.average ? stats.average : '—'}
                unit={stats.average ? 'mg/dL' : ''}
                meta={`${stats.total ?? 0} reading(s) · ${stats.timeInRange ?? 0}% in range`}
                icon={Droplets}
                tone="teal"
              />
              <StatCard
                label="Medications Taken"
                value={`${adherence.adherencePercent ?? 0}%`}
                meta={`${adherence.taken ?? 0} of ${adherence.total ?? 0} marked taken`}
                icon={Pill}
                tone="mint"
              />
              <StatCard
                label="Activity Minutes"
                value={activity.totalMinutes ?? 0}
                unit="min"
                meta={`${activity.sessionsThisWeek ?? 0} sessions (avg ${activity.avgMinutesPerDay ?? 0} min/day)`}
                icon={Footprints}
                tone="neutral"
              />
              <StatCard
                label="Meals Logged"
                value={reportData.meals.length}
                meta={`Period: ${periodLabel}`}
                icon={Utensils}
                tone="neutral"
              />
            </div>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
              <Card>
                <CardHeader
                  title="Glucose Distribution"
                  description={`Reference range ${targetMin}–${targetMax} mg/dL`}
                />
                <dl className="space-y-3 text-sm">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <dt className="text-slate-600">Total readings</dt>
                    <dd className="font-semibold tabular-nums text-slate-900">{stats.total ?? 0}</dd>
                  </div>
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <dt className="text-slate-600">Within target range</dt>
                    <dd className="font-semibold tabular-nums text-emerald-700">
                      {stats.timeInRange ?? 0}%
                    </dd>
                  </div>
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <dt className="text-slate-600">Above reference</dt>
                    <dd className="font-semibold tabular-nums text-amber-700">{stats.high ?? 0}</dd>
                  </div>
                  <div className="flex items-center justify-between">
                    <dt className="text-slate-600">Below reference</dt>
                    <dd className="font-semibold tabular-nums text-red-700">{stats.low ?? 0}</dd>
                  </div>
                </dl>
              </Card>

              <Card>
                <CardHeader
                  title="Medication Schedule"
                  description="Based only on entries explicitly marked taken"
                />
                <dl className="space-y-3 text-sm">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <dt className="text-slate-600">Completion rate</dt>
                    <dd className="font-semibold tabular-nums text-primary-700">
                      {adherence.adherencePercent ?? 0}%
                    </dd>
                  </div>
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <dt className="text-slate-600">Marked taken</dt>
                    <dd className="font-semibold tabular-nums text-slate-900">
                      {adherence.taken ?? 0}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between">
                    <dt className="text-slate-600">Total entries</dt>
                    <dd className="font-semibold tabular-nums text-slate-900">
                      {adherence.total ?? 0}
                    </dd>
                  </div>
                </dl>
              </Card>

              <Card>
                <CardHeader
                  title="Activity & Meals"
                  description="Recorded lifestyle activity in period"
                />
                <dl className="space-y-3 text-sm">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <dt className="text-slate-600">
                      {dateRange.startDate || dateRange.endDate
                        ? 'Period active minutes'
                        : 'Last 7d active minutes'}
                    </dt>
                    <dd className="font-semibold tabular-nums text-slate-900">
                      {activity.totalMinutes ?? 0} min
                    </dd>
                  </div>
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <dt className="text-slate-600">Daily average</dt>
                    <dd className="font-semibold tabular-nums text-slate-900">
                      {activity.avgMinutesPerDay ?? 0} min/day
                    </dd>
                  </div>
                  <div className="flex items-center justify-between">
                    <dt className="text-slate-600">Meals recorded</dt>
                    <dd className="font-semibold tabular-nums text-slate-900">
                      {reportData.meals.length}
                    </dd>
                  </div>
                </dl>
              </Card>
            </div>

            <Card>
              <CardHeader
                title="Included Glucose Readings"
                description={`Showing up to 12 most recent entries (${periodLabel})`}
              />
              {reportData.glucose.length === 0 ? (
                <EmptyState
                  icon={Droplets}
                  title="No glucose readings in this period"
                  description="Adjust the date range above or log new glucose readings to populate your report."
                />
              ) : (
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableHeader>Reading</TableHeader>
                      <TableHeader>Context</TableHeader>
                      <TableHeader>Status</TableHeader>
                      <TableHeader>Date & Time</TableHeader>
                      <TableHeader>Notes</TableHeader>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {reportData.glucose.slice(0, 12).map((g) => {
                      const status = getGlucoseStatus(g.value, targetMin, targetMax);
                      return (
                        <TableRow key={g.id}>
                          <TableCell className="font-semibold tabular-nums text-slate-900">
                            {g.value} mg/dL
                          </TableCell>
                          <TableCell>{g.type}</TableCell>
                          <TableCell>
                            <Badge variant={status.variant} dot>
                              {status.label}
                            </Badge>
                          </TableCell>
                          <TableCell className="whitespace-nowrap text-slate-500">
                            {formatDate(g.timestamp)} · {formatTime(g.timestamp)}
                          </TableCell>
                          <TableCell className="max-w-xs truncate text-slate-500">
                            {g.notes || '—'}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}
            </Card>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
