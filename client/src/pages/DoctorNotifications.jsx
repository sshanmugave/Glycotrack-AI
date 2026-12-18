import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Bell,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  CheckCircle2,
  Eye,
} from 'lucide-react';
import toast from 'react-hot-toast';
import DashboardLayout from '../components/DashboardLayout';
import ErrorBanner from '../components/ErrorBanner';
import EmptyState from '../components/EmptyState';
import {
  PageHeader,
  Card,
  CardHeader,
  Badge,
  Button,
  PageSkeleton,
} from '../components/ui';
import { notificationService } from '../services/notificationService';
import { formatDate, formatTime, extractErrorMessage } from '../utils/helpers';

export default function DoctorNotifications() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notifications, setNotifications] = useState([]);
  const [markingId, setMarkingId] = useState('');

  const loadNotifications = useCallback(async () => {
    setError('');
    setLoading(true);
    try {
      const res = await notificationService.getDoctorNotifications();
      setNotifications(res.data || []);
    } catch (err) {
      const msg = extractErrorMessage(err, 'Failed to load notifications.');
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const handleMarkRead = async (id) => {
    setMarkingId(id);
    try {
      await notificationService.markRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, read: true } : n))
      );
      toast.success('Notification marked as read.');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to update notification.'));
    } finally {
      setMarkingId('');
    }
  };

  const unread = notifications.filter((n) => !n.read);
  const read = notifications.filter((n) => n.read);

  return (
    <DashboardLayout title="Clinical Alerts">
      <div className="space-y-6">
        {error && <ErrorBanner message={error} onRetry={loadNotifications} />}

        <PageHeader
          title="Patient Alerts & Notifications"
          description={`${unread.length} unread alert(s) across your linked patient roster.`}
          actions={
            <Button variant="secondary" icon={ArrowLeft} onClick={() => navigate('/doctor')}>
              Back to Overview
            </Button>
          }
        />

        {loading ? (
          <PageSkeleton cards={2} showChart={false} />
        ) : (
          <>
            {unread.length > 0 && (
              <Card className="border-red-200 bg-red-50/40">
                <CardHeader
                  title={`Unread Alerts (${unread.length})`}
                  description="High or low glucose notifications requiring review."
                  action={
                    <Badge variant="danger" dot>
                      Action needed
                    </Badge>
                  }
                />
                <div className="space-y-3">
                  {unread.map((n) => {
                    const isHigh = n.type === 'critical-high';
                    return (
                      <div
                        key={n.id}
                        className="flex flex-col gap-3 rounded-xl border border-red-100 bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <div
                            className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                              isHigh
                                ? 'bg-red-50 text-red-600 ring-1 ring-red-100'
                                : 'bg-amber-50 text-amber-600 ring-1 ring-amber-100'
                            }`}
                          >
                            {isHigh ? (
                              <TrendingUp className="h-4 w-4" />
                            ) : (
                              <TrendingDown className="h-4 w-4" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <Badge variant={isHigh ? 'danger' : 'warning'}>
                                {isHigh ? 'High Alert' : 'Low Alert'}
                              </Badge>
                              <span className="text-xs text-slate-400">
                                {formatDate(n.createdAt)} · {formatTime(n.createdAt)}
                              </span>
                            </div>
                            <p className="mt-1 text-sm font-medium text-slate-900">{n.message}</p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {n.patientId && (
                            <Button
                              size="xs"
                              variant="secondary"
                              icon={Eye}
                              onClick={() => navigate(`/doctor/patient/${n.patientId}`)}
                            >
                              Patient Chart
                            </Button>
                          )}
                          <Button
                            size="xs"
                            variant="mint"
                            icon={CheckCircle2}
                            loading={markingId === n.id}
                            onClick={() => handleMarkRead(n.id)}
                          >
                            Mark Read
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </Card>
            )}

            <Card>
              <CardHeader
                title={read.length > 0 ? `Reviewed History (${read.length})` : 'Notification History'}
                description="Previously acknowledged patient reading notifications."
              />

              {notifications.length === 0 ? (
                <EmptyState
                  icon={Bell}
                  title="No notifications yet"
                  description="Alerts from linked patients will appear here when reading thresholds are triggered."
                />
              ) : read.length === 0 ? (
                <EmptyState
                  icon={AlertTriangle}
                  title="No reviewed alerts yet"
                  description="Mark unread alerts above as read once you have reviewed the patient's chart."
                />
              ) : (
                <div className="divide-y divide-slate-100">
                  {read.map((n) => {
                    const isHigh = n.type === 'critical-high';
                    return (
                      <div
                        key={n.id}
                        className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0 opacity-80"
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <div
                            className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                              isHigh ? 'bg-red-50 text-red-500' : 'bg-amber-50 text-amber-500'
                            }`}
                          >
                            {isHigh ? (
                              <TrendingUp className="h-3.5 w-3.5" />
                            ) : (
                              <TrendingDown className="h-3.5 w-3.5" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm text-slate-700">{n.message}</p>
                            <p className="mt-0.5 text-xs text-slate-400">
                              {formatDate(n.createdAt)} · {formatTime(n.createdAt)}
                            </p>
                          </div>
                        </div>
                        {n.patientId && (
                          <Button
                            size="xs"
                            variant="ghost"
                            onClick={() => navigate(`/doctor/patient/${n.patientId}`)}
                          >
                            View Patient
                          </Button>
                        )}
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
