// ============================================
// GlycoTrack AI - Reports Page
// Generate and download PDF reports
// ============================================

import React, { useState, useEffect } from 'react';
import { FileText, Download, Calendar, RefreshCw } from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import LoadingSpinner from '../components/LoadingSpinner';
import { glucoseService } from '../services/glucoseService';
import { medicationService } from '../services/medicationService';
import { activityService } from '../services/activityService';
import { mealService } from '../services/mealService';
import toast from 'react-hot-toast';

export default function Reports() {
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [reportData, setReportData] = useState(null);

  useEffect(() => {
    fetchReportData();
  }, []);

  const fetchReportData = async () => {
    try {
      const [statsRes, glucoseRes, adhRes, activityRes, mealsRes] = await Promise.all([
        glucoseService.getStats(),
        glucoseService.getAll(),
        medicationService.getAdherence(),
        activityService.getWeeklyStats(),
        mealService.getAll(),
      ]);
      setReportData({
        stats: statsRes.data,
        glucose: glucoseRes.data,
        adherence: adhRes.data,
        activity: activityRes.data,
        meals: mealsRes.data,
      });
    } catch (err) {
      toast.error('Failed to load report data');
    } finally {
      setLoading(false);
    }
  };

  const generatePDF = async () => {
    setGenerating(true);
    try {
      // Dynamic import of jsPDF
      const { default: jsPDF } = await import('jspdf');
      await import('jspdf-autotable');

      const doc = new jsPDF();
      const now = new Date().toLocaleDateString('en-US', {
        year: 'numeric', month: 'long', day: 'numeric',
      });

      // Header
      doc.setFillColor(14, 165, 233);
      doc.rect(0, 0, 210, 40, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(22);
      doc.text('GlycoTrack AI', 15, 18);
      doc.setFontSize(10);
      doc.text('Diabetes Self-Management Report', 15, 26);
      doc.text(`Generated: ${now}`, 15, 33);

      // Section: Glucose Summary
      doc.setTextColor(0, 0, 0);
      doc.setFontSize(14);
      doc.text('Glucose Summary', 15, 52);

      const stats = reportData.stats;
      doc.autoTable({
        startY: 56,
        head: [['Metric', 'Value']],
        body: [
          ['Average Glucose', `${stats.average} mg/dL`],
          ['Time in Range', `${stats.timeInRange}%`],
          ['HbA1c Estimate', `${stats.hba1cEstimate}%`],
          ['High Readings', `${stats.high}`],
          ['Low Readings', `${stats.low}`],
          ['Total Readings', `${stats.total}`],
          ['Target Range', `${stats.targetMin} - ${stats.targetMax} mg/dL`],
        ],
        theme: 'striped',
        headStyles: { fillColor: [14, 165, 233] },
        margin: { left: 15, right: 15 },
      });

      // Section: Recent Glucose Readings
      const lastY1 = doc.lastAutoTable.finalY + 10;
      doc.setFontSize(14);
      doc.text('Recent Glucose Readings', 15, lastY1);

      const glucoseRows = reportData.glucose.slice(0, 10).map((g) => [
        `${g.value} mg/dL`,
        g.type,
        new Date(g.timestamp).toLocaleString(),
      ]);

      doc.autoTable({
        startY: lastY1 + 4,
        head: [['Value', 'Type', 'Date/Time']],
        body: glucoseRows,
        theme: 'striped',
        headStyles: { fillColor: [14, 165, 233] },
        margin: { left: 15, right: 15 },
      });

      // Section: Medication Adherence
      const lastY2 = doc.lastAutoTable.finalY + 10;
      if (lastY2 > 250) doc.addPage();
      const adhY = lastY2 > 250 ? 20 : lastY2;

      doc.setFontSize(14);
      doc.text('Medication Adherence', 15, adhY);

      doc.autoTable({
        startY: adhY + 4,
        head: [['Metric', 'Value']],
        body: [
          ['Adherence Rate', `${reportData.adherence.adherencePercent}%`],
          ['Medications Taken', `${reportData.adherence.taken}`],
          ['Total Scheduled', `${reportData.adherence.total}`],
        ],
        theme: 'striped',
        headStyles: { fillColor: [139, 92, 246] },
        margin: { left: 15, right: 15 },
      });

      // Section: Activity Summary
      const lastY3 = doc.lastAutoTable.finalY + 10;
      doc.setFontSize(14);
      doc.text('Activity Summary', 15, lastY3);

      doc.autoTable({
        startY: lastY3 + 4,
        head: [['Metric', 'Value']],
        body: [
          ['Total Minutes (week)', `${reportData.activity.totalMinutes}`],
          ['Avg Minutes/Day', `${reportData.activity.avgMinutesPerDay}`],
          ['Sessions This Week', `${reportData.activity.sessionsThisWeek}`],
        ],
        theme: 'striped',
        headStyles: { fillColor: [249, 115, 22] },
        margin: { left: 15, right: 15 },
      });

      // Section: Carb Intake
      const lastY4 = doc.lastAutoTable.finalY + 10;
      if (lastY4 > 250) doc.addPage();
      const carbY = lastY4 > 250 ? 20 : lastY4;

      doc.setFontSize(14);
      doc.text('Recent Meal Log', 15, carbY);

      const mealRows = reportData.meals.slice(0, 10).map((m) => [
        m.name,
        `${m.carbs}g`,
        new Date(m.timestamp).toLocaleString(),
      ]);

      doc.autoTable({
        startY: carbY + 4,
        head: [['Meal', 'Carbs', 'Date/Time']],
        body: mealRows,
        theme: 'striped',
        headStyles: { fillColor: [16, 185, 129] },
        margin: { left: 15, right: 15 },
      });

      // Footer
      const pageCount = doc.internal.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.setTextColor(150);
        doc.text(
          `GlycoTrack AI - Page ${i} of ${pageCount} - This is a mock report for demonstration purposes only.`,
          15,
          doc.internal.pageSize.height - 10
        );
      }

      doc.save(`GlycoTrack-Report-${new Date().toISOString().split('T')[0]}.pdf`);
      toast.success('Report downloaded!');
    } catch (err) {
      console.error(err);
      toast.error('Failed to generate report');
    } finally {
      setGenerating(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout title="Reports">
        <LoadingSpinner />
      </DashboardLayout>
    );
  }

  const stats = reportData?.stats;
  const adherence = reportData?.adherence;
  const activity = reportData?.activity;

  return (
    <DashboardLayout title="Reports">
      {/* Report Header */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Health Report</h3>
          <p className="text-sm text-gray-500">
            <Calendar className="mr-1 inline h-4 w-4" />
            Generated from your tracked data
          </p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={fetchReportData}
            className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition-all hover:bg-gray-50"
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </button>
          <button
            onClick={generatePDF}
            disabled={generating}
            className="flex items-center gap-2 rounded-xl bg-primary-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-primary-200 transition-all hover:bg-primary-700 disabled:opacity-60"
          >
            <Download className="h-4 w-4" />
            {generating ? 'Generating...' : 'Download PDF'}
          </button>
        </div>
      </div>

      {/* Report Preview */}
      <div className="space-y-6">
        {/* Glucose Summary */}
        <div className="rounded-2xl bg-white p-6 shadow-sm">
          <h4 className="mb-4 flex items-center gap-2 text-base font-semibold text-gray-900">
            <span className="h-3 w-3 rounded-full bg-blue-500" />
            Glucose Summary
          </h4>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="rounded-xl bg-blue-50 p-4">
              <p className="text-xs text-gray-500">Average</p>
              <p className="text-xl font-bold text-gray-900">{stats?.average} mg/dL</p>
            </div>
            <div className="rounded-xl bg-green-50 p-4">
              <p className="text-xs text-gray-500">Time in Range</p>
              <p className="text-xl font-bold text-green-600">{stats?.timeInRange}%</p>
            </div>
            <div className="rounded-xl bg-purple-50 p-4">
              <p className="text-xs text-gray-500">HbA1c Estimate</p>
              <p className="text-xl font-bold text-purple-600">{stats?.hba1cEstimate}%</p>
            </div>
            <div className="rounded-xl bg-red-50 p-4">
              <p className="text-xs text-gray-500">High/Low</p>
              <p className="text-xl font-bold text-red-600">{stats?.high}/{stats?.low}</p>
            </div>
          </div>
        </div>

        {/* Medication & Activity */}
        <div className="grid gap-6 sm:grid-cols-2">
          <div className="rounded-2xl bg-white p-6 shadow-sm">
            <h4 className="mb-4 flex items-center gap-2 text-base font-semibold text-gray-900">
              <span className="h-3 w-3 rounded-full bg-purple-500" />
              Medication Adherence
            </h4>
            <div className="text-center">
              <p className="text-4xl font-bold text-purple-600">{adherence?.adherencePercent}%</p>
              <p className="mt-1 text-sm text-gray-500">
                {adherence?.taken} of {adherence?.total} taken
              </p>
              <div className="mx-auto mt-3 h-3 w-full max-w-xs overflow-hidden rounded-full bg-gray-100">
                <div
                  className="h-full rounded-full bg-purple-500 transition-all"
                  style={{ width: `${adherence?.adherencePercent}%` }}
                />
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-white p-6 shadow-sm">
            <h4 className="mb-4 flex items-center gap-2 text-base font-semibold text-gray-900">
              <span className="h-3 w-3 rounded-full bg-orange-500" />
              Activity Summary
            </h4>
            <div className="text-center">
              <p className="text-4xl font-bold text-orange-600">{activity?.totalMinutes} min</p>
              <p className="mt-1 text-sm text-gray-500">
                {activity?.sessionsThisWeek} sessions • {activity?.avgMinutesPerDay} min/day avg
              </p>
              <div className="mx-auto mt-3 h-3 w-full max-w-xs overflow-hidden rounded-full bg-gray-100">
                <div
                  className="h-full rounded-full bg-orange-500 transition-all"
                  style={{ width: `${Math.min(100, ((activity?.totalMinutes || 0) / 150) * 100)}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Recent Readings Table */}
        <div className="rounded-2xl bg-white p-6 shadow-sm">
          <h4 className="mb-4 flex items-center gap-2 text-base font-semibold text-gray-900">
            <span className="h-3 w-3 rounded-full bg-cyan-500" />
            Recent Readings Preview
          </h4>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="pb-3 text-left font-medium text-gray-500">Value</th>
                  <th className="pb-3 text-left font-medium text-gray-500">Type</th>
                  <th className="pb-3 text-left font-medium text-gray-500">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {reportData?.glucose?.slice(0, 5).map((g) => (
                  <tr key={g.id}>
                    <td className="py-2.5 font-medium text-gray-900">{g.value} mg/dL</td>
                    <td className="py-2.5 text-gray-600">{g.type}</td>
                    <td className="py-2.5 text-gray-500">{new Date(g.timestamp).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Disclaimer */}
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          <strong>Disclaimer:</strong> This report is generated from mock data and is for demonstration
          purposes only. It should not be used for actual medical decisions. Always consult
          your healthcare provider.
        </div>
      </div>
    </DashboardLayout>
  );
}
