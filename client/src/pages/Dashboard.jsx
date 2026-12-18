// ============================================
// GlycoTrack AI - Patient Dashboard
// ============================================

import React, { useState, useEffect, useCallback } from 'react';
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
  Activity,
  Pill,
  Plus,
  UtensilsCrossed,
  Calendar,
  Hash,
  TrendingUp,
  Check,
  Clock,
  ArrowUpRight,
  Sparkles,
  FileText,
} from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import ErrorBanner from '../components/ErrorBanner';
import EmptyState from '../components/EmptyState';
import EducationalDisclaimer from '../components/EducationalDisclaimer';
import {
  Button,
  Card,
  CardHeader,
  StatCard,
  Badge,
  PageHeader,
  DateRangeBar,
  getPresetRange,
  PageSkeleton,
} from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { glucoseService } from '../services/glucoseService';
import { mealService } from '../services/mealService';
import { medicationService } from '../services/medicationService';
import { activityService } from '../services/activityService';
import { appointmentService } from '../services/appointmentService';
import { insightsService } from '../services/insightsService';
import { notesService } from '../services/notesService';
import {
  t,
  formatTime,
  formatDate,
  formatDateTime,
  getGlucoseStatus,
  toLocalDateString,
  extractErrorMessage,
} from '../utils/helpers';
import { CHART_COLORS, createBaseChartOptions } from '../utils/chartTheme';
import toast from 'react-hot-toast';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler);

function getTimeGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const lang = user?.language || 'en';

  const [preset, setPreset] = useState('14d');
  const [dateFilter, setDateFilter] = useState(() => getPresetRange('14d'));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [stats, setStats] = useState(null);
  const [readings, setReadings] = useState([]);
  const [meals, setMeals] = useState([]);
  const [medications, setMedications] = useState([]);
  const [adherence, setAdherence] = useState(null);
  const [activityStats, setActivityStats] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [insights, setInsights] = useState([]);
  const [doctorNotes, setDoctorNotes] = useState([]);

  const fetchDashboardData = useCallback(async () => {
    setError('');
    setLoading(true);
    try {
      const params = {};
      if (dateFilter.startDate) params.startDate = dateFilter.startDate;
      if (dateFilter.endDate) params.endDate = dateFilter.endDate;

      const [
        statsRes,
        glucoseRes,
        mealsRes,
        medsRes,
        adherenceRes,
        activityRes,
        apptsRes,
        insightsRes,
      ] = await Promise.all([
        glucoseService.getStats(params),
        glucoseService.getAll(params),
        mealService.getAll(params),
        medicationService.getAll(params),
        medicationService.getAdherence(params),
        activityService.getWeeklyStats(params),
        appointmentService.getPatientAppointments({ timeframe: 'upcoming' }),
        insightsService.getInsights(),
      ]);

      setStats(statsRes.data);
      setReadings(glucoseRes.data || []);
      setMeals(mealsRes.data || []);
      setMedications(medsRes.data || []);
      setAdherence(adherenceRes.data);
      setActivityStats(activityRes.data);
      setAppointments(apptsRes.data || []);
      setInsights((insightsRes.data?.insights || []).slice(0, 3));

      if (user?.id) {
        try {
          const notesRes = await notesService.getPatientNotes(user.id);
          setDoctorNotes((notesRes.data || []).slice(0, 3));
        } catch {
          setDoctorNotes([]);
        }
      }
    } catch (err) {
      const msg = extractErrorMessage(err, 'Failed to load dashboard data.');
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [dateFilter.startDate, dateFilter.endDate, user?.id]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const handlePresetChange = (nextPreset) => {
    setPreset(nextPreset);
    setDateFilter(getPresetRange(nextPreset));
  };

  const handleCustomDateChange = (field, value) => {
    setPreset('custom');
    setDateFilter((prev) => ({ ...prev, [field]: value }));
  };

  const handleToggleMedication = async (med) => {
    try {
      await medicationService.markTaken(med.id, !med.taken);
      toast.success(!med.taken ? 'Medication marked as taken.' : 'Medication marked as pending.');
      fetchDashboardData();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to update medication.'));
    }
  };

  const latestGlucose = readings[0];
  const targetMin = stats?.targetMin ?? user?.targetMin ?? 70;
  const targetMax = stats?.targetMax ?? user?.targetMax ?? 180;
  const glucoseStatus = latestGlucose
    ? getGlucoseStatus(latestGlucose.value, targetMin, targetMax)
    : null;

  const todayStr = toLocalDateString(new Date());
  const todayMedSchedule = medications.filter((m) => m.date === todayStr);
  const displaySchedule = todayMedSchedule.length > 0 ? todayMedSchedule : medications.slice(0, 5);

  const chartReadings = [...readings].slice(0, 20).reverse();
  const chartData = {
    labels: chartReadings.map((r) => `${formatDate(r.timestamp)} ${formatTime(r.timestamp)}`),
    datasets: [
      {
        label: 'Glucose',
        data: chartReadings.map((r) => r.value),
        borderColor: CHART_COLORS.teal,
        backgroundColor: CHART_COLORS.tealSoft,
        borderWidth: 2,
        fill: true,
        tension: 0.3,
        pointRadius: 4,
        pointHoverRadius: 6,
        pointBorderWidth: 1.5,
        pointBorderColor: '#ffffff',
        pointBackgroundColor: chartReadings.map((r) => {
          if (r.value > targetMax || r.value < targetMin) return CHART_COLORS.danger;
          return CHART_COLORS.mint;
        }),
      },
    ],
  };

  const chartOptions = createBaseChartOptions({
    yMin: 40,
    yMax: 320,
    yTitle: 'mg/dL',
    unit: 'mg/dL',
  });

  if (loading) {
    return (
      <DashboardLayout title={t('dashboard', lang)}>
        <PageSkeleton cards={5} showChart />
      </DashboardLayout>
    );
  }

  const firstName = user?.name?.split(' ')[0] || 'there';

  return (
    <DashboardLayout title={t('dashboard', lang)}>
      <PageHeader
        title={`${getTimeGreeting()}, ${firstName}`}
        description="Overview of your recorded blood glucose, meals, medications, physical activity, and upcoming visits."
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              icon={FileText}
              onClick={() => navigate('/reports')}
            >
              Export Report
            </Button>
            <Button size="sm" icon={Plus} onClick={() => navigate('/glucose')}>
              Log Glucose
            </Button>
          </>
        }
      />

      {error && <ErrorBanner message={error} onRetry={fetchDashboardData} />}

      <DateRangeBar
        preset={preset}
        startDate={dateFilter.startDate}
        endDate={dateFilter.endDate}
        onPresetChange={handlePresetChange}
        onDateChange={handleCustomDateChange}
        onClear={() => handlePresetChange('all')}
        className="mb-6"
      />

      {/* Top KPI Row */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard
          label="Total Readings"
          value={stats?.total ?? 0}
          icon={Hash}
          tone="neutral"
          meta="Recorded in period"
        />

        <StatCard
          label="Average Glucose"
          value={stats?.average || '--'}
          unit={stats?.average ? 'mg/dL' : ''}
          icon={TrendingUp}
          tone="teal"
          meta={`${stats?.timeInRange ?? 0}% in reference range`}
        />

        <StatCard
          label="Recent Reading"
          value={latestGlucose ? latestGlucose.value : '--'}
          unit={latestGlucose ? 'mg/dL' : ''}
          icon={Droplets}
          tone={glucoseStatus?.variant === 'danger' ? 'danger' : 'mint'}
          meta={latestGlucose ? latestGlucose.type : 'No logs yet'}
          badge={
            glucoseStatus ? (
              <Badge variant={glucoseStatus.variant}>{glucoseStatus.label}</Badge>
            ) : null
          }
        />

        <StatCard
          label="Medication Taken"
          value={`${adherence?.adherencePercent ?? 0}%`}
          icon={Pill}
          tone="mint"
          meta={`${adherence?.taken ?? 0} of ${adherence?.total ?? 0} logged`}
        />

        <StatCard
          label="Activity Summary"
          value={activityStats?.totalMinutes ?? 0}
          unit="min"
          icon={Activity}
          tone="teal"
          meta={`${activityStats?.sessionsThisWeek ?? 0} session(s)`}
        />
      </div>

      {/* Main Chart + Medication Schedule */}
      <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-8">
          <CardHeader
            title="Blood Glucose Trend"
            description={`Showing chronological readings against your configured ${targetMin}–${targetMax} mg/dL reference band`}
            action={
              <Button
                variant="ghost"
                size="xs"
                onClick={() => navigate('/glucose')}
                icon={ArrowUpRight}
              >
                All readings
              </Button>
            }
          />
          {chartReadings.length > 0 ? (
            <>
              <div className="h-72">
                <Line data={chartData} options={chartOptions} />
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-slate-100 pt-3 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-mint-600" />
                  Within reference range ({targetMin}–{targetMax} mg/dL)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-red-600" />
                  Outside reference range
                </span>
              </div>
            </>
          ) : (
            <EmptyState
              icon={Droplets}
              title="No glucose data in selected period"
              description="Record a glucose reading or expand the date range filter to visualize trends."
              actionLabel="Log Glucose"
              onAction={() => navigate('/glucose')}
            />
          )}
        </Card>

        <Card className="flex flex-col lg:col-span-4">
          <CardHeader
            title={todayMedSchedule.length > 0 ? "Today's Medications" : 'Medication Schedule'}
            description="Only marked taken when explicitly confirmed"
            action={
              <Button
                variant="ghost"
                size="xs"
                onClick={() => navigate('/medications')}
                icon={ArrowUpRight}
              >
                Manage
              </Button>
            }
          />
          <div className="flex-1">
            {displaySchedule.length === 0 ? (
              <EmptyState
                icon={Pill}
                title="No scheduled medications"
                description="Add your daily medications to track doses."
                actionLabel="Add Medication"
                onAction={() => navigate('/medications')}
              />
            ) : (
              <div className="space-y-2.5">
                {displaySchedule.map((med) => (
                  <div
                    key={med.id}
                    className={`flex items-center justify-between gap-3 rounded-lg border px-3 py-2.5 transition-colors ${
                      med.taken
                        ? 'border-emerald-200/80 bg-emerald-50/50'
                        : 'border-slate-200/80 bg-white'
                    }`}
                  >
                    <div className="min-w-0">
                      <p
                        className={`truncate text-sm font-medium ${
                          med.taken ? 'text-slate-500 line-through' : 'text-slate-900'
                        }`}
                      >
                        {med.name}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1.5 text-xs tabular-nums text-slate-500">
                        <span>{med.dosage || med.dose}</span>
                        <span>·</span>
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        <span>{med.scheduledTime}</span>
                      </p>
                    </div>
                    <Button
                      size="xs"
                      variant={med.taken ? 'mint' : 'primary'}
                      icon={Check}
                      onClick={() => handleToggleMedication(med)}
                    >
                      {med.taken ? 'Taken' : 'Mark taken'}
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* Supporting 3-Column Grid: Recent Glucose, Recent Meals, Upcoming Appointments */}
      <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Recent Glucose Readings */}
        <Card>
          <CardHeader
            title="Recent Glucose Readings"
            action={
              <Button variant="ghost" size="xs" onClick={() => navigate('/glucose')}>
                View all
              </Button>
            }
          />
          {readings.length === 0 ? (
            <EmptyState
              icon={Droplets}
              title="No readings logged"
              description="Log your first blood glucose entry."
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {readings.slice(0, 5).map((r) => {
                const status = getGlucoseStatus(r.value, targetMin, targetMax);
                return (
                  <div
                    key={r.id}
                    className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <p className="tabular-nums text-sm font-semibold text-slate-900">
                        {r.value} <span className="text-xs font-normal text-slate-500">mg/dL</span>
                        <span className="ml-1.5 text-xs font-normal text-slate-500">· {r.type}</span>
                      </p>
                      <p className="mt-0.5 text-xs tabular-nums text-slate-400">
                        {formatDateTime(r.timestamp)}
                      </p>
                    </div>
                    <Badge variant={status.variant}>{status.label}</Badge>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        {/* Recent Meals */}
        <Card>
          <CardHeader
            title="Recent Meal Records"
            action={
              <Button variant="ghost" size="xs" onClick={() => navigate('/meals')}>
                View all
              </Button>
            }
          />
          {meals.length === 0 ? (
            <EmptyState
              icon={UtensilsCrossed}
              title="No meals logged"
              description="Track meals and carbohydrates to monitor daily intake."
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {meals.slice(0, 5).map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-medium text-slate-900">{m.name}</p>
                      <Badge variant="neutral">{m.mealType || 'Meal'}</Badge>
                    </div>
                    <p className="mt-0.5 text-xs tabular-nums text-slate-400">
                      {formatDateTime(m.timestamp)}
                    </p>
                  </div>
                  <span className="shrink-0 tabular-nums text-xs font-semibold text-primary-700">
                    {m.carbs}g carbs
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Upcoming Appointments */}
        <Card>
          <CardHeader
            title="Upcoming Appointments"
            action={
              <Button variant="ghost" size="xs" onClick={() => navigate('/appointments')}>
                Manage
              </Button>
            }
          />
          {appointments.length === 0 ? (
            <EmptyState
              icon={Calendar}
              title="No upcoming appointments"
              description="Add a personal doctor visit or linked telemedicine slot."
              actionLabel="Add Appointment"
              onAction={() => navigate('/appointments')}
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {appointments.slice(0, 5).map((appt) => (
                <div
                  key={appt.id}
                  className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900">{appt.doctorName}</p>
                    <p className="mt-0.5 text-xs tabular-nums text-slate-500">
                      {formatDate(appt.date)} at {appt.time} · {appt.type}
                    </p>
                  </div>
                  <Badge variant={appt.doctorId ? 'teal' : 'neutral'}>
                    {appt.doctorId ? 'Telemedicine' : 'Personal'}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Educational Insights + Optional Linked Doctor Notes */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className={doctorNotes.length > 0 ? 'lg:col-span-8' : 'lg:col-span-12'}>
          <CardHeader
            title="Educational Insights"
            description="Automated pattern summaries generated from your recorded history"
            action={
              <Button
                variant="ghost"
                size="xs"
                icon={Sparkles}
                onClick={() => navigate('/insights')}
              >
                Explore all
              </Button>
            }
          />
          <div className="mb-4">
            <EducationalDisclaimer
              compact
              text="Informational tracking summaries only — not a medical diagnosis or treatment plan."
            />
          </div>
          {insights.length === 0 ? (
            <p className="text-sm text-slate-500">
              Continue logging glucose, meals, and activity to surface educational tracking patterns.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {insights.map((insight) => (
                <div
                  key={insight.id}
                  className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-3.5"
                >
                  <p className="text-xs font-semibold text-slate-900">{insight.title}</p>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    {insight.suggestion}
                  </p>
                </div>
              ))}
            </div>
          )}
        </Card>

        {doctorNotes.length > 0 && (
          <Card className="lg:col-span-4">
            <CardHeader
              title="Linked Doctor Notes"
              description="Notes shared by your care provider"
            />
            <div className="space-y-3">
              {doctorNotes.map((note) => (
                <div
                  key={note.id}
                  className="rounded-lg border border-primary-200/70 bg-primary-50/40 p-3"
                >
                  <p className="text-xs leading-relaxed text-slate-800">{note.note}</p>
                  <p className="mt-2 text-[11px] text-slate-500">
                    {note.doctorName} · {formatDate(note.createdAt)}
                  </p>
                </div>
              ))}
            </div>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
}
