import { ChevronRight } from 'lucide-react';
import { cn } from '../../../utils/cn';

/**
 * One option on "Choose your account type". Choosing it moves straight on,
 * so it is a plain button (Tab to it, Enter/Space to choose). `selected`
 * shows the brief pressed state before the page changes.
 */
export default function AccountTypeCard({ icon: Icon, title, description, selected = false, disabled, onSelect }) {
  return (
    <button
      type="button"
      onClick={onSelect}
      disabled={disabled}
      className={cn(
        'group relative flex w-full items-center gap-4 rounded-auth-card border p-4 text-left sm:p-5',
        'transition-[border-color,background-color,box-shadow] duration-100',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-auth-primary',
        'disabled:cursor-default',
        selected
          ? 'border-auth-primary bg-auth-primary/[0.07] shadow-[0_0_0_1px_var(--color-auth-primary)]'
          : 'border-auth-line bg-auth-surface hover:border-auth-line-strong hover:bg-auth-surface-hover',
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'flex h-10 w-10 shrink-0 items-center justify-center rounded-[9px] border transition-colors',
          selected
            ? 'border-auth-primary/40 bg-auth-primary/15 text-auth-primary'
            : 'border-auth-line-strong bg-auth-bg text-auth-label group-hover:text-auth-fg',
        )}
      >
        <Icon size={19} strokeWidth={1.8} />
      </span>

      <span className="min-w-0 flex-1">
        <span className="block text-[15.5px] font-semibold text-auth-fg">{title}</span>
        <span className="mt-1 block text-[14px] leading-snug text-auth-muted">{description}</span>
      </span>

      <ChevronRight
        size={18}
        aria-hidden="true"
        className={cn(
          'shrink-0 transition-[transform,color] duration-150',
          selected ? 'translate-x-0.5 text-auth-primary' : 'text-auth-muted group-hover:translate-x-0.5 group-hover:text-auth-fg',
        )}
      />
    </button>
  );
}
