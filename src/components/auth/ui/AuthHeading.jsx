import { cn } from '../../../utils/cn';

/** Page title + optional supporting line. `icon` sits above (status screens). */
export default function AuthHeading({ title, subtitle, icon, className }) {
  return (
    <header className={cn('text-left', className)}>
      {icon && <div className="mb-5">{icon}</div>}
      <h1 className="text-[26px] font-semibold leading-[1.15] tracking-[-0.022em] text-auth-fg sm:text-[28px]">{title}</h1>
      {subtitle && <p className="mt-2 text-[15px] leading-relaxed text-auth-muted">{subtitle}</p>}
    </header>
  );
}

/** Small bordered icon tile for success / "check your email" screens. */
export function StatusIcon({ icon: Icon, tone = 'primary' }) {
  return (
    <span
      className={cn(
        'flex h-11 w-11 items-center justify-center rounded-[10px] border',
        tone === 'success'
          ? 'border-auth-success/30 bg-auth-success/10 text-auth-success'
          : 'border-auth-primary/30 bg-auth-primary/10 text-auth-primary',
      )}
    >
      <Icon size={20} strokeWidth={2} aria-hidden="true" />
    </span>
  );
}
