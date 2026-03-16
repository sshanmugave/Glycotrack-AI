// ============================================
// GlycoTrack AI - Doctor Appointments Page
// Doctor manages their appointments
// ============================================

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Calendar,
  Clock,
  User,
  Video,
  CheckCircle2,
  XCircle,
  ArrowLeft,
  Filter,
} from 'lucide-react';
import toast from 'react-hot-toast';
import DashboardLayout from '../components/DashboardLayout';
import LoadingSpinner from '../components/LoadingSpinner';
import { appointmentService } from '../services/appointmentService';
import { formatDate } from '../utils/helpers';

export default function DoctorAppointments() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [appointments, setAppointments] = useState([]);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    loadAppointments();
  }, []);

  const loadAppointments = async () => {
    try {
      const res = await appointmentService.getDoctorAppointments();
      setAppointments(res.data);
    } catch {
      toast.error('Failed to load appointments.');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateStatus = async (id, status) => {
    try {
      await appointmentService.updateStatus(id, status);
      toast.success(`Appointment ${status}.`);
      loadAppointments();
    } catch {
      toast.error('Failed to update appointment.');
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex h-full items-center justify-center">
          <LoadingSpinner size="lg" text="Loading appointments..." />
        </div>
      </DashboardLayout>
    );
  }

  const statusColors = {
    scheduled: 'bg-blue-100 text-blue-700',
    'in-progress': 'bg-yellow-100 text-yellow-700',
    completed: 'bg-green-100 text-green-700',
    cancelled: 'bg-gray-100 text-gray-500',
  };

  const filteredAppointments = filter === 'all'
    ? appointments
    : appointments.filter((a) => a.status === filter);

  const today = new Date().toISOString().split('T')[0];
  const todayAppts = appointments.filter((a) => a.date === today && a.status !== 'cancelled');
  const upcomingAppts = appointments.filter(
    (a) => a.date > today && a.status === 'scheduled'
  );

  return (
    <DashboardLayout>
      <div className="space-y-6 animate-fade-in">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate('/doctor')}
              className="rounded-xl bg-gray-100 p-2 text-gray-600 hover:bg-gray-200 transition-colors"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Appointments</h1>
              <p className="text-sm text-gray-500">
                {todayAppts.length} today &middot; {upcomingAppts.length} upcoming
              </p>
            </div>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex gap-2 overflow-x-auto">
          {['all', 'scheduled', 'in-progress', 'completed', 'cancelled'].map((status) => (
            <button
              key={status}
              onClick={() => setFilter(status)}
              className={`whitespace-nowrap rounded-full px-4 py-2 text-xs font-medium transition-colors ${
                filter === status
                  ? 'bg-primary-600 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {status.charAt(0).toUpperCase() + status.slice(1)}
              {status !== 'all' && ` (${appointments.filter((a) => a.status === status).length})`}
            </button>
          ))}
        </div>

        {/* Appointments Grid */}
        {filteredAppointments.length === 0 ? (
          <div className="rounded-2xl bg-white p-12 shadow-sm ring-1 ring-gray-100 text-center">
            <Calendar className="mx-auto h-12 w-12 text-gray-300" />
            <p className="mt-3 text-sm text-gray-400">No appointments found.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredAppointments.map((a) => (
              <div
                key={a.id}
                className={`rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gray-100 transition-all hover:shadow-md ${
                  a.status === 'cancelled' ? 'opacity-60' : ''
                }`}
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-100 text-primary-700 font-bold">
                      {a.patientName?.charAt(0)}
                    </div>
                    <div>
                      <p className="text-base font-semibold text-gray-900">{a.patientName}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-3 text-sm text-gray-500">
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5" />
                          {formatDate(a.date)}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" />
                          {a.time}
                        </span>
                        <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs">{a.type}</span>
                      </div>
                      {a.notes && <p className="mt-1.5 text-xs text-gray-400">{a.notes}</p>}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusColors[a.status]}`}>
                      {a.status}
                    </span>

                    {a.status === 'scheduled' && (
                      <>
                        <button
                          onClick={() => navigate(`/video-call/${a.id}`)}
                          className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 transition-colors"
                        >
                          <Video className="h-3.5 w-3.5" />
                          Start Call
                        </button>
                        <button
                          onClick={() => handleUpdateStatus(a.id, 'completed')}
                          className="rounded-lg bg-green-100 p-2 text-green-700 hover:bg-green-200 transition-colors"
                          title="Mark Complete"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleUpdateStatus(a.id, 'cancelled')}
                          className="rounded-lg bg-red-100 p-2 text-red-700 hover:bg-red-200 transition-colors"
                          title="Cancel"
                        >
                          <XCircle className="h-4 w-4" />
                        </button>
                      </>
                    )}

                    <button
                      onClick={() => navigate(`/doctor/patient/${a.patientId}`)}
                      className="rounded-lg bg-gray-100 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-200 transition-colors"
                    >
                      View Patient
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
