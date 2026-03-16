// ============================================
// GlycoTrack AI - Doctor Patient View
// Doctor views a specific patient's data
// ============================================

import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Droplets,
  Activity,
  Pill,
  FileText,
  Send,
  TrendingUp,
  TrendingDown,
  Target,
  Video,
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
import LoadingSpinner from '../components/LoadingSpinner';
import { glucoseService } from '../services/glucoseService';
import { notesService } from '../services/notesService';
import { requestService } from '../services/requestService';
import { formatDate, formatTime, getGlucoseStatus } from '../utils/helpers';
import API from '../services/api';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler);

export default function DoctorPatientView() {
  const { patientId } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [patient, setPatient] = useState(null);
  const [readings, setReadings] = useState([]);
  const [stats, setStats] = useState(null);
  const [notes, setNotes] = useState([]);
  const [newNote, setNewNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadPatientData();
  }, [patientId]);

  const loadPatientData = async () => {
    try {
      const [patientsRes, readingsRes, statsRes, notesRes] = await Promise.all([
        requestService.getLinkedPatients(),
        API.get(`/glucose/patient/${patientId}`),
        API.get(`/glucose/patient/${patientId}/stats`),
        notesService.getPatientNotes(patientId),
      ]);

      const foundPatient = patientsRes.data.find((p) => p.id === patientId);
      setPatient(foundPatient);
      setReadings(readingsRes.data);
      setStats(statsRes.data);
      setNotes(notesRes.data);
    } catch (err) {
      toast.error('Failed to load patient data.');
    } finally {
      setLoading(false);
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!newNote.trim()) return;
    setSubmitting(true);
    try {
      await notesService.createNote(patientId, newNote.trim());
      toast.success('Note added successfully.');
      setNewNote('');
      const notesRes = await notesService.getPatientNotes(patientId);
      setNotes(notesRes.data);
    } catch {
      toast.error('Failed to add note.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex h-full items-center justify-center">
          <LoadingSpinner size="lg" text="Loading patient data..." />
        </div>
      </DashboardLayout>
    );
  }

  if (!patient) {
    return (
      <DashboardLayout>
        <div className="flex h-full flex-col items-center justify-center">
          <p className="text-gray-500">Patient not found or not linked.</p>
          <button onClick={() => navigate('/doctor')} className="mt-4 text-primary-600 hover:underline text-sm">
            Back to Dashboard
          </button>
        </div>
      </DashboardLayout>
    );
  }

  // Chart data — last 14 days of readings
  const sortedReadings = [...readings].sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp)).slice(-56);
  const chartData = {
    labels: sortedReadings.map((r) => formatDate(r.timestamp)),
    datasets: [
      {
        label: 'Glucose (mg/dL)',
        data: sortedReadings.map((r) => r.value),
        borderColor: 'rgb(59, 130, 246)',
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        fill: true,
        tension: 0.4,
        pointRadius: 3,
      },
      {
        label: 'Target Max',
        data: sortedReadings.map(() => patient.targetMax || 180),
        borderColor: 'rgba(239, 68, 68, 0.4)',
        borderDash: [5, 5],
        pointRadius: 0,
        fill: false,
      },
      {
        label: 'Target Min',
        data: sortedReadings.map(() => patient.targetMin || 70),
        borderColor: 'rgba(34, 197, 94, 0.4)',
        borderDash: [5, 5],
        pointRadius: 0,
        fill: false,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'top' },
    },
    scales: {
      y: { min: 40, max: 350, title: { display: true, text: 'mg/dL' } },
    },
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 animate-fade-in">
        {/* Back Button & Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate('/doctor')}
              className="rounded-xl bg-gray-100 p-2 text-gray-600 hover:bg-gray-200 transition-colors"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{patient.name}</h1>
              <p className="text-sm text-gray-500">
                {patient.diabetesType} &middot; Target: {patient.targetMin}-{patient.targetMax} mg/dL
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              // Find an appointment for this patient to start a call
              navigate(`/video-call/quick-${patientId}`);
            }}
            className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
          >
            <Video className="h-4 w-4" />
            Start Video Call
          </button>
        </div>

        {/* Stats Cards */}
        {stats && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-gray-100 text-center">
              <Droplets className="mx-auto h-6 w-6 text-blue-500" />
              <p className="mt-2 text-xl font-bold text-gray-900">{stats.average || '-'}</p>
              <p className="text-xs text-gray-500">Avg Glucose</p>
            </div>
            <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-gray-100 text-center">
              <Target className="mx-auto h-6 w-6 text-green-500" />
              <p className="mt-2 text-xl font-bold text-gray-900">{stats.timeInRange}%</p>
              <p className="text-xs text-gray-500">Time in Range</p>
            </div>
            <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-gray-100 text-center">
              <TrendingUp className="mx-auto h-6 w-6 text-red-500" />
              <p className="mt-2 text-xl font-bold text-gray-900">{stats.high}</p>
              <p className="text-xs text-gray-500">High Readings</p>
            </div>
            <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-gray-100 text-center">
              <TrendingDown className="mx-auto h-6 w-6 text-yellow-500" />
              <p className="mt-2 text-xl font-bold text-gray-900">{stats.low}</p>
              <p className="text-xs text-gray-500">Low Readings</p>
            </div>
          </div>
        )}

        {/* Glucose Chart */}
        <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gray-100">
          <h2 className="mb-4 text-lg font-semibold text-gray-900 flex items-center gap-2">
            <Droplets className="h-5 w-5 text-blue-500" />
            Glucose Trend
          </h2>
          <div className="h-72">
            <Line data={chartData} options={chartOptions} />
          </div>
        </div>

        {/* Recent Readings Table */}
        <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gray-100">
          <h2 className="mb-4 text-lg font-semibold text-gray-900">Recent Readings</h2>
          <div className="overflow-x-auto max-h-64">
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="rounded-l-lg px-4 py-2.5 text-left font-medium text-gray-600">Date</th>
                  <th className="px-4 py-2.5 text-left font-medium text-gray-600">Time</th>
                  <th className="px-4 py-2.5 text-left font-medium text-gray-600">Value</th>
                  <th className="px-4 py-2.5 text-left font-medium text-gray-600">Type</th>
                  <th className="rounded-r-lg px-4 py-2.5 text-left font-medium text-gray-600">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {readings.slice(0, 20).map((r) => {
                  const status = getGlucoseStatus(r.value, patient.targetMin, patient.targetMax);
                  return (
                    <tr key={r.id} className="hover:bg-gray-50">
                      <td className="px-4 py-2.5 text-gray-900">{formatDate(r.timestamp)}</td>
                      <td className="px-4 py-2.5 text-gray-600">{formatTime(r.timestamp)}</td>
                      <td className="px-4 py-2.5 font-semibold text-gray-900">{r.value} mg/dL</td>
                      <td className="px-4 py-2.5 text-gray-600">{r.type}</td>
                      <td className="px-4 py-2.5">
                        <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${status.bg} ${status.color}`}>
                          {status.label}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Doctor Notes Section */}
        <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gray-100">
          <h2 className="mb-4 text-lg font-semibold text-gray-900 flex items-center gap-2">
            <FileText className="h-5 w-5 text-healthcare" />
            Doctor Notes
          </h2>

          {/* Add note form */}
          <form onSubmit={handleAddNote} className="mb-4">
            <div className="flex gap-2">
              <textarea
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
                placeholder="Write a note for this patient..."
                rows={2}
                className="flex-1 rounded-xl border border-gray-200 px-4 py-2.5 text-sm focus:border-primary-400 focus:ring-2 focus:ring-primary-100 resize-none"
              />
              <button
                type="submit"
                disabled={submitting || !newNote.trim()}
                className="self-end rounded-xl bg-primary-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-primary-700 disabled:opacity-50 transition-colors"
              >
                <Send className="h-4 w-4" />
              </button>
            </div>
          </form>

          {/* Notes list */}
          {notes.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-4">No notes yet.</p>
          ) : (
            <div className="space-y-3 max-h-64 overflow-y-auto">
              {notes.map((n) => (
                <div key={n.id} className="rounded-xl bg-gray-50 p-3">
                  <p className="text-sm text-gray-800">{n.note}</p>
                  <div className="mt-2 flex items-center gap-2 text-xs text-gray-500">
                    <span className="font-medium">{n.doctorName}</span>
                    <span>&middot;</span>
                    <span>{formatDate(n.createdAt)} {formatTime(n.createdAt)}</span>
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
