import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, Clock, Video, CheckCircle2, XCircle, ArrowLeft } from 'lucide-react';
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
import { appointmentService } from '../services/appointmentService';
import { formatDate, toLocalDateString, extractErrorMessage } from '../utils/helpers';

const STATUS_BADGE = {
  scheduled: { variant: 'teal', label: 'Scheduled' },
  'in-progress': { variant: 'warning', label: 'In Progress' },
  completed: { variant: 'success', label: 'Completed' },
  cancelled: { variant: 'neutral', label: 'Cancelled' },
};

const FILTER_OPTIONS = ['all', 'scheduled', 'in-progress', 'completed', 'cancelled'];

export default function DoctorAppointments() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [appointments, setAppointments] = useState([]);
  const [filter, setFilter] = useState('all');
  const [updatingId, setUpdatingId] = useState('');

  const loadAppointments = useCallback(async () => {
    setError('');
    setLoading(true);
    try {
      const res = await appointmentService.getDoctorAppointments();
      setAppointments(res.data || []);
    } catch (err) {
      const msg = extractErrorMessage(err, 'Failed to load appointments.');
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAppointments();
  }, [loadAppointments]);

  const handleUpdateStatus = async (id, status) => {
    setUpdatingId(id);
    try {
      await appointmentService.updateStatus(id, status);
      toast.success(`Appointment marked as ${status}.`);
      loadAppointments();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to update appointment.'));
    } finally {
      setUpdatingId('');
    }
  };

  const filteredAppointments =
    filter === 'all' ? appointments : appointments.filter((a) => a.status === filter);

  const today = toLocalDateString(new Date());
  const todayAppts = appointments.filter((a) => a.date === today && a.status !== 'cancelled');
  const upcomingAppts = appointments.filter((a) => a.date > today && a.status === 'scheduled');
  const completedCount = appointments.filter((a) => a.status === 'completed').length;

  return (
    <DashboardLayout title="Doctor Appointments">
      <div className="space-y-6">
        {error && <ErrorBanner message={error} onRetry={loadAppointments} />}

        <PageHeader
          title="Doctor Appointments"
          description="Manage linked patient consultations, launch video calls, and update visit status."
          actions={
            <Button variant="secondary" icon={ArrowLeft} onClick={() => navigate('/doctor')}>
              Back to Overview
            </Button>
          }
        />

        {loading ? (
          <PageSkeleton cards={3} showChart={false} />
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <StatCard
                label="Today's Visits"
                value={todayAppts.length}
                meta="Active appointments today"
                icon={Clock}
                tone="teal"
              />
              <StatCard
                label="Upcoming Visits"
                value={upcomingAppts.length}
                meta="Scheduled future consultations"
                icon={Calendar}
                tone="mint"
              />
              <StatCard
                label="Completed"
                value={completedCount}
                meta={`${appointments.length} total recorded`}
                icon={CheckCircle2}
                tone="neutral"
              />
            </div>

            <Card>
              <CardHeader
                title="Consultation Queue"
                description="Filter appointments by lifecycle status."
                action={
                  <div className="flex flex-wrap gap-1.5">
                    {FILTER_OPTIONS.map((status) => (
                      <button
                        key={status}
                        type="button"
                        onClick={() => setFilter(status)}
                        className={`rounded-md px-2.5 py-1.5 text-xs font-medium capitalize transition-colors ${
                          filter === status
                            ? 'bg-primary-600 text-white'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {status}
                        {status !== 'all' &&
                          ` (${appointments.filter((a) => a.status === status).length})`}
                      </button>
                    ))}
                  </div>
                }
              />

              {filteredAppointments.length === 0 ? (
                <EmptyState
                  icon={Calendar}
                  title="No appointments found"
                  description="Try choosing another status filter or wait for linked patients to book a slot."
                />
              ) : (
                <div className="divide-y divide-slate-100">
                  {filteredAppointments.map((a) => {
                    const statusCfg = STATUS_BADGE[a.status] || {
                      variant: 'neutral',
                      label: a.status,
                    };
                    return (
                      <div
                        key={a.id}
                        className={`flex flex-col gap-4 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between ${
                          a.status === 'cancelled' ? 'opacity-65' : ''
                        }`}
                      >
                        <div className="flex items-start gap-3.5 min-w-0">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-50 text-sm font-semibold text-primary-700 ring-1 ring-primary-100">
                            {a.patientName?.charAt(0)}
                          </div>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => navigate(`/doctor/patient/${a.patientId}`)}
                                className="text-sm font-semibold text-slate-900 hover:text-primary-700 transition-colors"
                              >
                                {a.patientName}
                              </button>
                              <Badge variant={statusCfg.variant} dot>
                                {statusCfg.label}
                              </Badge>
                            </div>
                            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                              <span className="inline-flex items-center gap-1">
                                <Calendar className="h-3.5 w-3.5 text-slate-400" />
                                {formatDate(a.date)}
                              </span>
                              <span className="inline-flex items-center gap-1 tabular-nums">
                                <Clock className="h-3.5 w-3.5 text-slate-400" />
                                {a.time}
                              </span>
                              <span className="text-slate-400">&middot;</span>
                              <span className="font-medium text-slate-600">{a.type}</span>
                            </div>
                            {a.notes && <p className="mt-1.5 text-xs text-slate-500">{a.notes}</p>}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {a.status === 'scheduled' && (
                            <>
                              <Button
                                size="xs"
                                variant="primary"
                                icon={Video}
                                onClick={() => navigate(`/video-call/${a.id}`)}
                              >
                                Start Call
                              </Button>
                              <Button
                                size="xs"
                                variant="mint"
                                icon={CheckCircle2}
                                loading={updatingId === a.id}
                                onClick={() => handleUpdateStatus(a.id, 'completed')}
                              >
                                Complete
                              </Button>
                              <Button
                                size="xs"
                                variant="danger-subtle"
                                icon={XCircle}
                                loading={updatingId === a.id}
                                onClick={() => handleUpdateStatus(a.id, 'cancelled')}
                              >
                                Cancel
                              </Button>
                            </>
                          )}
                          <Button
                            size="xs"
                            variant="secondary"
                            onClick={() => navigate(`/doctor/patient/${a.patientId}`)}
                          >
                            Patient Chart
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
