import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import Button from './ui/Button';

export default function ErrorBanner({ message = 'Unable to load data.', onRetry }) {
  return (
    <div
      role="alert"
      className="mb-6 flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50/80 px-4 py-3 text-sm text-red-800 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-start gap-2.5">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
        <span className="leading-snug">{message}</span>
      </div>
      {onRetry && (
        <Button
          variant="secondary"
          size="xs"
          icon={RefreshCw}
          onClick={onRetry}
          className="self-start border-red-200 text-red-700 hover:bg-red-100/60 sm:self-auto"
        >
          Retry
        </Button>
      )}
    </div>
  );
}
