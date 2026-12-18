import React from 'react';
import { Calendar } from 'lucide-react';

const DEFAULT_PRESETS = [
  { id: '7d', label: '7D' },
  { id: '14d', label: '14D' },
  { id: '30d', label: '30D' },
  { id: 'all', label: 'All' },
];

export default function DateRangeBar({
  preset,
  startDate,
  endDate,
  onPresetChange,
  onDateChange,
  onClear,
  presets = DEFAULT_PRESETS,
  className = '',
}) {
  const hasFilter = Boolean(startDate || endDate);

  return (
    <div
      className={`flex flex-col gap-3 rounded-xl border border-slate-200/90 bg-white px-4 py-3 shadow-xs lg:flex-row lg:items-center lg:justify-between ${className}`}
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
          <Calendar className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
          Period
        </span>
        <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
          {presets.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onPresetChange(opt.id)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                preset === opt.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs">
        <label className="text-slate-500" htmlFor="range-start">
          From
        </label>
        <input
          id="range-start"
          type="date"
          value={startDate}
          onChange={(e) => onDateChange('startDate', e.target.value)}
          className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs tabular-nums text-slate-700 focus:border-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-600/15"
        />
        <label className="text-slate-500" htmlFor="range-end">
          To
        </label>
        <input
          id="range-end"
          type="date"
          value={endDate}
          onChange={(e) => onDateChange('endDate', e.target.value)}
          className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs tabular-nums text-slate-700 focus:border-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-600/15"
        />
        {hasFilter && onClear && (
          <button
            type="button"
            onClick={onClear}
            className="h-8 rounded-lg px-2.5 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          >
            Reset
          </button>
        )}
      </div>
    </div>
  );
}
