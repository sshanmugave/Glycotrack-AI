import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Droplets,
  Send,
  TrendingUp,
  TrendingDown,
  Target,
  Video,
  FileText,
  Download,
} from 'lucide-react';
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
  Textarea,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableHeader,
  TableCell,
  PageSkeleton,
} from '../components/ui';
import { glucoseService } from '../services/glucoseService';
import { notesService } from '../services/notesService';
import { requestService } from '../services/requestService';
import { CHART_COLORS, createBaseChartOptions } from '../utils/chartTheme';
import { formatDate, formatTime, getGlucoseStatus, extractErrorMessage } from '../utils/helpers';
import { generateDoctorPatientReportPDF } from '../utils/pdfReport';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler);

export default function DoctorPatientView() {
  const { patientId } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [patient, setPatient] = useState(null);
  const [readings, setReadings] = useState([]);
  const [stats, setStats] = useState(null);
  const [notes, setNotes] = useState([]);
  const [newNote, setNewNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);

  const loadPatientData = useCallback(async () => {
    setError('');
    setLoading(true);
    try {
      const [patientsRes, readingsRes, statsRes, notesRes] = await Promise.all([
        requestService.getLinkedPatients(),
        glucoseService.getPatientReadings(patientId),
        glucoseService.getPatientStats(patientId),
        notesService.getPatientNotes(patientId),
      ]);

      const foundPatient = (patientsRes.data || []).find((p) => p.id === patientId);
      setPatient(foundPatient || null);
      setReadings(readingsRes.data || []);
      setStats(statsRes.data);
      setNotes(notesRes.data || []);
    } catch (err) {
      const msg = extractErrorMessage(err, 'Failed to load patient data.');
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [patientId]);

  useEffect(() => {
    loadPatientData();
  }, [loadPatientData]);

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!newNote.trim()) return;
    setSubmitting(true);
    try {
      await notesService.createNote(patientId, newNote.trim());
      toast.success('Clinician note added.');
      setNewNote('');
      const notesRes = await notesService.getPatientNotes(patientId);
      setNotes(notesRes.data || []);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to add note.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleExportPatientPDF = async () => {
    if (!patient) return;
    setExportingPdf(true);
    try {
      await generateDoctorPatientReportPDF({ patient, stats, readings, notes });
      toast.success('Patient report PDF downloaded.');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to generate patient report PDF.'));
    } finally {
      setExportingPdf(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout title="Patient Chart">
        <PageSkeleton cards={4} showChart />
      </DashboardLayout>
    );
  }

  if (!patient) {
    return (
      <DashboardLayout title="Patient Chart">
        <div className="space-y-4">
          {error && <ErrorBanner message={error} onRetry={loadPatientData} />}
          <Card>
            <EmptyState
              icon={Droplets}
              title="Patient record unavailable"
              description="This patient is not linked to your account or authorization is pending."
              actionLabel="Back to Doctor Overview"
              onAction={() => navigate('/doctor')}
            />
          </Card>
        </div>
      </DashboardLayout>
    );
  }

  const targetMin = patient.targetMin || 70;
  const targetMax = patient.targetMax || 180;

  const sortedReadings = [...readings]
    .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp))
    .slice(-56);

  const chartData = {
    labels: sortedReadings.map((r) => formatDate(r.timestamp)),
    datasets: [
      {
        label: 'Glucose (mg/dL)',
        data: sortedReadings.map((r) => r.value),
        borderColor: CHART_COLORS.teal,
        backgroundColor: CHART_COLORS.tealSoft,
        borderWidth: 2,
        fill: true,
        tension: 0.35,
        pointRadius: 3,
        pointHoverRadius: 5,
        pointBackgroundColor: CHART_COLORS.teal,
      },
      {
        label: 'Reference Max',
        data: sortedReadings.map(() => targetMax),
        borderColor: 'rgba(220, 38, 38, 0.45)',
        borderWidth: 1.5,
        borderDash: [5, 5],
        pointRadius: 0,
        fill: false,
      },
      {
        label: 'Reference Min',
        data: sortedReadings.map(() => targetMin),
        borderColor: 'rgba(5, 150, 105, 0.45)',
        borderWidth: 1.5,
        borderDash: [5, 5],
        pointRadius: 0,
        fill: false,
      },
    ],
  };

  const chartOptions = createBaseChartOptions({
    yMin: 40,
    yMax: 350,
    yTitle: 'mg/dL',
    showLegend: true,
    unit: 'mg/dL',
  });

  return (
    <DashboardLayout title={`Patient · ${patient.name}`}>
      <div className="space-y-6">
        {error && <ErrorBanner message={error} onRetry={loadPatientData} />}

        <PageHeader
          title={patient.name}
          description={`${patient.diabetesType || 'Patient'} · Target: ${targetMin}–${targetMax} mg/dL · Medication Taken: ${patient.medicationAdherence ?? 0}%`}
          actions={
            <>
              <Button variant="secondary" icon={ArrowLeft} onClick={() => navigate('/doctor')}>
                Back
              </Button>
              <Button
                variant="secondary"
                icon={Download}
                loading={exportingPdf}
                onClick={handleExportPatientPDF}
              >
                Export Report
              </Button>
              <Button icon={Video} onClick={() => navigate(`/video-call/quick-${patientId}`)}>
                Start Video Call
              </Button>
            </>
          }
        />

        {stats && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Average Glucose"
              value={stats.average ? stats.average : '—'}
              unit={stats.average ? 'mg/dL' : ''}
              meta={`${stats.total ?? 0} total reading(s)`}
              icon={Droplets}
              tone="teal"
            />
            <StatCard
              label="Within Reference"
              value={`${stats.timeInRange ?? 0}%`}
              meta={`${targetMin}–${targetMax} mg/dL`}
              icon={Target}
              tone="mint"
            />
            <StatCard
              label="Above Reference"
              value={stats.high ?? 0}
              meta="High reading entries"
              icon={TrendingUp}
              tone={(stats.high ?? 0) > 0 ? 'warning' : 'neutral'}
            />
            <StatCard
              label="Below Reference"
              value={stats.low ?? 0}
              meta="Low reading entries"
              icon={TrendingDown}
              tone={(stats.low ?? 0) > 0 ? 'danger' : 'neutral'}
            />
          </div>
        )}

        {/* Glucose Trend Chart */}
        <Card>
          <CardHeader
            title="Patient Glucose Trend"
            description="Recorded readings plotted alongside configured reference bounds."
          />
          {sortedReadings.length === 0 ? (
            <EmptyState
              icon={Droplets}
              title="No glucose readings yet"
              description="This patient has not recorded any glucose entries."
            />
          ) : (
            <div className="h-72 w-full">
              <Line data={chartData} options={chartOptions} />
            </div>
          )}
        </Card>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Recent Readings */}
          <Card className="lg:col-span-7">
            <CardHeader
              title="Recent Glucose Readings"
              description="Latest 20 readings logged by the patient."
            />
            {readings.length === 0 ? (
              <EmptyState
                icon={Droplets}
                title="No readings logged"
                description="Readings will appear here as soon as the patient records them."
              />
            ) : (
              <Table>
                <TableHead>
                  <TableRow>
                    <TableHeader>Date & Time</TableHeader>
                    <TableHeader>Value</TableHeader>
                    <TableHeader>Context</TableHeader>
                    <TableHeader>Status</TableHeader>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {readings.slice(0, 20).map((r) => {
                    const status = getGlucoseStatus(r.value, targetMin, targetMax);
                    return (
                      <TableRow key={r.id}>
                        <TableCell className="whitespace-nowrap text-slate-600">
                          {formatDate(r.timestamp)} · {formatTime(r.timestamp)}
                        </TableCell>
                        <TableCell className="font-semibold tabular-nums text-slate-900">
                          {r.value} mg/dL
                        </TableCell>
                        <TableCell>{r.type}</TableCell>
                        <TableCell>
                          <Badge variant={status.variant} dot>
                            {status.label}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </Card>

          {/* Doctor Notes */}
          <Card className="lg:col-span-5">
            <CardHeader
              title="Doctor Notes"
              description="Shared clinician notes visible on this patient's dashboard."
            />

            <form onSubmit={handleAddNote} className="space-y-3 mb-5">
              <Textarea
                label="Add Note for Patient"
                placeholder="Write a clear clinical observation or follow-up note..."
                rows={3}
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
              />
              <div className="flex justify-end">
                <Button
                  type="submit"
                  size="sm"
                  icon={Send}
                  loading={submitting}
                  disabled={!newNote.trim()}
                >
                  Post Note
                </Button>
              </div>
            </form>

            {notes.length === 0 ? (
              <EmptyState
                icon={FileText}
                title="No clinician notes yet"
                description="Notes added above are shared with the patient immediately."
              />
            ) : (
              <div className="max-h-72 space-y-2.5 overflow-y-auto pr-1">
                {notes.map((n) => (
                  <div
                    key={n.id}
                    className="rounded-lg border border-slate-200 bg-slate-50/70 p-3"
                  >
                    <p className="text-sm leading-relaxed text-slate-800">{n.note}</p>
                    <p className="mt-2 text-xs text-slate-500">
                      <span className="font-medium text-slate-700">{n.doctorName}</span> &middot;{' '}
                      {formatDate(n.createdAt)} · {formatTime(n.createdAt)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
