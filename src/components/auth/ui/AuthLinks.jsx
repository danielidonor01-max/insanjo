import { Link } from 'react-router-dom';
import { cn } from '../../../utils/cn';

const linkClass = cn(
  'rounded font-medium text-auth-link underline-offset-[3px] transition-colors hover:text-[#7cb2f8] hover:underline',
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-auth-primary',
);

/** Blue in-flow link ("Forgot password?", "Sign up"). */
export function TextLink({ to, children, className, state, ...props }) {
  return (
    <Link to={to} state={state} className={cn(linkClass, className)} {...props}>
      {children}
    </Link>
  );
}

/** "Don't have an account? Sign up" style line under a form. */
export function AuthFooter({ children, className }) {
  return <p className={cn('text-[14px] text-auth-muted', className)}>{children}</p>;
}

/** Text-style button used for "Resend code", "Use a different email"… */
export function LinkButton({ children, className, ...props }) {
  return (
    <button
      type="button"
      className={cn(linkClass, 'disabled:cursor-not-allowed disabled:text-auth-muted disabled:no-underline', className)}
      {...props}
    >
      {children}
    </button>
  );
}
