import { useId, useState } from 'react';
import { cn } from '../../../utils/cn';
import { FieldError, FieldLabel } from './TextField';

/**
 * N-digit one-time-code input. A single real <input> (so paste, SMS
 * autofill and screen readers behave normally) sits transparently over
 * N display boxes.
 */
export default function OtpInput({
  value,
  onChange,
  onComplete,
  length = 6,
  label = 'Verification code',
  error = '',
  disabled = false,
  autoFocus = false,
  ref,
  onBlur,
}) {
  const id = useId();
  const inputId = `otp-${id}`;
  const errorId = `${inputId}-error`;
  const [focused, setFocused] = useState(false);

  const handleChange = (event) => {
    const next = event.target.value.replace(/\D/g, '').slice(0, length);
    onChange(next);
    if (next.length === length) onComplete?.(next);
  };

  const activeIndex = Math.min(value.length, length - 1);

  return (
    <div>
      <FieldLabel htmlFor={inputId}>
        {label}
      </FieldLabel>
      <div className="relative">
        <div className="flex gap-2" aria-hidden="true">
          {Array.from({ length }, (_, i) => {
            const char = value[i] || '';
            const isActive = focused && i === activeIndex && !disabled;
            return (
              <div
                key={i}
                className={cn(
                  'relative flex h-[52px] min-w-0 max-w-[52px] flex-1 items-center justify-center rounded-auth-control border bg-auth-input',
                  'text-[20px] font-semibold tabular-nums text-auth-fg transition-[border-color,box-shadow] duration-100',
                  error
                    ? 'border-auth-danger'
                    : isActive
                      ? 'border-auth-primary shadow-[0_0_0_3px_rgba(78,152,252,0.18)]'
                      : char
                        ? 'border-auth-line-strong'
                        : 'border-auth-line',
                  disabled && 'opacity-60',
                )}
              >
                {char}
                {isActive && !char && (
                  <span className="h-5 w-[1.5px] animate-pulse rounded bg-auth-primary motion-reduce:animate-none" />
                )}
              </div>
            );
          })}
        </div>
        <input
          ref={ref}
          id={inputId}
          value={value}
          onChange={handleChange}
          onFocus={() => setFocused(true)}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          disabled={disabled}
          autoFocus={autoFocus}
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete="one-time-code"
          maxLength={length}
          aria-required="true"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className="absolute inset-0 h-full w-full cursor-text bg-transparent text-transparent caret-transparent opacity-0 outline-none selection:bg-transparent"
        />
      </div>
      <FieldError id={errorId}>{error}</FieldError>
    </div>
  );
}
