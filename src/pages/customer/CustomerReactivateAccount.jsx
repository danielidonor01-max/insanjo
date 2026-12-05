
import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';

import SEO from '../../components/SEO';
import {
  AuthHeading,
  AuthLayout,
  FormAlert,
  GoogleButton,
  PasswordField,
  PrimaryButton,
} from '../../components/auth/ui';

import * as customerAuth from '../../services/customerAuth';

const RESEND_DELAY = 24 * 60 * 60;

function formatCountdown(seconds) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = seconds % 60;

  return [
    String(hours).padStart(2, '0'),
    String(minutes).padStart(2, '0'),
    String(remainingSeconds).padStart(2, '0'),
  ].join(':');
}

export default function CustomerReactivateAccount() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const email = searchParams.get('email') || '';
  const loginMethod = searchParams.get('loginMethod') || 'email';
  const next = searchParams.get('next');

  const isGoogleOnly = loginMethod === 'google';

  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [requestId, setRequestId] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);

  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState('');
  const [completed, setCompleted] = useState(false);

  const canResend = secondsLeft <= 0;
  const canVerify = otpSent && requestId && otp.length === 6;

  useEffect(() => {
    if (secondsLeft <= 0) return undefined;

    const timer = window.setInterval(() => {
      setSecondsLeft((current) => Math.max(0, current - 1));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [secondsLeft]);

  const handleOtpResponse = (result) => {
    if (result?.success === false) {
      setError(result.message || 'Failed to send the verification code.');
      return;
    }

    const data = result?.data ?? result;
    const id = data?.requestId;

    if (!id) {
      setError(data?.message || 'We couldn’t start the verification process. Please try again.');
      return;
    }

    setRequestId(id);
    setOtp('');
    setOtpSent(true);

    const expiry = Number(data?.otpExpiresIn ?? data?.expiresIn ?? 0);
    setSecondsLeft(expiry > 0 ? expiry : RESEND_DELAY);
  };

  const handleSendCode = async () => {
    if (sendingOtp || !email || (!isGoogleOnly && !password.trim())) return;

    setSendingOtp(true);
    setError('');

    try {
      const result = await customerAuth.sendCustomerReactivateOtp({
        email,
        password,
      });

      handleOtpResponse(result);
    } catch (err) {
      setError(err.userMessage || 'Failed to send the verification code. Please try again.');
    } finally {
      setSendingOtp(false);
    }
  };

  const handleGoogleCredential = async (idToken) => {
    if (sendingOtp || !idToken) return;

    setSendingOtp(true);
    setError('');

    try {
      const result = await customerAuth.sendCustomerReactivateOtp({
        idToken,
      });

      handleOtpResponse(result);
    } catch (err) {
      setError(err.userMessage || 'Google verification failed. Please try again.');
    } finally {
      setSendingOtp(false);
    }
  };

  const handleReactivate = async (event) => {
    event.preventDefault();

    if (!canVerify || verifying) return;

    setVerifying(true);
    setError('');

    try {
      await customerAuth.reactivateCustomerAccount({
        requestId,
        otp: otp.trim(),
      });

      setCompleted(true);
    } catch (err) {
      setError(err.userMessage || 'Failed to reactivate your account. Please try again.');
    } finally {
      setVerifying(false);
    }
  };

  const handleContinue = () => {
    const params = new URLSearchParams();

    if (next) params.set('next', next);

    navigate(
      `/customer/login${params.toString() ? `?${params.toString()}` : ''}`,
      {
        replace: true,
        state: {
          email,
          notice: 'Your account has been successfully reactivated. You can now log in.',
        },
      }
    );
  };

  const handleCancel = () => {
    const params = new URLSearchParams();

    if (next) params.set('next', next);

    navigate(
      `/customer/login${params.toString() ? `?${params.toString()}` : ''}`,
      { replace: true }
    );
  };

  return (
    <AuthLayout>
      <SEO
        title="Reactivate account | Insanjo"
        description="Reactivate your Insanjo customer account."
        url="https://insanjo.com/customer/reactivate-account"
      />

      {!completed ? (
        <>
          <AuthHeading
            title="Reactivate your account"
            subtitle="Your Insanjo account is currently deactivated. Verify your identity to restore access."
          />

          <div className="mt-7 rounded-xl border border-line bg-surface p-4">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent/10 text-accent">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  className="h-5 w-5"
                >
                  <path
                    d="M20 7v5h-5M4 17v-5h5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M5.6 9a7 7 0 0 1 11.8-2L20 12M4 12l2.6 5a7 7 0 0 0 11.8-2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>

              <div className="min-w-0">
                <p className="text-sm font-semibold text-ink">
                  Restore your customer account
                </p>
                <p className="mt-1 text-sm leading-6 text-muted">
                  Complete the verification process below to reactivate your account.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-4 rounded-xl border border-line bg-surface px-4 py-3">
            <p className="text-xs font-medium uppercase tracking-wide text-muted">
              Account email
            </p>
            <p className="mt-1 break-all text-sm font-semibold text-ink">
              {email || 'Email address unavailable'}
            </p>
          </div>

          <FormAlert className="mt-5">{error}</FormAlert>

          {!otpSent ? (
            <div className="mt-6 space-y-4">
              {!isGoogleOnly ? (
                <>
                  <PasswordField
                    label="Password"
                    placeholder="Enter your account password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    autoComplete="current-password"
                    disabled={sendingOtp}
                  />

                  <p className="-mt-2 text-xs leading-5 text-muted">
                    Enter your account password to verify your identity. We’ll send a verification code to your email.
                  </p>

                  <PrimaryButton
                    block
                    loading={sendingOtp}
                    loadingLabel="Sending code"
                    disabled={!email || !password.trim()}
                    onClick={handleSendCode}
                  >
                    Send verification code
                  </PrimaryButton>
                </>
              ) : (
                <>
                  <p className="text-sm leading-6 text-muted">
                    This account uses Google sign-in. Continue with Google to verify your identity and receive a verification code.
                  </p>

                  <GoogleButton
                    onCredential={handleGoogleCredential}
                    onError={setError}
                    busy={sendingOtp}
                    disabled={!email}
                  />
                </>
              )}
            </div>
          ) : (
            <form onSubmit={handleReactivate} className="mt-7">
              <div>
                <label
                  htmlFor="reactivation-otp"
                  className="mb-2 block text-sm font-medium text-ink"
                >
                  Verification code
                </label>

                <input
                  id="reactivation-otp"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={otp}
                  onChange={(event) =>
                    setOtp(event.target.value.replace(/\D/g, '').slice(0, 6))
                  }
                  placeholder="Enter 6-digit code"
                  disabled={verifying}
                  className="h-12 w-full rounded-lg border border-line bg-surface px-4 text-center text-lg font-semibold tracking-[0.35em] text-ink outline-none transition focus:border-accent"
                />

                <p className="mt-3 text-sm leading-6 text-muted">
                  Enter the six-digit verification code sent to{' '}
                  <span className="font-medium text-ink">{email}</span>.
                </p>
              </div>

              <div className="mt-5 flex items-center justify-between gap-3 text-sm">
                {canResend ? (
                  <button
                    type="button"
                    onClick={isGoogleOnly ? undefined : handleSendCode}
                    disabled={sendingOtp || isGoogleOnly}
                    className="font-semibold text-accent transition hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {sendingOtp ? 'Sending code...' : 'Resend code'}
                  </button>
                ) : (
                  <p className="text-muted">
                    Resend available in{' '}
                    <span className="font-medium tabular-nums text-ink">
                      {formatCountdown(secondsLeft)}
                    </span>
                  </p>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setOtpSent(false);
                    setOtp('');
                    setRequestId('');
                    setSecondsLeft(0);
                    setError('');
                  }}
                  className="font-medium text-muted transition hover:text-ink"
                >
                  Change details
                </button>
              </div>

              <PrimaryButton
                block
                className="mt-7"
                loading={verifying}
                loadingLabel="Reactivating account"
                disabled={!canVerify || verifying}
              >
                Reactivate account
              </PrimaryButton>
            </form>
          )}

          <div className="mt-7 text-center">
            <button
              type="button"
              onClick={handleCancel}
              className="text-sm font-medium text-muted transition hover:text-ink"
            >
              Back to login
            </button>
          </div>
        </>
      ) : (
        <div className="py-8 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-500/10 text-green-600">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="h-8 w-8"
            >
              <path
                d="m5 12 4 4L19 6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>

          <h2 className="mt-6 text-xl font-semibold text-ink">
            Account reactivated
          </h2>

          <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-muted">
            Your Insanjo customer account has been successfully reactivated. You can now continue to log in.
          </p>

          <PrimaryButton block className="mt-7" onClick={handleContinue}>
            Continue to login
          </PrimaryButton>
        </div>
      )}
    </AuthLayout>
  );
}
