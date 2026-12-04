import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Check, CheckCircle2, MailCheck } from 'lucide-react';
import SEO from '../../components/SEO';
import {
  AuthFooter,
  AuthHeading,
  AuthLayout,
  Divider,
  FieldError,
  FormAlert,
  GoogleButton,
  LinkButton,
  OtpInput,
  PasswordField,
  PrimaryButton,
  StatusIcon,
  TextField,
  TextLink,
} from '../../components/auth/ui';
import { useAuthForm } from '../../hooks/useAuthForm';
import { useAuth } from '../../hooks/useAuth';
import { useCountdown, formatCountdown } from '../../hooks/useCountdown';
import { useGoogleSignIn } from '../../hooks/useGoogleSignIn';
import * as customerAuth from '../../services/customerAuth';
import { getInvitedByCode } from '../../utils/referral';
import { withNext } from '../../utils/authRedirect';
import { validateEmail, validateNewPassword, validateOtp, validateRequired } from '../../utils/authValidation';
import { cn } from '../../utils/cn';

const RESEND_SECONDS = 60;
const OTP_LENGTH = 6;

/**
 * Customer sign-up: details → 6-digit email code → account created.
 * Uses /customers/request-otp, /customers/verify-otp and /customers/resend-otp.
 */
export default function CustomerSignup() {
  const [searchParams] = useSearchParams();
  const [step, setStep] = useState('details'); // 'details' | 'verify' | 'done'
  const [session, setSession] = useState(null);

  const details = useAuthForm(
    { firstName: '', lastName: '', email: '', password: '', acceptTerms: false },
    (v) => ({
      firstName: validateRequired(v.firstName, 'first name'),
      lastName: validateRequired(v.lastName, 'last name'),
      email: validateEmail(v.email),
      password: validateNewPassword(v.password),
      acceptTerms: v.acceptTerms ? '' : 'Please accept the Terms & Privacy Policy to continue.',
    }),
  );

  const back =
    step === 'details'
      ? { to: withNext('/customer', searchParams), label: 'Back' }
      : undefined;

  return (
    <AuthLayout back={back}>
      <SEO title="Sign up | Insanjo" description="Create your Insanjo customer account." url="https://insanjo.com/customer/signup" />
      {/* Keyed so each step mounts fresh with a quick fade */}
      <div key={step} className="animate-overlay-in">
        {step === 'details' && <DetailsStep form={details} onSent={() => setStep('verify')} />}
        {step === 'verify' && (
          <VerifyStep
            email={details.values.email.trim().toLowerCase()}
            onBack={() => setStep('details')}
            onVerified={(s) => {
              setSession(s);
              setStep('done');
            }}
          />
        )}
        {step === 'done' && <DoneStep firstName={details.values.firstName.trim()} session={session} />}
      </div>
    </AuthLayout>
  );
}

/* ── Step 1: details ─────────────────────────────────────────── */
function DetailsStep({ form, onSent }) {
  const [searchParams] = useSearchParams();
  const [serverError, setServerError] = useState('');
  const google = useGoogleSignIn({ onError: setServerError });
  const busy = form.submitting || google.busy;

  const onSubmit = form.handleSubmit(async (values) => {
    setServerError('');
    try {
      await customerAuth.startSignup({ ...values, referralCode: getInvitedByCode() || null });
      onSent();
    } catch (err) {
      setServerError(err.userMessage || 'We couldn’t start your sign-up. Please try again.');
    }
  });

  const terms = form.field('acceptTerms');

  return (
    <>
      <AuthHeading title="Create your account" subtitle="Sign up as a customer to find shops and deals near you." />

      <form noValidate onSubmit={onSubmit} className="mt-8" aria-label="Sign up">
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 min-[380px]:grid-cols-2 min-[380px]:gap-3">
            <TextField
              {...form.field('firstName')}
              label="First name"
              required
              autoComplete="given-name"
              autoCapitalize="words"
              disabled={busy}
            />
            <TextField
              {...form.field('lastName')}
              label="Last name"
              required
              autoComplete="family-name"
              autoCapitalize="words"
              disabled={busy}
            />
          </div>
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
            disabled={busy}
          />
          <PasswordField
            {...form.field('password')}
            label="Password"
            required
            autoComplete="new-password"
            placeholder="Create a password"
            showStrength
            disabled={busy}
          />

          <div className="pt-1">
            <label className="flex cursor-pointer items-start gap-3 text-[14px] leading-snug text-auth-muted">
              <span className="relative mt-px flex shrink-0">
                <input
                  type="checkbox"
                  name={terms.name}
                  ref={terms.ref}
                  checked={terms.value}
                  onChange={terms.onChange}
                  onBlur={terms.onBlur}
                  disabled={busy}
                  aria-invalid={terms.error ? true : undefined}
                  aria-describedby={terms.error ? 'terms-error' : undefined}
                  className={cn(
                    'peer h-[18px] w-[18px] cursor-pointer appearance-none rounded-[5px] border bg-auth-input transition-colors duration-100',
                    'checked:border-auth-action checked:bg-auth-action',
                    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-auth-primary',
                    terms.error ? 'border-auth-danger' : 'border-auth-line-strong',
                  )}
                />
                <Check
                  size={12}
                  strokeWidth={3.25}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 m-auto hidden text-white peer-checked:block"
                />
              </span>
              <span>
                I agree to Insanjo’s{' '}
                <Link
                  to="/legal/terms-and-privacy"
                  target="_blank"
                  rel="noreferrer"
                  className="font-medium text-auth-link underline-offset-[3px] hover:underline"
                >
                  Terms &amp; Privacy Policy
                </Link>
              </span>
            </label>
            <FieldError id="terms-error">{terms.error}</FieldError>
          </div>
        </div>

        <FormAlert className="mt-5">{serverError}</FormAlert>

        <PrimaryButton className="mt-6" loading={form.submitting} disabled={google.busy} loadingLabel="Creating your account">
          Create account
        </PrimaryButton>
      </form>

      <Divider className="my-6" />

      <GoogleButton
        context="signup"
        label="Sign up with Google"
        onCredential={google.handleCredential}
        onError={setServerError}
        busy={google.busy}
        disabled={form.submitting}
      />

      <AuthFooter className="mt-8">
        Already have an account? <TextLink to={withNext('/customer/login', searchParams)}>Log in</TextLink>
      </AuthFooter>
    </>
  );
}

/* ── Step 2: email code ──────────────────────────────────────── */
function VerifyStep({ email, onBack, onVerified }) {
  const [otp, setOtp] = useState('');
  const [touched, setTouched] = useState(false);
  const [serverError, setServerError] = useState('');
  const [notice, setNotice] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const [remaining, restart] = useCountdown(RESEND_SECONDS);
  const busyRef = useRef(false);
  const inputRef = useRef(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const fieldError = touched ? validateOtp(otp, OTP_LENGTH) : '';

  const verify = async (code = otp) => {
    setTouched(true);
    if (validateOtp(code, OTP_LENGTH) || busyRef.current) {
      inputRef.current?.focus();
      return;
    }
    busyRef.current = true;
    setVerifying(true);
    setServerError('');
    setNotice('');
    try {
      const session = await customerAuth.completeSignup(email, code);
      onVerified(session);
    } catch (err) {
      if (err.reason === 'no_token') {
        onVerified(null);
        return;
      }
      setServerError(err.userMessage || 'That code was incorrect or expired.');
      setVerifying(false);
      busyRef.current = false;
    }
  };

  const resend = async () => {
    setResending(true);
    setServerError('');
    setNotice('');
    try {
      await customerAuth.resendOTP(email);
      setNotice('A new code is on its way.');
      setOtp('');
      restart(RESEND_SECONDS);
      inputRef.current?.focus();
    } catch (err) {
      setServerError(err.userMessage);
    } finally {
      setResending(false);
    }
  };

  return (
    <>
      <AuthHeading
        icon={<StatusIcon icon={MailCheck} />}
        title="Check your email"
        subtitle={
          <>
            We sent a {OTP_LENGTH}-digit code to <span className="font-medium text-auth-fg">{email}</span>. Enter it below to
            verify your account.
          </>
        }
      />

      <form
        noValidate
        className="mt-8"
        aria-label="Verify your email"
        onSubmit={(e) => {
          e.preventDefault();
          verify();
        }}
      >
        <OtpInput
          ref={inputRef}
          value={otp}
          onChange={(v) => {
            setOtp(v);
            if (serverError) setServerError('');
          }}
          onComplete={(code) => verify(code)}
          onBlur={() => otp && setTouched(true)}
          length={OTP_LENGTH}
          error={fieldError}
          disabled={verifying}
        />

        <FormAlert className="mt-5">{serverError}</FormAlert>
        <FormAlert tone="success" className="mt-5">{notice}</FormAlert>

        <PrimaryButton className="mt-6" loading={verifying} loadingLabel="Verifying">
          Verify email
        </PrimaryButton>
      </form>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-[14px] text-auth-muted">
        <span>
          {remaining > 0 ? (
            <span className="tabular-nums">Resend code in {formatCountdown(remaining)}</span>
          ) : (
            <LinkButton onClick={resend} disabled={resending}>
              {resending ? 'Sending…' : 'Resend code'}
            </LinkButton>
          )}
        </span>
        <LinkButton onClick={onBack}>Use a different email</LinkButton>
      </div>
    </>
  );
}

/* ── Step 3: account created ─────────────────────────────────── */
function DoneStep({ firstName, session }) {
  const { startSession } = useAuth();
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = useState(false);
  const buttonRef = useRef(null);

  useEffect(() => {
    buttonRef.current?.focus();
  }, []);

  // Rare case: the account was created but no token came back → log in.
  if (!session) {
    return (
      <>
        <AuthHeading
          icon={<StatusIcon icon={CheckCircle2} tone="success" />}
          title="Account created"
          subtitle="Your account is ready. Log in to continue."
        />
        <TextLink
          to={withNext('/customer/login', searchParams)}
          className="mt-8 flex h-12 items-center justify-center rounded-auth-control bg-auth-action text-[15px] font-semibold text-white hover:bg-auth-action-hover hover:text-white hover:no-underline sm:h-11"
        >
          Go to log in
        </TextLink>
      </>
    );
  }

  return (
    <>
      <AuthHeading
        icon={<StatusIcon icon={CheckCircle2} tone="success" />}
        title={`You’re all set${firstName ? `, ${firstName}` : ''}`}
        subtitle="Your Insanjo customer account is ready."
      />
      <PrimaryButton
        ref={buttonRef}
        type="button"
        className="mt-8"
        loading={loading}
        onClick={async () => {
          setLoading(true);
          // GuestRoute forwards to ?next= / the customer home once signed in.
          await startSession({ user: session.user, role: 'customer' });
        }}
      >
        Continue to Insanjo
      </PrimaryButton>
    </>
  );
}
