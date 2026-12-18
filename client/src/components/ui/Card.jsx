import React from 'react';

export function Card({ children, className = '', padding = 'p-5', ...props }) {
  return (
    <section
      className={`rounded-xl border border-slate-200/90 bg-white shadow-card ${padding} ${className}`}
      {...props}
    >
      {children}
    </section>
  );
}

export function CardHeader({ title, description, action, className = '' }) {
  return (
    <div className={`mb-4 flex flex-wrap items-start justify-between gap-3 ${className}`}>
      <div>
        <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
        {description && <p className="mt-0.5 text-xs text-slate-500">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function StatCard({
  label,
  value,
  unit,
  meta,
  badge,
  icon: Icon,
  tone = 'neutral',
  className = '',
}) {
  const iconToneClasses = {
    neutral: 'bg-slate-100 text-slate-600',
    teal: 'bg-primary-50 text-primary-700',
    mint: 'bg-mint-50 text-mint-700',
    warning: 'bg-amber-50 text-amber-700',
    danger: 'bg-red-50 text-red-600',
  };

  return (
    <Card className={className} padding="p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-slate-500">{label}</p>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="tabular-nums text-2xl font-semibold tracking-tight text-slate-900">
              {value}
            </span>
            {unit && <span className="text-xs font-medium text-slate-500">{unit}</span>}
          </div>
        </div>
        {Icon && (
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
              iconToneClasses[tone] || iconToneClasses.neutral
            }`}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
          </div>
        )}
      </div>
      {(meta || badge) && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
          {meta ? <span className="text-xs text-slate-500">{meta}</span> : <span />}
          {badge}
        </div>
      )}
    </Card>
  );
}
