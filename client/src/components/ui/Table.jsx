import React from 'react';

export function Table({ children, className = '' }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-slate-200/80">
      <table className={`w-full border-collapse text-left text-sm ${className}`}>{children}</table>
    </div>
  );
}

export function TableHead({ children }) {
  return (
    <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-medium uppercase tracking-wider text-slate-500">
      {children}
    </thead>
  );
}

export function TableBody({ children }) {
  return <tbody className="divide-y divide-slate-100 bg-white">{children}</tbody>;
}

export function TableRow({ children, className = '' }) {
  return <tr className={`transition-colors hover:bg-slate-50/80 ${className}`}>{children}</tr>;
}

export function TableHeader({ children, align = 'left', className = '' }) {
  const alignClass = align === 'right' ? 'text-right' : align === 'center' ? 'text-center' : 'text-left';
  return <th className={`px-4 py-3 font-medium ${alignClass} ${className}`}>{children}</th>;
}

export function TableCell({ children, align = 'left', className = '' }) {
  const alignClass = align === 'right' ? 'text-right' : align === 'center' ? 'text-center' : 'text-left';
  return <td className={`px-4 py-3 text-slate-700 ${alignClass} ${className}`}>{children}</td>;
}
