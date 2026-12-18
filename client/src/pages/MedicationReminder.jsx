// ============================================
// GlycoTrack AI - Medication Management Page
// ============================================

import React, { useState, useEffect, useCallback } from 'react';
import { Pill, Plus, Trash2, Edit3, Check, Clock, AlertCircle, CheckCircle2 } from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import ErrorBanner from '../components/ErrorBanner';
import EmptyState from '../components/EmptyState';
import ConfirmModal from '../components/ConfirmModal';
import {
  Button,
  Input,
  Select,
  Textarea,
  Card,
  CardHeader,
  StatCard,
  Badge,
  Modal,
  PageHeader,
  PageSkeleton,
} from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { medicationService } from '../services/medicationService';
import { toLocalDateString, toLocalTimeString, extractErrorMessage } from '../utils/helpers';
import toast from 'react-hot-toast';

const FREQUENCIES = [
  'Once Daily',
  'Twice Daily',
  'Three Times Daily',
  'Weekly',
  'As Needed',
];

function createDefaultForm() {
  return {
    name: '',
    dosage: '',
    frequency: 'Once Daily',
    scheduledTime: '08:00',
    date: toLocalDateString(new Date()),
    notes: '',
  };
}

export default function MedicationReminder() {
  const { user } = useAuth();
  const [medications, setMedications] = useState([]);
  const [adherence, setAdherence] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({ startDate: '', endDate: '' });

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(createDefaultForm);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchData = useCallback(async () => {
    setError('');
    setLoading(true);
    try {
      const params = {};
      if (filters.startDate) params.startDate = filters.startDate;
      if (filters.endDate) params.endDate = filters.endDate;

      const [medsRes, adhRes] = await Promise.all([
        medicationService.getAll(params),
        medicationService.getAdherence(params),
      ]);
      setMedications(medsRes.data || []);
      setAdherence(adhRes.data);
    } catch (err) {
      const msg = extractErrorMessage(err, 'Failed to load medication schedule.');
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [filters.startDate, filters.endDate]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    if (user?.notificationsEnabled === false || medications.length === 0) return;
    const now = new Date();
    const todayStr = toLocalDateString(now);
    const currentTime = toLocalTimeString(now);
    const dueMeds = medications.filter(
      (m) => !m.taken && m.date === todayStr && m.scheduledTime === currentTime
    );
    dueMeds.forEach((med) => {
      toast(`Scheduled medication due: ${med.name} (${med.dosage || med.dose})`, {
        duration: 5000,
      });
    });
  }, [medications, user?.notificationsEnabled]);

  const openCreateModal = () => {
    setEditingId(null);
    setForm(createDefaultForm());
    setFieldErrors({});
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (med) => {
    setEditingId(med.id);
    setForm({
      name: med.name || '',
      dosage: med.dosage || med.dose || '',
      frequency: med.frequency || 'Once Daily',
      scheduledTime: med.scheduledTime || '08:00',
      date: med.date || toLocalDateString(new Date()),
      notes: med.notes || '',
    });
    setFieldErrors({});
    setFormError('');
    setModalOpen(true);
  };

  const validateForm = () => {
    const errs = {};
    if (!form.name.trim()) errs.name = 'Medication name is required.';
    if (!form.dosage.trim()) errs.dosage = 'Dosage is required.';
    if (!form.date) errs.date = 'Date is required.';
    if (!form.scheduledTime) errs.scheduledTime = 'Scheduled time is required.';
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!validateForm()) return;

    setSubmitting(true);
    try {
      const payload = {
        name: form.name.trim(),
        dosage: form.dosage.trim(),
        frequency: form.frequency,
        scheduledTime: form.scheduledTime,
        date: form.date,
        notes: form.notes.trim(),
      };

      if (editingId) {
        await medicationService.update(editingId, payload);
        toast.success('Medication updated.');
      } else {
        await medicationService.add(payload);
        toast.success('Medication added.');
      }

      setModalOpen(false);
      setEditingId(null);
      fetchData();
    } catch (err) {
      const msg = extractErrorMessage(err, 'Failed to save medication.');
      setFormError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleTaken = async (med) => {
    try {
      await medicationService.markTaken(med.id, !med.taken);
      toast.success(!med.taken ? 'Marked as taken.' : 'Marked as not taken.');
      fetchData();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to update medication status.'));
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await medicationService.remove(deleteTarget.id);
      toast.success('Medication deleted.');
      setDeleteTarget(null);
      fetchData();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to delete medication.'));
    } finally {
      setDeleting(false);
    }
  };

  const today = toLocalDateString(new Date());
  const todayMeds = medications.filter((m) => m.date === today);
  const historyMeds = medications.filter((m) => m.date !== today);

  if (loading) {
    return (
      <DashboardLayout title="Medications">
        <PageSkeleton cards={3} showChart={false} />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Medications">
      <PageHeader
        title="Medication Management"
        description="Manage medication schedules and explicitly track doses taken or pending."
        actions={
          <Button icon={Plus} onClick={openCreateModal}>
            Add Medication
          </Button>
        }
      />

      {error && <ErrorBanner message={error} onRetry={fetchData} />}

      {/* Summary Metrics */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Recorded Adherence"
          value={`${adherence?.adherencePercent ?? 0}%`}
          icon={Pill}
          tone={(adherence?.adherencePercent ?? 0) >= 80 ? 'mint' : 'warning'}
          meta="Percentage marked as taken"
        />
        <StatCard
          label="Marked Taken"
          value={adherence?.taken ?? 0}
          icon={CheckCircle2}
          tone="mint"
          meta="Explicitly confirmed by you"
        />
        <StatCard
          label="Total Scheduled"
          value={adherence?.total ?? 0}
          icon={Clock}
          tone="neutral"
          meta="All scheduled entries in view"
        />
      </div>

      {/* Filters */}
      <Card className="mb-6" padding="p-4">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <input
            type="date"
            value={filters.startDate}
            onChange={(e) => setFilters((p) => ({ ...p, startDate: e.target.value }))}
            aria-label="Filter start date"
            className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs tabular-nums text-slate-700 focus:border-primary-600 focus:outline-none"
          />
          <span className="text-slate-400">to</span>
          <input
            type="date"
            value={filters.endDate}
            onChange={(e) => setFilters((p) => ({ ...p, endDate: e.target.value }))}
            aria-label="Filter end date"
            className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs tabular-nums text-slate-700 focus:border-primary-600 focus:outline-none"
          />
          {(filters.startDate || filters.endDate) && (
            <Button
              variant="ghost"
              size="xs"
              onClick={() => setFilters({ startDate: '', endDate: '' })}
            >
              Reset
            </Button>
          )}
        </div>
      </Card>

      {/* Today's Schedule */}
      <Card className="mb-6">
        <CardHeader
          title={`Today's Schedule (${today})`}
          description="Entries stay pending until you explicitly mark them as taken"
        />
        {todayMeds.length === 0 ? (
          <EmptyState
            icon={Pill}
            title="No medications scheduled for today"
            description="Add a medication entry to keep track of today's schedule."
            actionLabel="Add Medication"
            onAction={openCreateModal}
          />
        ) : (
          <div className="space-y-2.5">
            {todayMeds.map((med) => (
              <div
                key={med.id}
                className={`flex flex-col gap-3 rounded-lg border p-3.5 sm:flex-row sm:items-center sm:justify-between ${
                  med.taken
                    ? 'border-emerald-200/80 bg-emerald-50/40'
                    : 'border-slate-200/90 bg-white'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                      med.taken ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {med.taken ? <Check className="h-4 w-4" /> : <Pill className="h-4 w-4" />}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p
                        className={`text-sm font-semibold ${
                          med.taken ? 'text-slate-500 line-through' : 'text-slate-900'
                        }`}
                      >
                        {med.name}
                      </p>
                      <Badge variant={med.taken ? 'success' : 'warning'} dot>
                        {med.taken ? 'Taken' : 'Not taken'}
                      </Badge>
                    </div>
                    <p className="mt-0.5 text-xs tabular-nums text-slate-500">
                      {med.dosage || med.dose} · {med.frequency || 'Once Daily'} · {med.scheduledTime}
                    </p>
                    {med.notes && <p className="mt-1 text-xs text-slate-600">{med.notes}</p>}
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <Button
                    size="xs"
                    variant={med.taken ? 'secondary' : 'primary'}
                    icon={Check}
                    onClick={() => handleToggleTaken(med)}
                  >
                    {med.taken ? 'Mark not taken' : 'Mark taken'}
                  </Button>
                  <Button
                    variant="ghost"
                    size="xs"
                    icon={Edit3}
                    aria-label="Edit medication"
                    onClick={() => openEditModal(med)}
                  />
                  <Button
                    variant="ghost"
                    size="xs"
                    icon={Trash2}
                    aria-label="Delete medication"
                    onClick={() => setDeleteTarget(med)}
                    className="text-slate-500 hover:bg-red-50 hover:text-red-600"
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Other Dates / History */}
      <Card>
        <CardHeader title={`Schedule History (${historyMeds.length})`} />
        {historyMeds.length === 0 ? (
          <EmptyState
            icon={Clock}
            title="No other scheduled entries"
            description="Medication entries for other dates will appear here."
          />
        ) : (
          <div className="divide-y divide-slate-100">
            {historyMeds.map((med) => (
              <div
                key={med.id}
                className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-2.5">
                  {med.taken ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  ) : (
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  )}
                  <div>
                    <p className="text-sm font-medium text-slate-900">
                      {med.name}{' '}
                      <span className="font-normal text-slate-500">({med.dosage || med.dose})</span>
                    </p>
                    <p className="text-xs text-slate-500">
                      {med.frequency || 'Once Daily'}
                      {med.notes ? ` · ${med.notes}` : ''}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="tabular-nums text-slate-500">
                    {med.date} · {med.scheduledTime}
                  </span>
                  <button type="button" onClick={() => handleToggleTaken(med)}>
                    <Badge variant={med.taken ? 'success' : 'warning'} dot>
                      {med.taken ? 'Taken' : 'Not taken'}
                    </Badge>
                  </button>
                  <Button
                    variant="ghost"
                    size="xs"
                    icon={Edit3}
                    aria-label="Edit medication"
                    onClick={() => openEditModal(med)}
                  />
                  <Button
                    variant="ghost"
                    size="xs"
                    icon={Trash2}
                    aria-label="Delete medication"
                    onClick={() => setDeleteTarget(med)}
                    className="text-slate-500 hover:bg-red-50 hover:text-red-600"
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Add / Edit Medication Modal */}
      <Modal
        open={modalOpen}
        onClose={() => {
          if (!submitting) setModalOpen(false);
        }}
        closeDisabled={submitting}
        title={editingId ? 'Edit Medication' : 'Add Medication'}
        description="Enter medication name, dosage, frequency, and scheduled time."
        footer={
          <>
            <Button variant="secondary" disabled={submitting} onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="med-form" loading={submitting}>
              {editingId ? 'Save changes' : 'Save medication'}
            </Button>
          </>
        }
      >
        <form id="med-form" onSubmit={handleSubmit} noValidate className="space-y-4">
          {formError && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
            >
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Medication name"
              required
              placeholder="e.g., Metformin"
              value={form.name}
              onChange={(e) => {
                setForm((p) => ({ ...p, name: e.target.value }));
                if (fieldErrors.name) setFieldErrors((p) => ({ ...p, name: '' }));
              }}
              error={fieldErrors.name}
            />
            <Input
              label="Dosage"
              required
              placeholder="e.g., 500mg"
              value={form.dosage}
              onChange={(e) => {
                setForm((p) => ({ ...p, dosage: e.target.value }));
                if (fieldErrors.dosage) setFieldErrors((p) => ({ ...p, dosage: '' }));
              }}
              error={fieldErrors.dosage}
            />
          </div>

          <Select
            label="Frequency"
            value={form.frequency}
            onChange={(e) => setForm((p) => ({ ...p, frequency: e.target.value }))}
          >
            {FREQUENCIES.map((freq) => (
              <option key={freq} value={freq}>
                {freq}
              </option>
            ))}
          </Select>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Schedule date"
              type="date"
              required
              value={form.date}
              onChange={(e) => {
                setForm((p) => ({ ...p, date: e.target.value }));
                if (fieldErrors.date) setFieldErrors((p) => ({ ...p, date: '' }));
              }}
              error={fieldErrors.date}
            />
            <Input
              label="Scheduled time"
              type="time"
              required
              value={form.scheduledTime}
              onChange={(e) => {
                setForm((p) => ({ ...p, scheduledTime: e.target.value }));
                if (fieldErrors.scheduledTime) setFieldErrors((p) => ({ ...p, scheduledTime: '' }));
              }}
              error={fieldErrors.scheduledTime}
            />
          </div>

          <Textarea
            label="Notes (optional)"
            rows={2}
            maxLength={500}
            placeholder="e.g., Take with morning meal..."
            value={form.notes}
            onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
          />
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Medication"
        message={deleteTarget ? `Delete ${deleteTarget.name} (${deleteTarget.date})?` : ''}
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </DashboardLayout>
  );
}
