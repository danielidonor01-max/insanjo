import { cn } from '../../../utils/cn';

/** Small ring spinner; inherits colour from `currentColor`. */
export default function Spinner({ className, label }) {
  return (
    <span className={cn('inline-flex', className)} role={label ? 'status' : undefined}>
      <span
        aria-hidden="true"
        className="block h-[18px] w-[18px] animate-spin rounded-full border-2 border-current border-r-transparent motion-reduce:animate-[spin_1.5s_linear_infinite]"
      />
      {label && <span className="sr-only">{label}</span>}
    </span>
  );
}
