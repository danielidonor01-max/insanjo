import { cn } from '../../../utils/cn';
import Spinner from './Spinner';

const VARIANTS = {
  primary: 'bg-auth-action text-white hover:bg-auth-action-hover shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]',
  secondary: 'border border-auth-line-strong bg-auth-surface text-auth-fg hover:bg-auth-surface-hover hover:border-auth-line-hover',
};

/**
 * Full-width action button. While `loading`, the label is swapped for a
 * centred spinner (it keeps its width), the button is disabled and dimmed,
 * and `aria-busy` tells screen readers it is working.
 */
export default function PrimaryButton({
  children,
  loading = false,
  disabled = false,
  variant = 'primary',
  type = 'submit',
  className,
  loadingLabel = 'Please wait',
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        'relative flex h-12 w-full items-center justify-center rounded-auth-control px-4 text-[15px] font-semibold sm:h-11',
        'transition-colors duration-100',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-auth-primary',
        'disabled:cursor-not-allowed disabled:opacity-55',
        VARIANTS[variant] || VARIANTS.primary,
        className,
      )}
      {...props}
    >
      <span className={cn('inline-flex items-center gap-2', loading && 'invisible')}>{children}</span>
      {loading && (
        <span className="absolute inset-0 flex items-center justify-center">
          <Spinner label={loadingLabel} />
        </span>
      )}
    </button>
  );
}
