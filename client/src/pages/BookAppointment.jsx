import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Calendar,
  Clock,
  User,
  Plus,
  Video,
  CheckCircle2,
  XCircle,
  Stethoscope,
  Edit3,
  Trash2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import DashboardLayout from '../components/DashboardLayout';
import ErrorBanner from '../components/ErrorBanner';
import EmptyState from '../components/EmptyState';
import ConfirmModal from '../components/ConfirmModal';
import {
  PageHeader,
  Card,
  CardHeader,
  StatCard,
  Badge,
  Button,
  Input,
  DateInput,
  Select,
  Textarea,
  Modal,
  PageSkeleton,
} from '../components/ui';
import { appointmentService } from '../services/appointmentService';
import { requestService } from '../services/requestService';
import { formatDate, toLocalDateString, extractErrorMessage } from '../utils/helpers';

const APPOINTMENT_TYPES = [
  'Consultation',
  'Follow-up',
  'Check-up',
  'Lab Review',
  'Emergency',
  'Report Review',
  'Other',
];

const STATUS_BADGE = {
  scheduled: { variant: 'teal', label: 'Scheduled' },
  'in-progress': { variant: 'warning', label: 'In Progress' },
  completed: { variant: 'success', label: 'Completed' },
  cancelled: { variant: 'neutral', label: 'Cancelled' },
};

function createDefaultForm() {
  return {
    mode: 'personal',
    doctorId: '',
    doctorName: '',
    date: toLocalDateString(new Date()),
    time: '10:00',
    type: 'Consultation',
    notes: '',
  };
}

function isUpcomingAppointment(appt) {
  if (appt.status === 'cancelled' || appt.status === 'completed') return false;
  const dt = new Date(`${appt.date}T${appt.time}:00`);
  return dt >= new Date();
}

export default function BookAppointment() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [doctors, setDoctors] = useState([]);
  const [requests, setRequests] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [allDoctors, setAllDoctors] = useState([]);

  const [tab, setTab] = useState('upcoming');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingAppt, setEditingAppt] = useState(null);
  const [form, setForm] = useState(createDefaultForm);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sendingRequestId, setSendingRequestId] = useState('');

  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setError('');
    setLoading(true);
    try {
      const [reqRes, apptRes, docsRes] = await Promise.all([
        requestService.getPatientRequests(),
        appointmentService.getPatientAppointments(),
        requestService.getAllDoctors(),
      ]);
      const reqList = reqRes.data || [];
      const docList = docsRes.data || [];
      setRequests(reqList);
      setAppointments(apptRes.data || []);
      setAllDoctors(docList);

      const approvedIds = reqList.filter((r) => r.status === 'approved').map((r) => r.doctorId);
      setDoctors(docList.filter((d) => approvedIds.includes(d.id)));
    } catch (err) {
      const msg = extractErrorMessage(err, 'Failed to load appointments.');
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreateModal = () => {
    setEditingAppt(null);
    setForm({
      ...createDefaultForm(),
      mode: doctors.length > 0 ? 'linked' : 'personal',
      doctorId: doctors[0]?.id || '',
    });
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (appt) => {
    setEditingAppt(appt);
    setForm({
      mode: appt.doctorId ? 'linked' : 'personal',
      doctorId: appt.doctorId || '',
      doctorName: appt.doctorName || '',
      date: appt.date,
      time: appt.time,
      type: appt.type || 'Consultation',
      notes: appt.notes || '',
    });
    setFormError('');
    setModalOpen(true);
  };

  const closeModal = () => {
    if (submitting) return;
    setModalOpen(false);
    setEditingAppt(null);
    setFormError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!form.date || !form.time) {
      setFormError('Appointment date and time are required.');
      return;
    }

    if (!editingAppt) {
      if (form.mode === 'linked' && !form.doctorId) {
        setFormError('Please select a linked doctor or switch to Personal Appointment.');
        return;
      }
      if (form.mode === 'personal' && form.doctorName.trim().length < 2) {
        setFormError('Doctor name must be at least 2 characters.');
        return;
      }
    } else if (!editingAppt.doctorId && form.doctorName.trim().length < 2) {
      setFormError('Doctor name must be at least 2 characters.');
      return;
    }

    setSubmitting(true);
    try {
      if (editingAppt) {
        const updatePayload = {
          date: form.date,
          time: form.time,
          type: form.type,
          notes: form.notes.trim(),
        };
        if (!editingAppt.doctorId) {
          updatePayload.doctorName = form.doctorName.trim();
        }
        await appointmentService.update(editingAppt.id, updatePayload);
        toast.success('Appointment updated.');
      } else {
        const createPayload = {
          date: form.date,
          time: form.time,
          type: form.type,
          notes: form.notes.trim(),
        };
        if (form.mode === 'linked') {
          createPayload.doctorId = form.doctorId;
        } else {
          createPayload.doctorName = form.doctorName.trim();
        }
        await appointmentService.create(createPayload);
        toast.success('Appointment scheduled.');
      }

      setModalOpen(false);
      setEditingAppt(null);
      setForm(createDefaultForm());
      loadData();
    } catch (err) {
      const msg = extractErrorMessage(err, 'Failed to save appointment.');
      setFormError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await appointmentService.updateStatus(cancelTarget.id, 'cancelled');
      toast.success('Appointment cancelled.');
      setCancelTarget(null);
      loadData();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to cancel appointment.'));
    } finally {
      setCancelling(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await appointmentService.remove(deleteTarget.id);
      toast.success('Appointment deleted.');
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to delete appointment.'));
    } finally {
      setDeleting(false);
    }
  };

  const handleSendRequest = async (doctorId) => {
    setSendingRequestId(doctorId);
    try {
      await requestService.sendRequest(doctorId);
      toast.success('Connection request sent to doctor.');
      loadData();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to send request.'));
    } finally {
      setSendingRequestId('');
    }
  };

  const upcomingAppointments = appointments.filter(isUpcomingAppointment);
  const pastAppointments = appointments.filter((a) => !isUpcomingAppointment(a));
  const displayedAppointments = tab === 'upcoming' ? upcomingAppointments : pastAppointments;

  const pendingRequests = requests.filter((r) => r.status === 'pending');
  const requestedDoctorIds = requests
    .filter((r) => r.status !== 'rejected')
    .map((r) => r.doctorId);
  const unlinkedDoctors = allDoctors.filter((d) => !requestedDoctorIds.includes(d.id));

  return (
    <DashboardLayout title="Appointments">
      <div className="space-y-6">
        {error && <ErrorBanner message={error} onRetry={loadData} />}

        <PageHeader
          title="Doctor Appointments"
          description="Schedule personal visits or book telemedicine video consultations with linked providers."
          actions={
            <Button icon={Plus} onClick={openCreateModal}>
              New Appointment
            </Button>
          }
        />

        {loading ? (
          <PageSkeleton cards={3} showChart={false} />
        ) : (
          <>
            {/* Summary Strip */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <StatCard
                label="Upcoming Visits"
                value={upcomingAppointments.length}
                meta="Active & scheduled"
                icon={Calendar}
                tone="teal"
              />
              <StatCard
                label="Linked Doctors"
                value={doctors.length}
                meta="Approved for telemedicine"
                icon={Stethoscope}
                tone="mint"
              />
              <StatCard
                label="Past & Cancelled"
                value={pastAppointments.length}
                meta={`${pendingRequests.length} pending connection(s)`}
                icon={Clock}
                tone="neutral"
              />
            </div>

            {/* Appointments List */}
            <Card>
              <CardHeader
                title="Appointment Schedule"
                description="Manage visit dates, launch telemedicine calls, or update details."
                action={
                  <div
                    role="tablist"
                    aria-label="Appointment filter"
                    className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={tab === 'upcoming'}
                      onClick={() => setTab('upcoming')}
                      className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                        tab === 'upcoming'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Upcoming ({upcomingAppointments.length})
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={tab === 'past'}
                      onClick={() => setTab('past')}
                      className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                        tab === 'past'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Past & Cancelled ({pastAppointments.length})
                    </button>
                  </div>
                }
              />

              {displayedAppointments.length === 0 ? (
                <EmptyState
                  icon={Calendar}
                  title={tab === 'upcoming' ? 'No upcoming appointments' : 'No past appointments'}
                  description={
                    tab === 'upcoming'
                      ? 'Schedule a personal doctor visit or connect with a registered telemedicine provider below.'
                      : 'Completed, past, or cancelled appointments will appear here.'
                  }
                  actionLabel={tab === 'upcoming' ? 'New Appointment' : undefined}
                  onAction={tab === 'upcoming' ? openCreateModal : undefined}
                />
              ) : (
                <div className="divide-y divide-slate-100">
                  {displayedAppointments.map((appt) => {
                    const statusCfg = STATUS_BADGE[appt.status] || {
                      variant: 'neutral',
                      label: appt.status,
                    };
                    const isCancelled = appt.status === 'cancelled';

                    return (
                      <div
                        key={appt.id}
                        className={`flex flex-col gap-4 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between ${
                          isCancelled ? 'opacity-65' : ''
                        }`}
                      >
                        <div className="flex items-start gap-3.5 min-w-0">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-700 ring-1 ring-primary-100">
                            {appt.doctorId ? (
                              <Video className="h-5 w-5" />
                            ) : (
                              <User className="h-5 w-5" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="text-sm font-semibold text-slate-900 truncate">
                                {appt.doctorName}
                              </p>
                              <Badge variant={appt.doctorId ? 'teal' : 'neutral'}>
                                {appt.doctorId ? 'Linked Telemedicine' : 'Personal'}
                              </Badge>
                              <Badge variant={statusCfg.variant} dot>
                                {statusCfg.label}
                              </Badge>
                            </div>
                            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                              <span className="inline-flex items-center gap-1">
                                <Calendar className="h-3.5 w-3.5 text-slate-400" />
                                {formatDate(appt.date)}
                              </span>
                              <span className="inline-flex items-center gap-1 tabular-nums">
                                <Clock className="h-3.5 w-3.5 text-slate-400" />
                                {appt.time}
                              </span>
                              <span className="text-slate-400">&middot;</span>
                              <span className="font-medium text-slate-600">{appt.type}</span>
                            </div>
                            {appt.notes && (
                              <p className="mt-1.5 text-xs text-slate-500 line-clamp-2">
                                {appt.notes}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0 sm:justify-end">
                          {appt.status === 'scheduled' && appt.doctorId && (
                            <Button
                              size="xs"
                              variant="primary"
                              icon={Video}
                              onClick={() => navigate(`/video-call/${appt.id}`)}
                            >
                              Join Call
                            </Button>
                          )}

                          {appt.status === 'scheduled' && (
                            <Button
                              size="xs"
                              variant="secondary"
                              icon={XCircle}
                              onClick={() => setCancelTarget(appt)}
                            >
                              Cancel
                            </Button>
                          )}

                          {appt.status === 'completed' && (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 mr-1">
                              <CheckCircle2 className="h-4 w-4" />
                              Done
                            </span>
                          )}

                          <button
                            type="button"
                            onClick={() => openEditModal(appt)}
                            aria-label={`Edit appointment with ${appt.doctorName}`}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>

                          <button
                            type="button"
                            onClick={() => setDeleteTarget(appt)}
                            aria-label={`Delete appointment with ${appt.doctorName}`}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>

            {/* Telemedicine Doctor Linking Directory */}
            {(unlinkedDoctors.length > 0 || pendingRequests.length > 0 || doctors.length > 0) && (
              <Card>
                <CardHeader
                  title="Telemedicine Providers"
                  description="Connect with registered clinicians on GlycoTrack-AI for linked appointments and video consultations."
                />

                <div className="space-y-5">
                  {doctors.length > 0 && (
                    <div>
                      <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Connected Providers ({doctors.length})
                      </p>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {doctors.map((d) => (
                          <div
                            key={d.id}
                            className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50/50 px-3.5 py-2.5"
                          >
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-slate-900 truncate">
                                {d.name}
                              </p>
                              <p className="text-xs text-slate-600 truncate">
                                {d.specialization} &middot; {d.hospitalName}
                              </p>
                            </div>
                            <Badge variant="success" dot>
                              Linked
                            </Badge>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {pendingRequests.length > 0 && (
                    <div>
                      <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Pending Connection Requests
                      </p>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        {pendingRequests.map((r) => (
                          <div
                            key={r.id}
                            className="flex items-center justify-between rounded-lg border border-amber-200 bg-amber-50/60 px-3.5 py-2.5"
                          >
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-slate-900 truncate">
                                {r.doctorName}
                              </p>
                              <p className="text-xs text-slate-600 truncate">
                                {r.specialization} &middot; {r.hospitalName}
                              </p>
                            </div>
                            <Badge variant="warning" dot>
                              Pending
                            </Badge>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {unlinkedDoctors.length > 0 && (
                    <div>
                      <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Available Doctors Directory
                      </p>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        {unlinkedDoctors.map((d) => (
                          <div
                            key={d.id}
                            className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50/60 p-3.5"
                          >
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-slate-900 truncate">
                                {d.name}
                              </p>
                              <p className="text-xs text-slate-500 truncate">
                                {d.specialization} &middot; {d.hospitalName}
                              </p>
                              {d.doctorUniqueId && (
                                <p className="mt-0.5 text-[11px] font-medium text-slate-400">
                                  ID: {d.doctorUniqueId}
                                </p>
                              )}
                            </div>
                            <Button
                              size="xs"
                              variant="secondary"
                              loading={sendingRequestId === d.id}
                              onClick={() => handleSendRequest(d.id)}
                            >
                              Connect
                            </Button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </Card>
            )}
          </>
        )}
      </div>

      {/* Create / Edit Appointment Modal */}
      <Modal
        open={modalOpen}
        onClose={closeModal}
        title={editingAppt ? 'Edit Appointment' : 'Schedule Appointment'}
        description={
          editingAppt
            ? 'Update the appointment date, time, or preparation notes.'
            : 'Choose a personal doctor record or a linked telemedicine consultation.'
        }
        closeDisabled={submitting}
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={closeModal} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" form="appointment-form" loading={submitting}>
              {editingAppt ? 'Save Changes' : 'Confirm Appointment'}
            </Button>
          </>
        }
      >
        <form id="appointment-form" onSubmit={handleSubmit} className="space-y-4">
          {formError && <ErrorBanner message={formError} />}

          {!editingAppt && (
            <div>
              <span className="mb-1.5 block text-xs font-medium text-slate-700">
                Appointment Mode
              </span>
              <div className="grid grid-cols-2 gap-2 rounded-lg border border-slate-200 bg-slate-50 p-1">
                <button
                  type="button"
                  onClick={() => setForm({ ...form, mode: 'personal', doctorId: '' })}
                  className={`rounded-md py-2 text-xs font-medium transition-colors ${
                    form.mode === 'personal'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Personal Appointment
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setForm({ ...form, mode: 'linked', doctorId: doctors[0]?.id || '' })
                  }
                  className={`rounded-md py-2 text-xs font-medium transition-colors ${
                    form.mode === 'linked'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Linked Telemedicine ({doctors.length})
                </button>
              </div>
            </div>
          )}

          {(!editingAppt && form.mode === 'linked') || (editingAppt && editingAppt.doctorId) ? (
            editingAppt ? (
              <Input
                label="Linked Telemedicine Doctor"
                value={editingAppt.doctorName}
                disabled
              />
            ) : doctors.length === 0 ? (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                No approved doctors are linked yet. Connect with a provider on the Appointments page
                or switch to <strong>Personal Appointment</strong>.
              </div>
            ) : (
              <Select
                label="Select Linked Doctor"
                required
                value={form.doctorId}
                onChange={(e) => setForm({ ...form, doctorId: e.target.value })}
              >
                <option value="">Choose a doctor...</option>
                {doctors.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.specialization})
                  </option>
                ))}
              </Select>
            )
          ) : (
            <Input
              label="Doctor Name"
              required
              placeholder="e.g., Dr. Kavitha Rajan"
              value={form.doctorName}
              onChange={(e) => setForm({ ...form, doctorName: e.target.value })}
            />
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <DateInput
              label="Date"
              required
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
            />
            <Input
              label="Time"
              type="time"
              required
              value={form.time}
              onChange={(e) => setForm({ ...form, time: e.target.value })}
            />
          </div>

          <Select
            label="Visit Type"
            value={form.type}
            onChange={(e) => setForm({ ...form, type: e.target.value })}
          >
            {APPOINTMENT_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </Select>

          <Textarea
            label="Preparation Notes (optional)"
            placeholder="Questions for the clinician, lab results to discuss, or clinic location..."
            rows={3}
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
          />
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(cancelTarget)}
        title="Cancel Appointment"
        message={
          cancelTarget
            ? `Are you sure you want to cancel your appointment with ${cancelTarget.doctorName} on ${formatDate(cancelTarget.date)}?`
            : ''
        }
        confirmLabel="Yes, Cancel Appointment"
        loading={cancelling}
        onConfirm={handleConfirmCancel}
        onCancel={() => setCancelTarget(null)}
      />

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Appointment"
        message={
          deleteTarget
            ? `Permanently delete the appointment with ${deleteTarget.doctorName} on ${formatDate(deleteTarget.date)}?`
            : ''
        }
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </DashboardLayout>
  );
}
