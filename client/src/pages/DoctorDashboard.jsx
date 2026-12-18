import React, { useState, useEffect, useCallback } from 'react';
import {
  Users,
  UserCheck,
  Clock,
  Bell,
  AlertTriangle,
  Calendar,
  Video,
  ArrowUpRight,
  Stethoscope,
  Activity,
  Droplets,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import DashboardLayout from '../components/DashboardLayout';
import ErrorBanner from '../components/ErrorBanner';
import EmptyState from '../components/EmptyState';
import {
  PageHeader,
  Card,
  CardHeader,
  StatCard,
  Badge,
  Button,
  PageSkeleton,
} from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { requestService } from '../services/requestService';
import { appointmentService } from '../services/appointmentService';
import { notificationService } from '../services/notificationService';
import { formatDate, formatTime, toLocalDateString, extractErrorMessage } from '../utils/helpers';

export default function DoctorDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [linkedPatients, setLinkedPatients] = useState([]);
  const [requests, setRequests] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [actingRequestId, setActingRequestId] = useState('');

  const loadDashboardData = useCallback(async () => {
    setError('');
    setLoading(true);
    try {
      const [patientsRes, requestsRes, appointmentsRes, notifRes, fullNotif] =
        await Promise.all([
          requestService.getLinkedPatients(),
          requestService.getDoctorRequests(),
          appointmentService.getDoctorAppointments(),
          notificationService.getUnreadCount(),
          notificationService.getDoctorNotifications(),
        ]);
      setLinkedPatients(patientsRes.data || []);
      setRequests(requestsRes.data || []);
      setAppointments(appointmentsRes.data || []);
      setUnreadCount(
        (notifRes.data?.unreadNotifications || 0) + (notifRes.data?.pendingRequests || 0)
      );
      setNotifications(fullNotif.data || []);
    } catch (err) {
      const msg = extractErrorMessage(err, 'Failed to load doctor dashboard.');
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  const handleRequestAction = async (id, status) => {
    setActingRequestId(id);
    try {
      await requestService.updateStatus(id, status);
      toast.success(`Request ${status}.`);
      loadDashboardData();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to update request.'));
    } finally {
      setActingRequestId('');
    }
  };

  const todayStr = toLocalDateString(new Date());
  const pendingRequests = requests.filter((r) => r.status === 'pending');
  const todayAppointments = appointments.filter(
    (a) => a.date === todayStr && a.status !== 'cancelled'
  );
  const upcomingAppointments = appointments
    .filter((a) => new Date(`${a.date}T${a.time}`) >= new Date() && a.status === 'scheduled')
    .slice(0, 5);
  const criticalAlerts = notifications.filter((n) => !n.read);

  return (
    <DashboardLayout title="Doctor Overview">
      <div className="space-y-6">
        {error && <ErrorBanner message={error} onRetry={loadDashboardData} />}

        <PageHeader
          title={`Welcome, ${user?.name || 'Clinician'}`}
          description={[user?.specialization || 'Physician', user?.hospitalName, user?.doctorUniqueId]
            .filter(Boolean)
            .join(' · ')}
          actions={
            <>
              <Button
                variant="secondary"
                icon={Bell}
                onClick={() => navigate('/doctor/notifications')}
              >
                Alerts {unreadCount > 0 ? `(${unreadCount})` : ''}
              </Button>
              <Button icon={Calendar} onClick={() => navigate('/doctor/appointments')}>
                Appointments
              </Button>
            </>
          }
        />

        {loading ? (
          <PageSkeleton cards={4} showChart={false} />
        ) : (
          <>
            {/* Overview KPI Strip */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard
                label="Linked Patients"
                value={linkedPatients.length}
                meta="Authorized patient connections"
                icon={Users}
                tone="teal"
              />
              <StatCard
                label="Pending Requests"
                value={pendingRequests.length}
                meta={pendingRequests.length > 0 ? 'Awaiting your review' : 'All requests cleared'}
                icon={Clock}
                tone={pendingRequests.length > 0 ? 'warning' : 'mint'}
              />
              <StatCard
                label="Today's Schedule"
                value={todayAppointments.length}
                meta="Active appointments today"
                icon={Calendar}
                tone="neutral"
              />
              <StatCard
                label="Unread Alerts"
                value={criticalAlerts.length}
                meta={criticalAlerts.length > 0 ? 'Requires attention' : 'No unread alerts'}
                icon={AlertTriangle}
                tone={criticalAlerts.length > 0 ? 'danger' : 'mint'}
              />
            </div>

            {/* Unread Alerts Banner */}
            {criticalAlerts.length > 0 && (
              <Card className="border-red-200 bg-red-50/40">
                <CardHeader
                  title={`Unread Patient Alerts (${criticalAlerts.length})`}
                  description="Automated reading alerts from authorized patients."
                  action={
                    <Button
                      size="xs"
                      variant="danger-subtle"
                      onClick={() => navigate('/doctor/notifications')}
                    >
                      Review All Alerts
                    </Button>
                  }
                />
                <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                  {criticalAlerts.slice(0, 4).map((n) => (
                    <div
                      key={n.id}
                      className="flex items-start justify-between gap-3 rounded-lg border border-red-100 bg-white p-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900">{n.message}</p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {formatDate(n.createdAt)} · {formatTime(n.createdAt)}
                        </p>
                      </div>
                      {n.patientId && (
                        <Button
                          size="xs"
                          variant="subtle"
                          onClick={() => navigate(`/doctor/patient/${n.patientId}`)}
                        >
                          View
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              </Card>
            )}

            {/* Requests & Upcoming Appointments */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <Card>
                <CardHeader
                  title="Patient Connection Requests"
                  description="Approve requests to grant mutual telemedicine & glucose chart visibility."
                  action={
                    pendingRequests.length > 0 && (
                      <Badge variant="warning" dot>
                        {pendingRequests.length} Pending
                      </Badge>
                    )
                  }
                />

                {pendingRequests.length === 0 ? (
                  <EmptyState
                    icon={UserCheck}
                    title="No pending requests"
                    description="New patient requests for linked care will appear here."
                  />
                ) : (
                  <div className="divide-y divide-slate-100">
                    {pendingRequests.map((r) => (
                      <div
                        key={r.id}
                        className="flex flex-col gap-3 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 truncate">
                            {r.patientName}
                          </p>
                          <p className="text-xs text-slate-500 truncate">
                            {r.patientEmail} &middot; {r.diabetesType || 'Patient'}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <Button
                            size="xs"
                            variant="primary"
                            loading={actingRequestId === r.id}
                            onClick={() => handleRequestAction(r.id, 'approved')}
                          >
                            Approve
                          </Button>
                          <Button
                            size="xs"
                            variant="danger-subtle"
                            loading={actingRequestId === r.id}
                            onClick={() => handleRequestAction(r.id, 'rejected')}
                          >
                            Reject
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              <Card>
                <CardHeader
                  title="Upcoming Telemedicine Visits"
                  description="Scheduled consultations with linked patients."
                  action={
                    <Button
                      size="xs"
                      variant="ghost"
                      onClick={() => navigate('/doctor/appointments')}
                    >
                      View All
                    </Button>
                  }
                />

                {upcomingAppointments.length === 0 ? (
                  <EmptyState
                    icon={Calendar}
                    title="No upcoming visits"
                    description="Upcoming booked appointments will appear here."
                  />
                ) : (
                  <div className="divide-y divide-slate-100">
                    {upcomingAppointments.map((a) => (
                      <div
                        key={a.id}
                        className="flex items-center justify-between gap-3 py-3.5 first:pt-0 last:pb-0"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 truncate">
                            {a.patientName}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {formatDate(a.date)} &middot; <span className="tabular-nums">{a.time}</span> &middot; {a.type}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <Button
                            size="xs"
                            variant="primary"
                            icon={Video}
                            onClick={() => navigate(`/video-call/${a.id}`)}
                          >
                            Start Call
                          </Button>
                          <button
                            type="button"
                            onClick={() => navigate(`/doctor/patient/${a.patientId}`)}
                            aria-label={`View patient ${a.patientName}`}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
                          >
                            <ArrowUpRight className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>

            {/* Linked Patients Roster */}
            <Card>
              <CardHeader
                title="My Authorized Patients"
                description="Select a patient to inspect glucose readings, trend charts, and leave clinician notes."
                action={<Badge variant="teal">{linkedPatients.length} linked</Badge>}
              />

              {linkedPatients.length === 0 ? (
                <EmptyState
                  icon={Stethoscope}
                  title="No linked patients yet"
                  description="Patients can send you a connection request from their Appointments directory."
                />
              ) : (
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                  {linkedPatients.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => navigate(`/doctor/patient/${p.id}`)}
                      className="group rounded-xl border border-slate-200 bg-white p-4 text-left transition-all hover:border-primary-300 hover:shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-600"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-50 text-sm font-semibold text-primary-700 ring-1 ring-primary-100">
                            {p.name?.charAt(0)}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-slate-900 group-hover:text-primary-700 transition-colors">
                              {p.name}
                            </p>
                            <p className="text-xs text-slate-500">{p.diabetesType || 'Patient'}</p>
                          </div>
                        </div>
                        <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-300 group-hover:text-primary-600 transition-colors" />
                      </div>

                      <div className="mt-4 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3">
                        <div className="flex items-center gap-1.5 text-xs text-slate-600">
                          <Droplets className="h-3.5 w-3.5 text-primary-600 shrink-0" />
                          <span className="truncate tabular-nums">
                            {p.latestGlucose ? `${p.latestGlucose} mg/dL` : 'No readings'}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 text-xs text-slate-600">
                          <Activity className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                          <span className="truncate tabular-nums">
                            Meds: {p.medicationAdherence ?? 0}%
                          </span>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </Card>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
