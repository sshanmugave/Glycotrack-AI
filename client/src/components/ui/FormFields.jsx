import React, { useId } from 'react';

const BASE_FIELD_CLASS =
  'w-full rounded-lg border bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500';

function getBorderStateClass(error) {
  return error
    ? 'border-red-300 focus:border-red-500 focus:ring-red-500/15'
    : 'border-slate-200 hover:border-slate-300 focus:border-primary-600 focus:ring-primary-600/15';
}

function FieldShell({ id, label, required, hint, error, className = '', children }) {
  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="mb-1.5 block text-xs font-medium text-slate-700">
          {label}
          {required && <span className="ml-0.5 text-red-600">*</span>}
        </label>
      )}
      {children}
      {error ? (
        <p className="mt-1 text-xs text-red-600" role="alert">
          {error}
        </p>
      ) : (
        hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>
      )}
    </div>
  );
}

export function Input({
  label,
  required,
  hint,
  error,
  icon: Icon,
  rightElement,
  className = '',
  inputClassName = '',
  id: providedId,
  ...props
}) {
  const autoId = useId();
  const id = providedId || autoId;

  return (
    <FieldShell id={id} label={label} required={required} hint={hint} error={error} className={className}>
      <div className="relative">
        {Icon && (
          <Icon
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
        )}
        <input
          id={id}
          required={required}
          className={`${BASE_FIELD_CLASS} h-10 ${getBorderStateClass(error)} ${
            Icon ? 'pl-9' : ''
          } ${rightElement ? 'pr-10' : ''} ${inputClassName}`}
          {...props}
        />
        {rightElement && (
          <div className="absolute right-2.5 top-1/2 -translate-y-1/2">{rightElement}</div>
        )}
      </div>
    </FieldShell>
  );
}

export function DateInput({ label, required, hint, error, className = '', id: providedId, ...props }) {
  const autoId = useId();
  const id = providedId || autoId;
  return (
    <Input
      id={id}
      type="date"
      label={label}
      required={required}
      hint={hint}
      error={error}
      className={className}
      inputClassName="tabular-nums"
      {...props}
    />
  );
}

export function Select({
  label,
  required,
  hint,
  error,
  children,
  className = '',
  selectClassName = '',
  id: providedId,
  ...props
}) {
  const autoId = useId();
  const id = providedId || autoId;

  return (
    <FieldShell id={id} label={label} required={required} hint={hint} error={error} className={className}>
      <select
        id={id}
        required={required}
        className={`${BASE_FIELD_CLASS} h-10 ${getBorderStateClass(error)} ${selectClassName}`}
        {...props}
      >
        {children}
      </select>
    </FieldShell>
  );
}

export function Textarea({
  label,
  required,
  hint,
  error,
  rows = 3,
  className = '',
  textareaClassName = '',
  id: providedId,
  ...props
}) {
  const autoId = useId();
  const id = providedId || autoId;

  return (
    <FieldShell id={id} label={label} required={required} hint={hint} error={error} className={className}>
      <textarea
        id={id}
        rows={rows}
        required={required}
        className={`${BASE_FIELD_CLASS} py-2.5 resize-none ${getBorderStateClass(error)} ${textareaClassName}`}
        {...props}
      />
    </FieldShell>
  );
}
