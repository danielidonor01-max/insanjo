
import { useEffect, useState } from "react";
import {
  Link,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock3,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  RefreshCw,
  ShieldCheck,
  Store,
  Gift,
  Users,
  AlertCircle,
} from "lucide-react";

import AuthBrandPanel from "../../components/auth/AuthBrandPanel";
import SEO from "../../components/SEO";
import Logo from "../../components/Logo";
import { useAuth } from "../../hooks/useAuth";
import {
  sendReactivateOtp,
  reactivateAccount,
} from "../../services/auth";

const RESEND_DELAY = 24 * 60 * 60;

function formatCountdown(seconds) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = seconds % 60;

  return [
    String(hours).padStart(2, "0"),
    String(minutes).padStart(2, "0"),
    String(remainingSeconds).padStart(2, "0"),
  ].join(":");
}

export default function ReactivateAccount() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const { completeReactivation } = useAuth();

  const email = searchParams.get("email") || "";
  const loginMethod = searchParams.get("loginMethod") || "email";
  const next = searchParams.get("next") || "";

  const isGoogleOnly = loginMethod === "google";

  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [requestId, setRequestId] = useState("");

  const [otpSent, setOtpSent] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);

  const [sendingOtp, setSendingOtp] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [completed, setCompleted] = useState(false);

  useEffect(() => {
    if (secondsLeft <= 0) return;

    const timer = window.setInterval(() => {
      setSecondsLeft((previous) =>
        previous > 0 ? previous - 1 : 0
      );
    }, 1000);

    return () => window.clearInterval(timer);
  }, [secondsLeft]);

  const handleSendCode = async () => {
    if (sendingOtp) return;

    if (!email) {
      setError(
        "We couldn't identify your account email. Please return to login and try again."
      );
      return;
    }

    if (isGoogleOnly) {
      setError(
        "Google account reactivation requires Google authentication. This website login currently supports email and password accounts. Please reactivate your account through the Insanjo mobile app."
      );
      return;
    }

    if (!password.trim()) {
      setError("Please enter your account password.");
      return;
    }

    setSendingOtp(true);
    setError("");

    try {
      const response = await sendReactivateOtp({
        email,
        password,
      });

      const data = response?.data ?? response;
      const id = data?.requestId;

      if (!id) {
        throw new Error(
          response?.message ||
            "We couldn't start the reactivation process. Please try again."
        );
      }

      const expiry = Number(
        data?.otpExpiresIn ?? data?.expiresIn ?? 0
      );

      setRequestId(id);
      setOtp("");
      setOtpSent(true);
      setSecondsLeft(
        expiry > 0 ? expiry : RESEND_DELAY
      );
    } catch (err) {
      setError(
        err?.userMessage ||
          err?.message ||
          "Failed to send the verification code. Please try again."
      );
    } finally {
      setSendingOtp(false);
    }
  };

  const handleReactivate = async (event) => {
    event.preventDefault();

    if (loading || otp.length !== 6 || !requestId) return;

    setLoading(true);
    setError("");

    try {
      const result = await reactivateAccount({
        requestId,
        otp,
      });

      await completeReactivation(result);

      setCompleted(true);
    } catch (err) {
      setError(
        err?.userMessage ||
          err?.message ||
          "We couldn't reactivate your account. Please check your code and try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleContinue = () => {
    const params = new URLSearchParams();

    if (next) {
      params.set("next", next);
    }

    const query = params.toString();

    navigate(query ? `/login?${query}` : "/login", {
      replace: true,
    });
  };

  const inputClass =
    "w-full rounded-lg border border-line bg-canvas px-4 py-3 text-sm text-ink placeholder:text-faint transition-all duration-200 focus:border-accent focus:outline-none focus:ring-[3px] focus:ring-accent/15";

  const labelClass =
    "mb-2 block text-xs font-semibold uppercase tracking-wider text-faint";

  return (
    <>
      <SEO
        title="Reactivate Account | Insanjo"
        description="Restore access to your Insanjo vendor account."
        url="https://insanjo.com/reactivate-account"
      />

      <div className="flex min-h-screen flex-col lg:flex-row">
        <AuthBrandPanel
          heroImage="/2.png"
          heroHeading={
            <>
              your business
              <br />
              journey continues
            </>
          }
          heroParagraph="Your Insanjo account is waiting. Complete a quick verification to restore access."
          trustItems={[
            {
              icon: Store,
              text: "One account for your whole business",
            },
            {
              icon: Gift,
              text: "Keep your vendor referral benefits",
            },
            {
              icon: Users,
              text: "Reconnect with your business network",
            },
          ]}
        />

        <div className="flex flex-1 items-center justify-center bg-canvas px-6 py-12 lg:px-16">
          <div className="w-full max-w-sm">
            <div className="mb-8">
              <Logo height={24} />
            </div>

            {completed ? (
              <div className="py-6">
                <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 dark:bg-emerald-950/30">
                  <CheckCircle2
                    size={30}
                    className="text-emerald-600 dark:text-emerald-400"
                  />
                </div>

                <h1 className="font-serif text-2xl font-semibold text-ink">
                  Account reactivated
                </h1>

                <p className="mt-3 text-sm leading-relaxed text-muted">
                  Your Insanjo vendor account has been successfully
                  reactivated. You can now log in and continue where
                  you left off.
                </p>

                <button
                  type="button"
                  onClick={handleContinue}
                  className="mt-8 flex w-full items-center justify-center gap-2 rounded-lg bg-ink px-5 py-3 text-sm font-semibold text-canvas transition-all duration-300 hover:bg-accent"
                >
                  Continue to login
                  <ArrowRight size={16} />
                </button>
              </div>
            ) : (
              <>
                <Link
                  to="/login"
                  className="mb-6 inline-flex items-center gap-2 text-xs font-medium text-muted transition-colors hover:text-ink"
                >
                  <ArrowLeft size={14} />
                  Back to login
                </Link>

                <div className="mb-7">
                  <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-accent-soft">
                    <RefreshCw
                      size={21}
                      className="text-accent"
                    />
                  </div>

                  <h1 className="font-serif text-2xl font-semibold text-ink">
                    Reactivate your account
                  </h1>

                  <p className="mt-2 text-sm leading-relaxed text-muted">
                    Your account is currently deactivated. Verify
                    your identity to restore access.
                  </p>
                </div>

                <div className="mb-6 rounded-xl border border-line bg-card p-4">
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-faint">
                    Account email
                  </p>

                  <div className="flex min-w-0 items-center gap-2">
                    <Mail
                      size={16}
                      className="shrink-0 text-accent"
                    />

                    <p className="truncate text-sm font-medium text-ink">
                      {email || "Email unavailable"}
                    </p>
                  </div>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="mb-5 flex items-start gap-2 rounded-lg bg-red-50 px-3.5 py-3 dark:bg-red-950/20"
                  >
                    <AlertCircle
                      size={15}
                      className="mt-0.5 shrink-0 text-red-500"
                    />

                    <p className="text-xs leading-relaxed text-red-600 dark:text-red-400">
                      {error}
                    </p>
                  </div>
                )}

                {!otpSent ? (
                  <form
                    onSubmit={(event) => {
                      event.preventDefault();
                      handleSendCode();
                    }}
                    className="space-y-5"
                  >
                    {!isGoogleOnly && (
                      <div>
                        <label
                          htmlFor="password"
                          className={labelClass}
                        >
                          Account password
                        </label>

                        <div className="relative">
                          <Lock
                            size={16}
                            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-faint"
                          />

                          <input
                            id="password"
                            type="password"
                            autoComplete="current-password"
                            placeholder="Enter your account password"
                            value={password}
                            onChange={(event) => {
                              setPassword(event.target.value);
                              setError("");
                            }}
                            className={`${inputClass} pl-11`}
                            required
                          />
                        </div>

                        <p className="mt-2 text-xs leading-relaxed text-muted">
                          For security, we'll verify your account
                          before sending a reactivation code.
                        </p>
                      </div>
                    )}

                    {isGoogleOnly && (
                      <div className="rounded-lg border border-line bg-card p-4">
                        <p className="text-sm leading-relaxed text-muted">
                          This account uses Google authentication.
                          Reactivation through this website is not
                          currently available for Google-only
                          accounts.
                        </p>
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={
                        sendingOtp ||
                        !email ||
                        isGoogleOnly ||
                        !password.trim()
                      }
                      className="flex w-full items-center justify-center gap-2 rounded-lg bg-ink px-5 py-3 text-sm font-semibold text-canvas transition-all duration-300 hover:bg-accent disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {sendingOtp ? (
                        <>
                          <Loader2
                            size={16}
                            className="animate-spin"
                          />
                          Sending verification code…
                        </>
                      ) : (
                        <>
                          <Mail size={16} />
                          Send verification code
                        </>
                      )}
                    </button>
                  </form>
                ) : (
                  <form
                    onSubmit={handleReactivate}
                    className="space-y-5"
                  >
                    <div>
                      <div className="mb-4">
                        <h2 className="text-sm font-semibold text-ink">
                          Verify your email
                        </h2>

                        <p className="mt-1 text-xs leading-relaxed text-muted">
                          Enter the six-digit verification code
                          sent to your email address.
                        </p>
                      </div>

                      <label
                        htmlFor="otp"
                        className={labelClass}
                      >
                        Verification code
                      </label>

                      <input
                        id="otp"
                        type="text"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        maxLength={6}
                        placeholder="000000"
                        value={otp}
                        onChange={(event) => {
                          const value = event.target.value
                            .replace(/\D/g, "")
                            .slice(0, 6);

                          setOtp(value);
                          setError("");
                        }}
                        className={`${inputClass} text-center text-xl font-semibold tracking-[0.65em]`}
                        required
                      />

                      <div className="mt-4 flex items-center justify-between gap-3">
                        {secondsLeft > 0 ? (
                          <p className="flex items-center gap-1.5 text-xs text-muted">
                            <Clock3 size={13} />
                            Resend available in{" "}
                            <span className="font-semibold tabular-nums text-ink">
                              {formatCountdown(secondsLeft)}
                            </span>
                          </p>
                        ) : (
                          <button
                            type="button"
                            onClick={handleSendCode}
                            disabled={sendingOtp}
                            className="text-xs font-semibold text-accent hover:underline disabled:opacity-50"
                          >
                            {sendingOtp
                              ? "Sending..."
                              : "Resend code"}
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => {
                            setOtpSent(false);
                            setOtp("");
                            setRequestId("");
                            setError("");
                            setSecondsLeft(0);
                          }}
                          className="text-xs font-medium text-muted hover:text-ink"
                        >
                          Change details
                        </button>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={
                        loading ||
                        otp.length !== 6 ||
                        !requestId
                      }
                      className="flex w-full items-center justify-center gap-2 rounded-lg bg-ink px-5 py-3 text-sm font-semibold text-canvas transition-all duration-300 hover:bg-accent disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {loading ? (
                        <>
                          <Loader2
                            size={16}
                            className="animate-spin"
                          />
                          Reactivating account…
                        </>
                      ) : (
                        <>
                          <ShieldCheck size={16} />
                          Reactivate account
                        </>
                      )}
                    </button>
                  </form>
                )}

                <p className="mt-8 text-center text-xs text-faint">
                  Need help?{" "}
                  <Link
                    to="/login"
                    className="font-medium text-accent hover:underline"
                  >
                    Return to login
                  </Link>
                </p>
              </>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
