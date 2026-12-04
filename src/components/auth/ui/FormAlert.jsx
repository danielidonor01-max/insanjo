import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { cn } from '../../../utils/cn';

/**
 * Form-level message shown above the primary button: server errors
 * (`tone="error"`, announced immediately) or confirmations (`tone="success"`).
 */
export default function FormAlert({ children, tone = 'error', className }) {
  if (!children) return null;
  const isError = tone === 'error';
  const Icon = isError ? AlertCircle : CheckCircle2;

  return (
    <div
      role={isError ? 'alert' : 'status'}
      className={cn(
        'flex items-start gap-2.5 rounded-auth-control border px-3 py-2.5 text-[14px] leading-snug',
        isError
          ? 'border-auth-danger/25 bg-auth-danger/[0.08] text-[#ff9b9e]'
          : 'border-auth-success/25 bg-auth-success/[0.08] text-[#7ee8b4]',
        className,
      )}
    >
      <Icon size={16} className="mt-[1.5px] shrink-0" aria-hidden="true" />
      <div>{children}</div>
    </div>
  );
}
