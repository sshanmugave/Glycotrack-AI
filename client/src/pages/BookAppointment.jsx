// ============================================
// GlycoTrack AI - Book Appointment Page
// Patient books appointment with linked doctor
// ============================================

import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Clock,
  User,
  FileText,
  Plus,
  Video,
  CheckCircle2,
  XCircle,
  Stethoscope,
} from 'lucide-react';
import toast from 'react-hot-toast';
import DashboardLayout from '../components/DashboardLayout';
import LoadingSpinner from '../components/LoadingSpinner';
import { appointmentService } from '../services/appointmentService';
import { requestService } from '../services/requestService';
import { formatDate } from '../utils/helpers';

export default function BookAppointment() {
  const [loading, setLoading] = useState(true);
  const [doctors, setDoctors] = useState([]);
  const [requests, setRequests] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ doctorId: '', date: '', time: '', type: 'Consultation', notes: '' });
  const [submitting, setSubmitting] = useState(false);
  const [allDoctors, setAllDoctors] = useState([]);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [reqRes, apptRes, docsRes] = await Promise.all([
        requestService.getPatientRequests(),
        appointmentService.getPatientAppointments(),
        requestService.getAllDoctors(),
      ]);
      setRequests(reqRes.data);
      setAppointments(apptRes.data);
      setAllDoctors(docsRes.data);

      // Linked doctors are those with approved requests
      const approvedDoctorIds = reqRes.data.filter((r) => r.status === 'approved').map((r) => r.doctorId);
      const linkedDocs = docsRes.data.filter((d) => approvedDoctorIds.includes(d.id));
      setDoctors(linkedDocs);
    } catch {
      toast.error('Failed to load data.');
    } finally {
      setLoading(false);
    }
  };

  const handleBookAppointment = async (e) => {
    e.preventDefault();
    if (!form.doctorId || !form.date || !form.time) {
      toast.error('Please fill all required fields.');
      return;
    }
    setSubmitting(true);
    try {
      await appointmentService.create(form);
      toast.success('Appointment booked successfully!');
      setShowForm(false);
      setForm({ doctorId: '', date: '', time: '', type: 'Consultation', notes: '' });
      const res = await appointmentService.getPatientAppointments();
      setAppointments(res.data);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to book appointment.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelAppointment = async (id) => {
    try {
      await appointmentService.updateStatus(id, 'cancelled');
      toast.success('Appointment cancelled.');
      const res = await appointmentService.getPatientAppointments();
      setAppointments(res.data);
    } catch {
      toast.error('Failed to cancel appointment.');
    }
  };

  const handleSendRequest = async (doctorId) => {
    try {
      await requestService.sendRequest(doctorId);
      toast.success('Request sent to doctor!');
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to send request.');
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

  // Find doctors without a request yet
  const requestedDoctorIds = requests.map((r) => r.doctorId);
  const unlinkedDoctors = allDoctors.filter((d) => !requestedDoctorIds.includes(d.id));

  return (
    <DashboardLayout>
      <div className="space-y-6 animate-fade-in">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Appointments</h1>
            <p className="mt-1 text-sm text-gray-500">Book and manage appointments with your doctor.</p>
          </div>
          {doctors.length > 0 && (
            <button
              onClick={() => setShowForm(!showForm)}
              className="flex items-center gap-2 rounded-xl bg-primary-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-primary-700 transition-colors"
            >
              <Plus className="h-4 w-4" />
              Book Appointment
            </button>
          )}
        </div>

        {/* Book Appointment Form */}
        {showForm && (
          <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gray-100 animate-slide-up">
            <h2 className="mb-4 text-lg font-semibold text-gray-900">New Appointment</h2>
            <form onSubmit={handleBookAppointment} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">Doctor *</label>
                <select
                  value={form.doctorId}
                  onChange={(e) => setForm((p) => ({ ...p, doctorId: e.target.value }))}
                  className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm focus:border-primary-400 focus:ring-2 focus:ring-primary-100"
                  required
                >
                  <option value="">Select a doctor</option>
                  {doctors.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} — {d.specialization}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">Type</label>
                <select
                  value={form.type}
                  onChange={(e) => setForm((p) => ({ ...p, type: e.target.value }))}
                  className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm focus:border-primary-400 focus:ring-2 focus:ring-primary-100"
                >
                  <option>Consultation</option>
                  <option>Follow-up</option>
                  <option>Emergency</option>
                  <option>Report Review</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">Date *</label>
                <input
                  type="date"
                  value={form.date}
                  onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))}
                  min={new Date().toISOString().split('T')[0]}
                  className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm focus:border-primary-400 focus:ring-2 focus:ring-primary-100"
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">Time *</label>
                <input
                  type="time"
                  value={form.time}
                  onChange={(e) => setForm((p) => ({ ...p, time: e.target.value }))}
                  className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm focus:border-primary-400 focus:ring-2 focus:ring-primary-100"
                  required
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-sm font-medium text-gray-700">Notes</label>
                <textarea
                  value={form.notes}
                  onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
                  placeholder="Describe reason for appointment..."
                  rows={2}
                  className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm focus:border-primary-400 focus:ring-2 focus:ring-primary-100 resize-none"
                />
              </div>
              <div className="flex gap-3 sm:col-span-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-primary-600 px-6 py-2.5 text-sm font-medium text-white hover:bg-primary-700 disabled:opacity-50 transition-colors"
                >
                  {submitting ? 'Booking...' : 'Book Appointment'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="rounded-xl bg-gray-100 px-6 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-200 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Find & Link with Doctors */}
        {(doctors.length === 0 || unlinkedDoctors.length > 0) && (
          <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gray-100">
            <h2 className="mb-4 text-lg font-semibold text-gray-900 flex items-center gap-2">
              <Stethoscope className="h-5 w-5 text-healthcare" />
              {doctors.length === 0 ? 'Connect with a Doctor' : 'Find More Doctors'}
            </h2>
            {doctors.length === 0 && (
              <p className="mb-4 text-sm text-gray-500">Link with a doctor to book appointments and receive telemedicine care.</p>
            )}

            {/* My Requests Status */}
            {requests.filter((r) => r.status === 'pending').length > 0 && (
              <div className="mb-4 space-y-2">
                <p className="text-sm font-medium text-gray-700">Pending Requests:</p>
                {requests.filter((r) => r.status === 'pending').map((r) => (
                  <div key={r.id} className="flex items-center justify-between rounded-xl bg-yellow-50 p-3 ring-1 ring-yellow-100">
                    <div>
                      <p className="text-sm font-semibold text-gray-900">{r.doctorName}</p>
                      <p className="text-xs text-gray-500">{r.specialization} &middot; {r.hospitalName}</p>
                    </div>
                    <span className="rounded-full bg-yellow-100 px-2.5 py-0.5 text-xs font-semibold text-yellow-700">Pending</span>
                  </div>
                ))}
              </div>
            )}

            {/* Available Doctors */}
            {unlinkedDoctors.length > 0 && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {unlinkedDoctors.map((d) => (
                  <div key={d.id} className="flex items-center justify-between rounded-xl bg-gray-50 p-4">
                    <div>
                      <p className="text-sm font-semibold text-gray-900">{d.name}</p>
                      <p className="text-xs text-gray-500">{d.specialization} &middot; {d.hospitalName}</p>
                      <p className="text-xs text-gray-400 mt-0.5">ID: {d.doctorUniqueId}</p>
                    </div>
                    <button
                      onClick={() => handleSendRequest(d.id)}
                      className="rounded-lg bg-primary-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-primary-700 transition-colors"
                    >
                      Connect
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Appointments List */}
        <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gray-100">
          <h2 className="mb-4 text-lg font-semibold text-gray-900 flex items-center gap-2">
            <Calendar className="h-5 w-5 text-primary-600" />
            My Appointments
          </h2>
          {appointments.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-8">No appointments yet. Book one above!</p>
          ) : (
            <div className="space-y-3">
              {appointments.map((a) => (
                <div key={a.id} className={`rounded-xl border p-4 ${a.status === 'cancelled' ? 'opacity-60' : 'border-gray-100'}`}>
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-100 text-primary-700">
                        <User className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-gray-900">{a.doctorName}</p>
                        <p className="text-xs text-gray-500 flex items-center gap-2">
                          <Calendar className="h-3 w-3" /> {formatDate(a.date)}
                          <Clock className="h-3 w-3 ml-1" /> {a.time}
                          <span className="ml-1">&middot; {a.type}</span>
                        </p>
                        {a.notes && <p className="mt-1 text-xs text-gray-400">{a.notes}</p>}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusColors[a.status]}`}>
                        {a.status}
                      </span>
                      {a.status === 'scheduled' && (
                        <>
                          <button
                            onClick={() => window.open(`/video-call/${a.id}`, '_self')}
                            className="rounded-lg bg-blue-100 p-2 text-blue-700 hover:bg-blue-200 transition-colors"
                            title="Join Video Call"
                          >
                            <Video className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleCancelAppointment(a.id)}
                            className="rounded-lg bg-red-100 p-2 text-red-700 hover:bg-red-200 transition-colors"
                            title="Cancel"
                          >
                            <XCircle className="h-4 w-4" />
                          </button>
                        </>
                      )}
                      {a.status === 'completed' && (
                        <CheckCircle2 className="h-5 w-5 text-green-500" />
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
