
import { ChevronRight } from 'lucide-react';
import { cn } from '../../../utils/cn';

export default function AccountTypeCard({
  icon: Icon,
  title,
  description,
  selected = false,
  disabled = false,
  onSelect,
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      disabled={disabled}
      aria-pressed={selected}
      className={cn(
        'group relative flex w-full items-center gap-4 rounded-xl border p-4 text-left sm:p-5',
        'bg-surface transition-all duration-200 ease-out',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
        'disabled:cursor-not-allowed disabled:opacity-60',
        selected
          ? 'border-accent bg-accent-soft shadow-[0_0_0_1px_var(--color-accent)]'
          : 'border-line hover:bg-line hover:bg-accent-soft/40 hover:shadow-sm',
      )}
    >
      {/* Icon */}
      <span
        aria-hidden="true"
        className={cn(
          'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border',
          'transition-all duration-200',
          selected
            ? 'border-accent/30 bg-accent/10 text-accent'
            : 'border-line bg-canvas text-muted group-hover:border-accent/20 group-hover:text-accent',
        )}
      >
        <Icon size={20} strokeWidth={1.8} />
      </span>

      {/* Content */}
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold tracking-tight text-ink transition-colors">
          {title}
        </span>

        <span className="mt-1 block text-[13.5px] leading-relaxed text-muted">
          {description}
        </span>
      </span>

      {/* Indicator */}
      <span
        className={cn(
          'flex h-8 w-8 shrink-0 items-center justify-center rounded-full',
          'transition-all duration-200',
          selected
            ? 'bg-accent text-white'
            : 'bg-canvas text-faint group-hover:bg-accent-soft group-hover:text-accent',
        )}
      >
        <ChevronRight
          size={17}
          strokeWidth={2}
          className={cn(
            'transition-transform duration-200',
            selected && 'translate-x-0.5',
            !selected && 'group-hover:translate-x-0.5',
          )}
        />
      </span>
    </button>
  );
}
