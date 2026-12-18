import React from 'react';

const BADGE_VARIANTS = {
  neutral: 'bg-slate-100 text-slate-700 ring-slate-200/80',
  teal: 'bg-primary-50 text-primary-700 ring-primary-200/80',
  success: 'bg-emerald-50 text-emerald-700 ring-emerald-200/80',
  warning: 'bg-amber-50 text-amber-700 ring-amber-200/80',
  danger: 'bg-red-50 text-red-700 ring-red-200/80',
};

export default function Badge({ children, variant = 'neutral', dot = false, className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${
        BADGE_VARIANTS[variant] || BADGE_VARIANTS.neutral
      } ${className}`}
    >
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />}
      {children}
    </span>
  );
}
