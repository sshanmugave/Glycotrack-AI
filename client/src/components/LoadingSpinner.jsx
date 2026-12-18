import React from 'react';

export default function LoadingSpinner({ size = 'md', text = 'Loading...' }) {
  const sizes = {
    sm: 'h-5 w-5 border-2',
    md: 'h-7 w-7 border-2',
    lg: 'h-10 w-10 border-[3px]',
  };

  return (
    <div className="flex flex-col items-center justify-center py-12" role="status" aria-live="polite">
      <div
        className={`${sizes[size] || sizes.md} animate-spin rounded-full border-slate-200 border-t-primary-600`}
      />
      {text && <p className="mt-3 text-xs font-medium text-slate-500">{text}</p>}
    </div>
  );
}
