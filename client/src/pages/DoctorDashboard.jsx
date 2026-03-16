// ============================================
// GlycoTrack AI - Doctor Dashboard
// Telemedicine overview for doctors
// ============================================

import React, { useState, useEffect } from 'react';
import {
  Users,
  UserCheck,
  Clock,
  Bell,
  AlertTriangle,
  Calendar,
  FileText,
  Video,
  ChevronRight,
  Stethoscope,
  Activity,
  Droplets,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import DashboardLayout from '../components/DashboardLayout';
import LoadingSpinner from '../components/LoadingSpinner';
import { useAuth } from '../context/AuthContext';
import { requestService } from '../services/requestService';
import { appointmentService } from '../services/appointmentService';
import { notificationService } from '../services/notificationService';
import { formatDate, formatTime } from '../utils/helpers';

export default function DoctorDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [linkedPatients, setLinkedPatients] = useState([]);
  const [requests, setRequests] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const [patientsRes, requestsRes, appointmentsRes, notifRes] = await Promise.all([
        requestService.getLinkedPatients(),
        requestService.getDoctorRequests(),
        appointmentService.getDoctorAppointments(),
        notificationService.getUnreadCount(),
      ]);
      setLinkedPatients(patientsRes.data);
      setRequests(requestsRes.data);
      setAppointments(appointmentsRes.data);
      setUnreadCount(notifRes.data.unreadNotifications + notifRes.data.pendingRequests);

      // Load full notifications
      const fullNotif = await notificationService.getDoctorNotifications();
      setNotifications(fullNotif.data);
    } catch (err) {
      toast.error('Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  };

  const handleRequestAction = async (id, status) => {
    try {
      await requestService.updateStatus(id, status);
      toast.success(`Request ${status}.`);
      loadDashboardData();
    } catch {
      toast.error('Failed to update request.');
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex h-full items-center justify-center">
          <LoadingSpinner size="lg" text="Loading Doctor Dashboard..." />
        </div>
      </DashboardLayout>
    );
  }

  const pendingRequests = requests.filter((r) => r.status === 'pending');
  const todayAppointments = appointments.filter(
    (a) => a.date === new Date().toISOString().split('T')[0] && a.status !== 'cancelled'
  );
  const upcomingAppointments = appointments.filter(
    (a) => new Date(`${a.date}T${a.time}`) >= new Date() && a.status === 'scheduled'
  ).slice(0, 5);
  const criticalAlerts = notifications.filter((n) => !n.read);

  return (
    <DashboardLayout>
      <div className="space-y-6 animate-fade-in">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Doctor Dashboard</h1>
            <p className="mt-1 text-sm text-gray-500">
              Welcome, {user?.name} &middot; {user?.specialization} &middot; {user?.doctorUniqueId}
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => navigate('/doctor/appointments')}
              className="flex items-center gap-2 rounded-xl bg-primary-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-primary-700 transition-colors"
            >
              <Calendar className="h-4 w-4" />
              Appointments
            </button>
            <button
              onClick={() => navigate('/doctor/notifications')}
              className="relative flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-medium text-gray-700 shadow-sm ring-1 ring-gray-200 hover:bg-gray-50 transition-colors"
            >
              <Bell className="h-4 w-4" />
              Alerts
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            icon={Users}
            label="Total Patients"
            value={linkedPatients.length}
            color="blue"
          />
          <StatCard
            icon={Clock}
            label="Pending Requests"
            value={pendingRequests.length}
            color={pendingRequests.length > 0 ? 'yellow' : 'green'}
          />
          <StatCard
            icon={Calendar}
            label="Today's Appointments"
            value={todayAppointments.length}
            color="purple"
          />
          <StatCard
            icon={AlertTriangle}
            label="Critical Alerts"
            value={criticalAlerts.length}
            color={criticalAlerts.length > 0 ? 'red' : 'green'}
          />
        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Pending Requests */}
          <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gray-100">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                <UserCheck className="h-5 w-5 text-primary-600" />
                Patient Requests
              </h2>
              {pendingRequests.length > 0 && (
                <span className="rounded-full bg-yellow-100 px-2.5 py-0.5 text-xs font-semibold text-yellow-700">
                  {pendingRequests.length} Pending
                </span>
              )}
            </div>
            {pendingRequests.length === 0 ? (
              <p className="text-sm text-gray-400 text-center py-6">No pending requests.</p>
            ) : (
              <div className="space-y-3 max-h-64 overflow-y-auto">
                {pendingRequests.map((r) => (
                  <div key={r.id} className="flex items-center justify-between rounded-xl bg-gray-50 p-3">
                    <div>
                      <p className="text-sm font-semibold text-gray-900">{r.patientName}</p>
                      <p className="text-xs text-gray-500">{r.patientEmail} &middot; {r.diabetesType}</p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleRequestAction(r.id, 'approved')}
                        className="rounded-lg bg-green-100 px-3 py-1.5 text-xs font-medium text-green-700 hover:bg-green-200 transition-colors"
                      >
                        Approve
                      </button>
                      <button
                        onClick={() => handleRequestAction(r.id, 'rejected')}
                        className="rounded-lg bg-red-100 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-200 transition-colors"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Upcoming Appointments */}
          <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gray-100">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                <Calendar className="h-5 w-5 text-purple-600" />
                Upcoming Appointments
              </h2>
              <button
                onClick={() => navigate('/doctor/appointments')}
                className="text-xs font-medium text-primary-600 hover:underline"
              >
                View All
              </button>
            </div>
            {upcomingAppointments.length === 0 ? (
              <p className="text-sm text-gray-400 text-center py-6">No upcoming appointments.</p>
            ) : (
              <div className="space-y-3 max-h-64 overflow-y-auto">
                {upcomingAppointments.map((a) => (
                  <div key={a.id} className="flex items-center justify-between rounded-xl bg-gray-50 p-3">
                    <div>
                      <p className="text-sm font-semibold text-gray-900">{a.patientName}</p>
                      <p className="text-xs text-gray-500">{formatDate(a.date)} &middot; {a.time} &middot; {a.type}</p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => navigate(`/video-call/${a.id}`)}
                        className="rounded-lg bg-blue-100 p-2 text-blue-700 hover:bg-blue-200 transition-colors"
                        title="Start Video Call"
                      >
                        <Video className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => navigate(`/doctor/patient/${a.patientId}`)}
                        className="rounded-lg bg-gray-100 p-2 text-gray-600 hover:bg-gray-200 transition-colors"
                        title="View Patient"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Linked Patients */}
          <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gray-100 lg:col-span-2">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                <Stethoscope className="h-5 w-5 text-healthcare" />
                My Patients
              </h2>
              <span className="text-xs text-gray-500">{linkedPatients.length} linked</span>
            </div>
            {linkedPatients.length === 0 ? (
              <p className="text-sm text-gray-400 text-center py-8">No linked patients yet. Patients can send you a connection request.</p>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {linkedPatients.map((p) => (
                  <div
                    key={p.id}
                    onClick={() => navigate(`/doctor/patient/${p.id}`)}
                    className="cursor-pointer rounded-xl border border-gray-100 bg-gray-50 p-4 hover:shadow-md hover:border-primary-200 transition-all"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-100 text-sm font-bold text-primary-700">
                        {p.name?.charAt(0)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="truncate text-sm font-semibold text-gray-900">{p.name}</p>
                        <p className="text-xs text-gray-500">{p.diabetesType}</p>
                      </div>
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <div className="flex items-center gap-1.5 text-xs text-gray-600">
                        <Droplets className="h-3.5 w-3.5 text-blue-500" />
                        <span>{p.latestGlucose ? `${p.latestGlucose} mg/dL` : 'N/A'}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-gray-600">
                        <Activity className="h-3.5 w-3.5 text-green-500" />
                        <span>Adherence: {p.medicationAdherence}%</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recent Alerts */}
          {criticalAlerts.length > 0 && (
            <div className="rounded-2xl bg-red-50 p-6 shadow-sm ring-1 ring-red-100 lg:col-span-2">
              <h2 className="mb-4 text-lg font-semibold text-red-900 flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-red-600" />
                Critical Alerts
              </h2>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {criticalAlerts.slice(0, 5).map((n) => (
                  <div key={n.id} className="rounded-xl bg-white p-3 ring-1 ring-red-100">
                    <p className="text-sm font-medium text-gray-900">{n.message}</p>
                    <p className="mt-1 text-xs text-gray-500">{formatDate(n.createdAt)} {formatTime(n.createdAt)}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}

function StatCard({ icon: Icon, label, value, color }) {
  const colors = {
    blue: 'bg-blue-100 text-blue-600',
    green: 'bg-green-100 text-green-600',
    yellow: 'bg-yellow-100 text-yellow-600',
    red: 'bg-red-100 text-red-600',
    purple: 'bg-purple-100 text-purple-600',
  };
  return (
    <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gray-100">
      <div className="flex items-center gap-3">
        <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${colors[color]}`}>
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <p className="text-2xl font-bold text-gray-900">{value}</p>
          <p className="text-xs font-medium text-gray-500">{label}</p>
        </div>
      </div>
    </div>
  );
}
