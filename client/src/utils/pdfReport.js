import { formatDate, formatTime, toLocalDateString } from './helpers';

function addPdfFooter(doc, footerText) {
  const pageCount = doc.internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i += 1) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(footerText, 15, 287);
    doc.text(`Page ${i} of ${pageCount}`, 195, 287, { align: 'right' });
  }
}

export async function generatePatientSelfReportPDF({
  reportData,
  periodLabel,
  hasCustomDates,
  userName,
}) {
  const { default: jsPDF } = await import('jspdf');
  const { default: autoTable } = await import('jspdf-autotable');

  const doc = new jsPDF();
  const now = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  doc.setFillColor(15, 118, 110);
  doc.rect(0, 0, 210, 44, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(20);
  doc.text('GlycoTrack-AI', 15, 17);
  doc.setFontSize(10);
  doc.text(
    `Personal Self-Tracking Summary${userName ? ` · ${userName}` : ''} (Non-Diagnostic)`,
    15,
    25
  );
  doc.text(`Generated: ${now}   |   Period: ${periodLabel}`, 15, 34);

  const stats = reportData.stats || {};
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(13);
  doc.text('Glucose Summary', 15, 55);

  autoTable(doc, {
    startY: 59,
    head: [['Metric', 'Value']],
    body: [
      ['Average Glucose', stats.average ? `${stats.average} mg/dL` : 'No readings'],
      ['Within Reference Range', `${stats.timeInRange ?? 0}%`],
      ['Above Reference Range', `${stats.high ?? 0}`],
      ['Below Reference Range', `${stats.low ?? 0}`],
      ['Total Readings', `${stats.total ?? 0}`],
      ['Reference Target Range', `${stats.targetMin ?? 70} - ${stats.targetMax ?? 180} mg/dL`],
    ],
    theme: 'striped',
    headStyles: { fillColor: [15, 118, 110] },
    margin: { left: 15, right: 15 },
  });

  const lastY1 = doc.lastAutoTable.finalY + 10;
  doc.setFontSize(13);
  doc.text('Recorded Glucose Readings', 15, lastY1);

  const glucoseRows =
    reportData.glucose.length > 0
      ? reportData.glucose.slice(0, 12).map((g) => [
          `${g.value} mg/dL`,
          g.type,
          new Date(g.timestamp).toLocaleString(),
          g.notes || '-',
        ])
      : [['No readings in selected range', '-', '-', '-']];

  autoTable(doc, {
    startY: lastY1 + 4,
    head: [['Value', 'Context', 'Date & Time', 'Notes']],
    body: glucoseRows,
    theme: 'striped',
    headStyles: { fillColor: [15, 118, 110] },
    margin: { left: 15, right: 15 },
  });

  const lastY2 = doc.lastAutoTable.finalY + 10;
  if (lastY2 > 245) doc.addPage();
  const adhY = lastY2 > 245 ? 20 : lastY2;

  doc.setFontSize(13);
  doc.text('Medication Schedule Summary', 15, adhY);

  autoTable(doc, {
    startY: adhY + 4,
    head: [['Metric', 'Value']],
    body: [
      ['Recorded Taken Rate', `${reportData.adherence?.adherencePercent ?? 0}%`],
      ['Doses Marked Taken', `${reportData.adherence?.taken ?? 0}`],
      ['Total Scheduled Entries', `${reportData.adherence?.total ?? 0}`],
    ],
    theme: 'striped',
    headStyles: { fillColor: [5, 150, 105] },
    margin: { left: 15, right: 15 },
  });

  const lastY3 = doc.lastAutoTable.finalY + 10;
  if (lastY3 > 245) doc.addPage();
  const actY = lastY3 > 245 ? 20 : lastY3;

  doc.setFontSize(13);
  doc.text('Physical Activity Summary', 15, actY);

  autoTable(doc, {
    startY: actY + 4,
    head: [['Metric', 'Value']],
    body: [
      [
        hasCustomDates ? 'Total Minutes (Selected Period)' : 'Total Minutes (Last 7 Days)',
        `${reportData.activity?.totalMinutes ?? 0} min`,
      ],
      ['Average Minutes / Day', `${reportData.activity?.avgMinutesPerDay ?? 0} min`],
      ['Sessions Logged', `${reportData.activity?.sessionsThisWeek ?? 0}`],
    ],
    theme: 'striped',
    headStyles: { fillColor: [15, 118, 110] },
    margin: { left: 15, right: 15 },
  });

  const lastY4 = doc.lastAutoTable.finalY + 10;
  if (lastY4 > 245) doc.addPage();
  const carbY = lastY4 > 245 ? 20 : lastY4;

  doc.setFontSize(13);
  doc.text('Recent Meal Log', 15, carbY);

  const mealRows =
    reportData.meals.length > 0
      ? reportData.meals.slice(0, 12).map((m) => [
          m.name,
          m.mealType || 'Meal',
          `${m.carbs}g`,
          new Date(m.timestamp).toLocaleString(),
        ])
      : [['No meals logged in selected range', '-', '-', '-']];

  autoTable(doc, {
    startY: carbY + 4,
    head: [['Food Description', 'Meal Type', 'Ref Carbs', 'Date & Time']],
    body: mealRows,
    theme: 'striped',
    headStyles: { fillColor: [5, 150, 105] },
    margin: { left: 15, right: 15 },
  });

  addPdfFooter(
    doc,
    'Informational self-tracking summary — review with your clinician before making medical decisions.'
  );
  doc.save(`GlycoTrack_Report_${toLocalDateString(new Date())}.pdf`);
}

export async function generateDoctorPatientReportPDF({ patient, stats, readings, notes }) {
  const { default: jsPDF } = await import('jspdf');
  const { default: autoTable } = await import('jspdf-autotable');

  const doc = new jsPDF();
  const now = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const targetMin = patient.targetMin ?? 70;
  const targetMax = patient.targetMax ?? 180;

  doc.setFillColor(15, 118, 110);
  doc.rect(0, 0, 210, 44, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(20);
  doc.text('GlycoTrack-AI · Patient Health Report', 15, 17);
  doc.setFontSize(10);
  doc.text(
    `Patient: ${patient.name} · ${patient.diabetesType || 'Patient'} · Target: ${targetMin}-${targetMax} mg/dL`,
    15,
    25
  );
  doc.text(`Generated: ${now}`, 15, 34);

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(13);
  doc.text('Patient Overview & Glucose Metrics', 15, 55);

  autoTable(doc, {
    startY: 59,
    head: [['Metric', 'Value']],
    body: [
      ['Average Glucose', stats?.average ? `${stats.average} mg/dL` : 'No readings'],
      ['Within Reference Range', `${stats?.timeInRange ?? 0}%`],
      ['Above Reference Readings', `${stats?.high ?? 0}`],
      ['Below Reference Readings', `${stats?.low ?? 0}`],
      ['Total Glucose Readings', `${stats?.total ?? 0}`],
      ['Medication Taken Rate', `${patient.medicationAdherence ?? 0}%`],
    ],
    theme: 'striped',
    headStyles: { fillColor: [15, 118, 110] },
    margin: { left: 15, right: 15 },
  });

  const lastY1 = doc.lastAutoTable.finalY + 10;
  doc.setFontSize(13);
  doc.text('Recent Glucose Readings', 15, lastY1);

  const readingRows =
    readings.length > 0
      ? readings.slice(0, 15).map((r) => [
          `${formatDate(r.timestamp)} ${formatTime(r.timestamp)}`,
          `${r.value} mg/dL`,
          r.type,
          r.notes || '-',
        ])
      : [['No readings recorded', '-', '-', '-']];

  autoTable(doc, {
    startY: lastY1 + 4,
    head: [['Date & Time', 'Value', 'Context', 'Notes']],
    body: readingRows,
    theme: 'striped',
    headStyles: { fillColor: [15, 118, 110] },
    margin: { left: 15, right: 15 },
  });

  const lastY2 = doc.lastAutoTable.finalY + 10;
  if (lastY2 > 245) doc.addPage();
  const notesY = lastY2 > 245 ? 20 : lastY2;

  doc.setFontSize(13);
  doc.text('Shared Clinician Notes', 15, notesY);

  const noteRows =
    notes.length > 0
      ? notes.slice(0, 10).map((n) => [
          `${formatDate(n.createdAt)} ${formatTime(n.createdAt)}`,
          n.doctorName || 'Doctor',
          n.note,
        ])
      : [['No clinician notes recorded', '-', '-']];

  autoTable(doc, {
    startY: notesY + 4,
    head: [['Date & Time', 'Clinician', 'Note']],
    body: noteRows,
    theme: 'striped',
    headStyles: { fillColor: [5, 150, 105] },
    margin: { left: 15, right: 15 },
  });

  addPdfFooter(
    doc,
    'GlycoTrack-AI authorized clinical summary report — self-tracked patient metrics.'
  );
  doc.save(
    `Patient_Report_${patient.name.replace(/\s+/g, '_')}_${toLocalDateString(new Date())}.pdf`
  );
}
