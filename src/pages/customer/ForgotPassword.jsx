import { useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { MailCheck } from 'lucide-react';
import SEO from '../../components/SEO';
import {
  AuthHeading,
  AuthLayout,
  FormAlert,
  LinkButton,
  PrimaryButton,
  StatusIcon,
  TextField,
} from '../../components/auth/ui';
import { useAuthForm } from '../../hooks/useAuthForm';
import { useCountdown, formatCountdown } from '../../hooks/useCountdown';
import * as customerAuth from '../../services/customerAuth';
import { validateEmail } from '../../utils/authValidation';
import { withNext } from '../../utils/authRedirect';

const RESEND_SECONDS = 60;

/** Emails a reset link via /customers/request-reset-link. */
export default function CustomerForgotPassword() {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [sent, setSent] = useState(false);
  const [serverError, setServerError] = useState('');
  const [notice, setNotice] = useState('');
  const [resending, setResending] = useState(false);
  const [remaining, restart] = useCountdown(0);

  const form = useAuthForm({ email: location.state?.email || '' }, (v) => ({ email: validateEmail(v.email) }));
  const email = form.values.email.trim().toLowerCase();
  const loginPath = withNext('/customer/login', searchParams);

  const onSubmit = form.handleSubmit(async () => {
    setServerError('');
    try {
      await customerAuth.requestPasswordReset(email);
      setSent(true);
      restart(RESEND_SECONDS);
    } catch (err) {
      setServerError(err.userMessage);
    }
  });

  const resend = async () => {
    setResending(true);
    setServerError('');
    setNotice('');
    try {
      await customerAuth.requestPasswordReset(email);
      setNotice('We sent you a new link.');
      restart(RESEND_SECONDS);
    } catch (err) {
      setServerError(err.userMessage);
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthLayout back={{ to: loginPath, label: 'Back to log in', state: { email } }}>
      <SEO
        title="Forgot password | Insanjo"
        description="Reset the password for your Insanjo customer account."
        url="https://insanjo.com/customer/forgot-password"
      />

      <div key={sent ? 'sent' : 'form'} className="animate-overlay-in">
        {!sent ? (
          <>
            <AuthHeading
              title="Forgot your password?"
              subtitle="Enter the email linked to your account and we’ll send you a link to reset it."
            />
            <form noValidate onSubmit={onSubmit} className="mt-8" aria-label="Request a password reset link">
              <TextField
                {...form.field('email')}
                label="Email"
                required
                type="email"
                inputMode="email"
                autoComplete="email"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                placeholder="you@example.com"
                disabled={form.submitting}
              />
              <FormAlert className="mt-5">{serverError}</FormAlert>
              <PrimaryButton className="mt-6" loading={form.submitting} loadingLabel="Sending reset link">
                Send reset link
              </PrimaryButton>
            </form>
          </>
        ) : (
          <>
            <AuthHeading
              icon={<StatusIcon icon={MailCheck} />}
              title="Check your email"
              subtitle={
                <>
                  If an account exists for <span className="font-medium text-auth-fg">{email}</span>, you’ll receive a
                  link to reset your password. It can take a few minutes — check your spam folder too.
                </>
              }
            />
            <FormAlert className="mt-6">{serverError}</FormAlert>
            <FormAlert tone="success" className="mt-6">{notice}</FormAlert>
            <PrimaryButton type="button" className="mt-8" onClick={() => navigate(loginPath, { state: { email } })}>
              Back to log in
            </PrimaryButton>
            <div className="mt-8 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-[14px] text-auth-muted">
              <span>
                {remaining > 0 ? (
                  <span className="tabular-nums">Resend link in {formatCountdown(remaining)}</span>
                ) : (
                  <LinkButton onClick={resend} disabled={resending}>
                    {resending ? 'Sending…' : 'Resend link'}
                  </LinkButton>
                )}
              </span>
              <LinkButton
                onClick={() => {
                  setSent(false);
                  setNotice('');
                  setServerError('');
                }}
              >
                Use a different email
              </LinkButton>
            </div>
          </>
        )}
      </div>
    </AuthLayout>
  );
}
