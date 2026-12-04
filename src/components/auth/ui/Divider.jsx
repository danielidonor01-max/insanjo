import { cn } from '../../../utils/cn';

/** Hairline with a centred label: ——— or ——— */
export default function Divider({ children = 'or', className }) {
  return (
    <div className={cn('flex items-center gap-3 text-[12.5px] text-auth-muted', className)}>
      <span className="h-px flex-1 bg-auth-line" aria-hidden="true" />
      <span>{children}</span>
      <span className="h-px flex-1 bg-auth-line" aria-hidden="true" />
    </div>
  );
}
