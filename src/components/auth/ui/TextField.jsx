import { useId } from 'react';
import { cn } from '../../../utils/cn';

export const inputClass = (hasError, hasTrailing) =>
  cn(
    'h-12 w-full rounded-auth-control border bg-auth-input px-3.5 text-[16px] text-auth-fg sm:h-11',
    'placeholder:text-auth-placeholder caret-auth-primary',
    'transition-[border-color,box-shadow] duration-100',
    'focus:outline-none focus-visible:outline-none',
    'disabled:cursor-not-allowed disabled:opacity-60',
    hasError
      ? 'border-auth-danger focus:shadow-[0_0_0_3px_rgba(242,85,90,0.18)]'
      : 'border-auth-line hover:border-auth-line-strong focus:border-auth-primary focus:shadow-[0_0_0_3px_rgba(78,152,252,0.18)]',
    hasTrailing && 'pr-11',
  );

/** Field label; `aside` renders on the right of the label row (e.g. "Forgot password?"). */
export function FieldLabel({ htmlFor, children, aside, className }) {
  return (
    <div className={cn('mb-1.5 flex items-baseline justify-between gap-3', className)}>
      <label htmlFor={htmlFor} className="text-[13.5px] font-medium text-auth-label">
        {children}
      </label>
      {aside}
    </div>
  );
}

/** Inline field error, announced politely as it appears. */
export function FieldError({ id, children }) {
  return (
    <p id={id} aria-live="polite" className={cn('text-[13px] leading-snug text-auth-danger', children ? 'mt-1.5' : 'sr-only')}>
      {children}
    </p>
  );
}

/**
 * Labelled input with inline error and optional trailing control (e.g. the
 * password eye) and label-row `labelAside`. Accepts every <input> prop.
 */
export default function TextField({
  id,
  label,
  labelAside,
  required = false,
  error = '',
  hint,
  trailing,
  className,
  ref,
  ...inputProps
}) {
  const autoId = useId();
  const inputId = id || `field-${autoId}`;
  const errorId = `${inputId}-error`;
  const hintId = hint ? `${inputId}-hint` : undefined;

  return (
    <div className={className}>
      <FieldLabel htmlFor={inputId} aside={labelAside}>
        {label}
      </FieldLabel>
      <div className="relative">
        <input
          ref={ref}
          id={inputId}
          aria-required={required || undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={[error && errorId, hintId].filter(Boolean).join(' ') || undefined}
          className={inputClass(Boolean(error), Boolean(trailing))}
          {...inputProps}
        />
        {trailing && <div className="absolute inset-y-0 right-0 flex items-center pr-1">{trailing}</div>}
      </div>
      <FieldError id={errorId}>{error}</FieldError>
      {hint && (
        <div id={hintId} className="mt-2">
          {hint}
        </div>
      )}
    </div>
  );
}
