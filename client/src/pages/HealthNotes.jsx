import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { StickyNote, Plus, Edit3, Trash2, Search, Calendar } from 'lucide-react';
import toast from 'react-hot-toast';
import DashboardLayout from '../components/DashboardLayout';
import ErrorBanner from '../components/ErrorBanner';
import EmptyState from '../components/EmptyState';
import ConfirmModal from '../components/ConfirmModal';
import {
  PageHeader,
  Card,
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
import { healthNoteService } from '../services/healthNoteService';
import { formatDate, toLocalDateString, extractErrorMessage } from '../utils/helpers';

const NOTE_CATEGORIES = [
  'General',
  'Symptoms',
  'Diet',
  'Activity',
  'Medication',
  'Doctor Questions',
];

const CATEGORY_VARIANT = {
  General: 'neutral',
  Symptoms: 'danger',
  Diet: 'success',
  Activity: 'warning',
  Medication: 'teal',
  'Doctor Questions': 'teal',
};

function createDefaultForm() {
  return {
    title: '',
    content: '',
    category: 'General',
    noteDate: toLocalDateString(new Date()),
  };
}

export default function HealthNotes() {
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [categoryFilter, setCategoryFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(createDefaultForm);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchNotes = useCallback(async () => {
    setError('');
    setLoading(true);
    try {
      const params = {};
      if (categoryFilter) params.category = categoryFilter;
      const { data } = await healthNoteService.getAll(params);
      setNotes(data || []);
    } catch (err) {
      const msg = extractErrorMessage(err, 'Failed to load health notes.');
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [categoryFilter]);

  useEffect(() => {
    fetchNotes();
  }, [fetchNotes]);

  const openCreateModal = () => {
    setEditingId(null);
    setForm(createDefaultForm());
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (note) => {
    setEditingId(note.id);
    setForm({
      title: note.title || '',
      content: note.content || '',
      category: note.category || 'General',
      noteDate: note.noteDate || toLocalDateString(new Date()),
    });
    setFormError('');
    setModalOpen(true);
  };

  const closeModal = () => {
    if (submitting) return;
    setModalOpen(false);
    setEditingId(null);
    setFormError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!form.title.trim() || !form.content.trim()) {
      setFormError('Both title and note content are required.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        title: form.title.trim(),
        content: form.content.trim(),
        category: form.category,
        noteDate: form.noteDate,
      };

      if (editingId) {
        await healthNoteService.update(editingId, payload);
        toast.success('Health note updated.');
      } else {
        await healthNoteService.create(payload);
        toast.success('Health note saved.');
      }

      setForm(createDefaultForm());
      setEditingId(null);
      setModalOpen(false);
      fetchNotes();
    } catch (err) {
      const msg = extractErrorMessage(err, 'Failed to save health note.');
      setFormError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await healthNoteService.remove(deleteTarget.id);
      toast.success('Health note deleted.');
      setDeleteTarget(null);
      fetchNotes();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to delete health note.'));
    } finally {
      setDeleting(false);
    }
  };

  const filteredNotes = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return notes.filter((n) => {
      if (query && !`${n.title} ${n.content}`.toLowerCase().includes(query)) {
        return false;
      }
      const noteDay = n.noteDate || (n.createdAt ? n.createdAt.slice(0, 10) : '');
      if (startDate && noteDay && noteDay < startDate) return false;
      if (endDate && noteDay && noteDay > endDate) return false;
      return true;
    });
  }, [notes, searchTerm, startDate, endDate]);

  const hasActiveFilters = Boolean(categoryFilter || searchTerm.trim() || startDate || endDate);

  const doctorQuestionCount = useMemo(
    () => notes.filter((n) => n.category === 'Doctor Questions').length,
    [notes]
  );

  return (
    <DashboardLayout title="Health Notes">
      <div className="space-y-6">
        {error && <ErrorBanner message={error} onRetry={fetchNotes} />}

        <PageHeader
          title="Personal Health Notes"
          description="Keep private notes on symptoms, routines, meals, or questions for your next consultation."
          actions={
            <Button icon={Plus} onClick={openCreateModal}>
              New Note
            </Button>
          }
        />

        {loading ? (
          <PageSkeleton cards={3} showChart={false} />
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <StatCard
                label="Total Notes"
                value={notes.length}
                meta="Private to your account"
                icon={StickyNote}
                tone="teal"
              />
              <StatCard
                label="Showing"
                value={filteredNotes.length}
                meta={hasActiveFilters ? 'Matching current filters' : 'All recorded notes'}
                icon={Search}
                tone="neutral"
              />
              <StatCard
                label="Doctor Questions"
                value={doctorQuestionCount}
                meta="Topics saved for check-ups"
                icon={Calendar}
                tone="mint"
              />
            </div>

            {/* Search & Filter Toolbar */}
            <Card padding="p-4">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="w-full lg:max-w-sm">
                  <Input
                    aria-label="Search health notes"
                    icon={Search}
                    placeholder="Search note title or content..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1.5">
                    <label htmlFor="notes-from" className="text-xs font-medium text-slate-500">
                      From
                    </label>
                    <input
                      id="notes-from"
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:border-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-600/20"
                    />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <label htmlFor="notes-to" className="text-xs font-medium text-slate-500">
                      To
                    </label>
                    <input
                      id="notes-to"
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:border-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-600/20"
                    />
                  </div>
                  {hasActiveFilters && (
                    <Button
                      size="xs"
                      variant="subtle"
                      onClick={() => {
                        setCategoryFilter('');
                        setSearchTerm('');
                        setStartDate('');
                        setEndDate('');
                      }}
                    >
                      Clear
                    </Button>
                  )}
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => setCategoryFilter('')}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                    categoryFilter === ''
                      ? 'bg-primary-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  All Categories
                </button>
                {NOTE_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(categoryFilter === cat ? '' : cat)}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                      categoryFilter === cat
                        ? 'bg-primary-600 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </Card>

            {/* Notes Grid */}
            {filteredNotes.length === 0 ? (
              <Card>
                <EmptyState
                  icon={StickyNote}
                  title={hasActiveFilters ? 'No matching notes' : 'No health notes yet'}
                  description={
                    hasActiveFilters
                      ? 'Try clearing your search, date range, or category filter.'
                      : 'Create your first note to document symptoms, triggers, or reminders for upcoming visits.'
                  }
                  actionLabel={hasActiveFilters ? undefined : 'New Note'}
                  onAction={hasActiveFilters ? undefined : openCreateModal}
                />
              </Card>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {filteredNotes.map((note) => (
                  <Card key={note.id} className="flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <Badge variant={CATEGORY_VARIANT[note.category] || 'neutral'}>
                            {note.category}
                          </Badge>
                          <h3 className="mt-2 text-base font-semibold text-slate-900 break-words">
                            {note.title}
                          </h3>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => openEditModal(note)}
                            aria-label={`Edit note ${note.title}`}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(note)}
                            aria-label={`Delete note ${note.title}`}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      <p className="mt-2.5 whitespace-pre-wrap text-sm leading-relaxed text-slate-600">
                        {note.content}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-400">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5" />
                        Note date: {formatDate(note.noteDate || note.createdAt)}
                      </span>
                      {note.createdAt && (
                        <span>Added {formatDate(note.createdAt)}</span>
                      )}
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {/* Create / Edit Note Modal */}
      <Modal
        open={modalOpen}
        onClose={closeModal}
        title={editingId ? 'Edit Health Note' : 'New Health Note'}
        description="Notes are visible only on your personal account."
        closeDisabled={submitting}
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={closeModal} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" form="health-note-form" loading={submitting}>
              {editingId ? 'Update Note' : 'Save Note'}
            </Button>
          </>
        }
      >
        <form id="health-note-form" onSubmit={handleSubmit} className="space-y-4">
          {formError && <ErrorBanner message={formError} />}

          <Input
            label="Title"
            required
            placeholder="e.g., Morning energy levels & breakfast notes"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              label="Category"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            >
              {NOTE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </Select>
            <DateInput
              label="Date"
              required
              value={form.noteDate}
              onChange={(e) => setForm({ ...form, noteDate: e.target.value })}
            />
          </div>

          <Textarea
            label="Note Content"
            required
            rows={5}
            placeholder="Record observations, routines, symptoms, or questions for your clinician..."
            value={form.content}
            onChange={(e) => setForm({ ...form, content: e.target.value })}
          />
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Health Note"
        message={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.title}"? This action cannot be undone.`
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
