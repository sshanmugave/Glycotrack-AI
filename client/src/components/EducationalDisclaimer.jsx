import React from 'react';
import { Info } from 'lucide-react';

export default function EducationalDisclaimer({ text, compact = false }) {
  const defaultText =
    'Educational and self-tracking information only. GlycoTrack-AI does not provide medical diagnoses, prescriptions, or treatment advice. Always consult a qualified healthcare professional for clinical guidance.';

  return (
    <div
      className={`flex items-start gap-2.5 rounded-xl border border-amber-200/80 bg-amber-50/70 text-amber-900 ${
        compact ? 'px-3 py-2 text-xs' : 'px-4 py-3 text-xs sm:text-sm'
      }`}
    >
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
      <p className="leading-relaxed">
        <span className="font-semibold">Educational Notice: </span>
        {text || defaultText}
      </p>
    </div>
  );
}
