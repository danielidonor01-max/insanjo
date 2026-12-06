
import { useState, useEffect, useRef } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  Lock,
  Eye,
  EyeOff,
  Mail,
  Phone,
  User,
  Store,
  Package,
  Users,
  Gift,
  CheckCircle,
  Smartphone,
  Loader2,
  AlertCircle,
  LogOut,
  ShieldCheck,
  RefreshCw,
} from "lucide-react";

import PasswordStrength from "../components/PasswordStrength";
import AuthBrandPanel from "../components/auth/AuthBrandPanel";
import SEO from "../components/SEO";
import Logo from "../components/Logo";
import { GoogleButton } from "../components/auth/ui";

import { useAuth } from "../hooks/useAuth";
import { useGoogleSignIn } from "../hooks/useGoogleSignIn";

import { withNext } from "../utils/authRedirect";
import { getAppDeepLink, APP_STORE_URL } from "../utils/appLinks";

import {
  REFERRAL_FORMAT,
  normalizeCode,
  getInvitedByCode,
  saveInvitedByCode,
} from "../utils/referral";

import {
  checkEmail,
  checkReferralCode,
  requestOtp,
  verifyOtp,
  resendOtp,
} from "../services/auth";

const EMAIL_FORMAT = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_FORMAT = /^\+?\d{10,14}$/;
const OTP_LENGTH = 6;
const RESEND_SECONDS = 120;

const SEO_PROPS = {
  title: "Join Insanjo | Vendor sign up",
  description:
    "Create your Insanjo vendor account and manage your goods, sales and team in one place.",
  url: "https://insanjo.com/signup",
};

function getNameParts(fullName) {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);

  return {
    firstName: parts[0] || "",
    lastName: parts.slice(1).join(" "),
  };
}

function getApiMessage(response, fallback) {
  return (
    response?.message ||
    response?.data?.message ||
    response?.error ||
    fallback
  );
}

export default function VendorSignup() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const { user, isAuthenticated, logout } = useAuth();



  const linkCode = normalizeCode(searchParams.get("ref"));
  const invitedCode = linkCode || getInvitedByCode();

  const [form, setForm] = useState({
    businessName: "",
    fullName: "",
    email: "",
    phone: "",
    password: "",
    confirm: "",
    referralCode: invitedCode,
    acceptTerms: false,
  });

  const [show, setShow] = useState({
    password: false,
    confirm: false,
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const [otpStep, setOtpStep] = useState(false);
  const [otp, setOtp] = useState("");
  const [resendCountdown, setResendCountdown] = useState(0);
  const [resending, setResending] = useState(false);

  const google = useGoogleSignIn({
    role: "vendor",
    onError: setError,
  });

  const firstFieldRef = useRef(null);
  const otpFieldRef = useRef(null);

  useEffect(() => {
    saveInvitedByCode(linkCode);
  }, [linkCode]);

  useEffect(() => {
    firstFieldRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!otpStep || resendCountdown <= 0) return;

    const timer = window.setTimeout(() => {
      setResendCountdown((previous) => Math.max(0, previous - 1));
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [otpStep, resendCountdown]);

  useEffect(() => {
    if (otpStep) {
      otpFieldRef.current?.focus();
    }
  }, [otpStep]);

  const referralCode = normalizeCode(form.referralCode);
  const referralLooksWrong =
    referralCode && !REFERRAL_FORMAT.test(referralCode);

  const update = (field) => (event) => {
    const value =
      event.target.type === "checkbox"
        ? event.target.checked
        : event.target.value;

    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));

    if (error) setError("");
  };

  const validate = () => {
    if (!form.businessName.trim()) {
      return "Please enter your business name.";
    }

    if (!form.fullName.trim()) {
      return "Please enter your full name.";
    }

    const { firstName, lastName } = getNameParts(form.fullName);

    if (!firstName || !lastName) {
      return "Please enter both your first name and last name.";
    }

    if (!EMAIL_FORMAT.test(form.email.trim())) {
      return "Please enter a valid email address.";
    }

    if (!PHONE_FORMAT.test(form.phone.replace(/[\s-]/g, ""))) {
      return "Please enter a valid phone number, e.g. 08012345678 or +2348012345678.";
    }

    if (form.password.length < 8) {
      return "Password must be at least 8 characters.";
    }

    if (form.password !== form.confirm) {
      return "Passwords do not match.";
    }

    if (!form.acceptTerms) {
      return "Please accept the Terms & Privacy Policy to continue.";
    }

    if (referralLooksWrong) {
      return "Please enter a valid referral code or leave the field blank.";
    }

    return "";
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const validationError = validate();

    if (validationError) {
      setError(validationError);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const email = form.email.trim().toLowerCase();
      const { firstName, lastName } = getNameParts(form.fullName);

      // 1. Check whether this email can be used for registration.
      const emailResult = await checkEmail(email);

      if (emailResult?.success === false) {
        throw new Error(
          getApiMessage(emailResult, "Unable to check this email address.")
        );
      }

      const emailData = emailResult?.data ?? emailResult;

      if (emailData?.exists) {
        if (emailData.requiresReactivation) {
          throw new Error(
            "This account requires reactivation. Please use the account reactivation option."
          );
        }

        if (emailData.reason === "account_deleted") {
          throw new Error(
            "An account associated with this email was deleted. Please contact support for assistance."
          );
        }

        if (emailData.requiresLogin) {
          throw new Error(
            "An account already exists with this email. Please log in instead."
          );
        }

        throw new Error(
          "This email address is already registered. Please log in."
        );
      }

      // 2. Validate the referral code when one is supplied.
      if (referralCode) {
        const validReferral = await checkReferralCode(
          referralCode,
          email
        );

        if (!validReferral) {
          throw new Error(
            "This referral code is invalid. Please check it and try again."
          );
        }
      }

      // 3. Request the registration OTP.
      const result = await requestOtp({
        firstName,
        lastName,
        email,
        password: form.password,
        referredBy: referralCode || null,
      });

      if (result?.success === false) {
        if (result?.data?.requiresReactivation) {
          throw new Error(
            "This account requires reactivation. Please use the account reactivation option."
          );
        }

        throw new Error(
          getApiMessage(result, "Unable to send your verification code.")
        );
      }

      const resultData = result?.data ?? result;

      if (resultData?.requiresReactivation) {
        throw new Error(
          "This account requires reactivation. Please use the account reactivation option."
        );
      }

      // Registration is pending until the OTP is verified.
      setOtp("");
      setOtpStep(true);
      setResendCountdown(RESEND_SECONDS);
    } catch (err) {
      setError(
        err.userMessage ||
        err.message ||
        "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (event) => {
    event.preventDefault();

    if (!/^\d{6}$/.test(otp.trim())) {
      setError("Please enter the 6-digit verification code.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const result = await verifyOtp({
        email: form.email.trim().toLowerCase(),
        otp: otp.trim(),
      });

      if (result?.success === false) {
        throw new Error(
          getApiMessage(result, "Invalid verification code. Please try again.")
        );
      }

      // OTP verification does not issue a login session.
      // Do not set an authenticated user here.
      setOtpStep(false);
      setSuccess(true);
    } catch (err) {
      setError(
        err.userMessage ||
        err.message ||
        "Unable to verify your code. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (resendCountdown > 0 || resending) return;

    setResending(true);
    setError("");

    try {
      const result = await resendOtp(form.email.trim().toLowerCase());

      if (result?.success === false) {
        throw new Error(
          getApiMessage(result, "Unable to resend your verification code.")
        );
      }

      setResendCountdown(RESEND_SECONDS);
      setOtp("");
    } catch (err) {
      setError(
        err.userMessage ||
        err.message ||
        "Unable to resend your verification code."
      );
    } finally {
      setResending(false);
    }
  };

  const inputClass =
    "w-full rounded-lg border border-line bg-canvas py-3 pl-11 pr-4 text-sm text-ink placeholder:text-faint transition-all duration-200 focus:border-accent focus:outline-none focus:ring-[3px] focus:ring-accent/15";

  const labelClass =
    "mb-2 block text-xs font-semibold uppercase tracking-wider text-faint";

  const iconClass =
    "pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-faint";

  // Verified screen
  if (success) {
    return (
      <>
        <SEO {...SEO_PROPS} />

        <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-5 py-16 sm:px-8">
          <div className="w-full max-w-sm text-center">
            <div className="mb-10 flex justify-center">
              <Logo height={28} />
            </div>

            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-accent-soft">
              <CheckCircle className="text-accent" size={30} />
            </div>

            <h1 className="font-serif text-2xl font-semibold text-ink">
              Email verified
            </h1>

            <p className="mt-2 text-sm leading-relaxed text-muted">
              Your registration has been verified,{" "}
              {form.fullName.trim().split(" ")[0]}. Continue in the Insanjo app
              to log in and set up your store.
            </p>

            <div className="mt-6 rounded-xl border border-line bg-surface px-4 py-3.5">
              <p className="text-xs text-faint">Verified email address</p>
              <p className="mt-1 break-all text-sm font-semibold text-ink">
                {form.email.trim().toLowerCase()}
              </p>
            </div>

            <div className="mt-8 space-y-4">
              <a
                href={getAppDeepLink("login")}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-ink px-5 py-3 text-sm font-semibold text-canvas transition-all duration-300 hover:bg-accent"
              >
                <Smartphone size={16} />
                Open the Insanjo app
              </a>

              <p className="text-xs text-faint">
                No app yet?{" "}
                <a
                  href={APP_STORE_URL}
                  className="font-medium text-accent underline-offset-2 hover:underline"
                >
                  Download Insanjo
                </a>
              </p>

              <Link
                to="/invite"
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-line px-5 py-3 text-sm font-semibold text-ink transition-colors hover:border-accent hover:text-accent"
              >
                <Gift size={16} />
                Invite other vendors
              </Link>

              <Link
                to="/"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-muted transition-colors hover:text-ink"
              >
                <ArrowLeft size={14} />
                Back to home
              </Link>
            </div>
          </div>
        </div>
      </>
    );
  }

  // Split-screen layout
  return (
    <>
      <SEO {...SEO_PROPS} />

      <div className="flex min-h-screen flex-col lg:flex-row">
        <AuthBrandPanel
          heroImage="/2.png"
          heroHeading={
            <>
              manage your goods
              <br />
              better
            </>
          }
          heroParagraph="Sales, inventory and your team in one place — and customers who can find you."
          trustItems={[
            { icon: Package, text: "Track stock without the guesswork" },
            { icon: Store, text: "Get discovered by customers near you" },
            { icon: Users, text: "Run your team from one dashboard" },
          ]}
        />

        <div className="flex flex-1 items-center justify-center bg-canvas px-6 py-12 lg:px-16">
          <div className="w-full max-w-sm">
            <div className="mb-8">
              <Logo height={24} />
            </div>

            {isAuthenticated && (
              <div className="mb-6 flex items-center justify-between gap-3 rounded-lg border border-line bg-surface px-3.5 py-2.5">
                <p className="text-xs text-muted">
                  You're logged in as{" "}
                  <span className="font-semibold text-ink">
                    {user?.fullName || user?.name || user?.email}
                  </span>
                  .
                </p>

                <button
                  type="button"
                  onClick={logout}
                  className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-accent hover:underline"
                >
                  <LogOut size={12} />
                  Log out
                </button>
              </div>
            )}

            {otpStep ? (
              <>
                <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-accent-soft">
                  <ShieldCheck size={23} className="text-accent" />
                </div>

                <h1 className="font-serif text-2xl font-semibold text-ink">
                  Verify your email
                </h1>

                <p className="mt-2 text-sm leading-relaxed text-muted">
                  We sent a 6-digit verification code to{" "}
                  <span className="font-semibold text-ink">
                    {form.email.trim().toLowerCase()}
                  </span>
                  . Enter the code below to complete your registration.
                </p>

                <form
                  onSubmit={handleVerifyOtp}
                  noValidate
                  className="mt-7 space-y-5"
                >
                  <div>
                    <label htmlFor="signup-otp" className={labelClass}>
                      Verification code
                    </label>

                    <input
                      ref={otpFieldRef}
                      id="signup-otp"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={OTP_LENGTH}
                      placeholder="000000"
                      value={otp}
                      onChange={(event) => {
                        setOtp(
                          event.target.value
                            .replace(/\D/g, "")
                            .slice(0, OTP_LENGTH)
                        );
                        if (error) setError("");
                      }}
                      className="w-full rounded-lg border border-line bg-canvas px-4 py-4 text-center font-mono text-2xl tracking-[0.5em] text-ink placeholder:text-faint focus:border-accent focus:outline-none focus:ring-[3px] focus:ring-accent/15"
                    />
                  </div>

                  {error && (
                    <div
                      role="alert"
                      className="flex items-start gap-2 rounded-lg bg-red-50 px-3.5 py-2.5 dark:bg-red-950/20"
                    >
                      <AlertCircle
                        size={14}
                        className="mt-0.5 shrink-0 text-red-500"
                      />
                      <p className="text-xs font-medium text-red-600 dark:text-red-400">
                        {error}
                      </p>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading || otp.length !== OTP_LENGTH}
                    className="flex w-full items-center justify-center gap-2 rounded-lg bg-ink px-5 py-3 text-sm font-semibold text-canvas transition-all duration-300 hover:bg-accent disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {loading ? (
                      <>
                        <Loader2 size={16} className="animate-spin" />
                        Verifying…
                      </>
                    ) : (
                      "Verify email"
                    )}
                  </button>
                </form>

                <div className="mt-6 text-center">
                  <p className="text-xs text-faint">
                    Didn't receive the code?
                  </p>

                  <button
                    type="button"
                    onClick={handleResendOtp}
                    disabled={resending || resendCountdown > 0}
                    className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-accent hover:underline disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {resending ? (
                      <>
                        <Loader2 size={13} className="animate-spin" />
                        Sending…
                      </>
                    ) : resendCountdown > 0 ? (
                      `Resend code in ${Math.floor(
                        resendCountdown / 60
                      )}:${String(resendCountdown % 60).padStart(2, "0")}`
                    ) : (
                      <>
                        <RefreshCw size={13} />
                        Resend verification code
                      </>
                    )}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setOtpStep(false);
                    setOtp("");
                    setError("");
                  }}
                  className="mt-7 flex w-full items-center justify-center gap-1.5 text-xs font-medium text-muted transition-colors hover:text-ink"
                >
                  <ArrowLeft size={13} />
                  Back to registration
                </button>
              </>
            ) : (
              <>
                <h1 className="font-serif text-2xl font-semibold text-ink">
                  Create your vendor account
                </h1>

                <p className="mt-1.5 text-sm leading-relaxed text-muted">
                  Join Insanjo and manage your goods better.
                </p>

                {linkCode && (
                  <div className="mt-5 flex items-center gap-2.5 rounded-lg border border-accent/30 bg-accent-soft px-3.5 py-2.5">
                    <Gift size={16} className="shrink-0 text-accent" />
                    <p className="text-xs text-ink">
                      You were invited with code{" "}
                      <span className="font-mono font-semibold tracking-wide">
                        {linkCode}
                      </span>
                    </p>
                  </div>
                )}

                <form
                  onSubmit={handleSubmit}
                  noValidate
                  className="mt-7 space-y-5"
                >
                  <div>
                    <label htmlFor="business-name" className={labelClass}>
                      Business name
                    </label>

                    <div className="relative">
                      <Store size={16} className={iconClass} />
                      <input
                        ref={firstFieldRef}
                        id="business-name"
                        type="text"
                        autoComplete="organization"
                        placeholder="e.g. Ada's Hardware & Building Co."
                        value={form.businessName}
                        onChange={update("businessName")}
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="full-name" className={labelClass}>
                      Full name
                    </label>

                    <div className="relative">
                      <User size={16} className={iconClass} />
                      <input
                        id="full-name"
                        type="text"
                        autoComplete="name"
                        placeholder="Your full name"
                        value={form.fullName}
                        onChange={update("fullName")}
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="email" className={labelClass}>
                      Email
                    </label>

                    <div className="relative">
                      <Mail size={16} className={iconClass} />
                      <input
                        id="email"
                        type="email"
                        autoComplete="email"
                        placeholder="you@business.com"
                        value={form.email}
                        onChange={update("email")}
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="phone" className={labelClass}>
                      Phone number
                    </label>

                    <div className="relative">
                      <Phone size={16} className={iconClass} />
                      <input
                        id="phone"
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        placeholder="08012345678"
                        value={form.phone}
                        onChange={update("phone")}
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="password" className={labelClass}>
                      Password
                    </label>

                    <div className="relative">
                      <Lock size={16} className={iconClass} />
                      <input
                        id="password"
                        type={show.password ? "text" : "password"}
                        autoComplete="new-password"
                        placeholder="Min. 8 characters"
                        value={form.password}
                        onChange={update("password")}
                        className={`${inputClass} pr-11`}
                      />

                      <button
                        type="button"
                        onClick={() =>
                          setShow((previous) => ({
                            ...previous,
                            password: !previous.password,
                          }))
                        }
                        tabIndex={-1}
                        aria-label={
                          show.password ? "Hide password" : "Show password"
                        }
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-faint transition-colors hover:text-muted"
                      >
                        {show.password ? (
                          <EyeOff size={16} />
                        ) : (
                          <Eye size={16} />
                        )}
                      </button>
                    </div>

                    <PasswordStrength
                      password={form.password}
                      confirmPassword={form.confirm}
                    />
                  </div>

                  <div>
                    <label htmlFor="confirm-password" className={labelClass}>
                      Confirm password
                    </label>

                    <div className="relative">
                      <Lock size={16} className={iconClass} />
                      <input
                        id="confirm-password"
                        type={show.confirm ? "text" : "password"}
                        autoComplete="new-password"
                        placeholder="Re-enter your password"
                        value={form.confirm}
                        onChange={update("confirm")}
                        className={`${inputClass} pr-11`}
                      />

                      <button
                        type="button"
                        onClick={() =>
                          setShow((previous) => ({
                            ...previous,
                            confirm: !previous.confirm,
                          }))
                        }
                        tabIndex={-1}
                        aria-label={
                          show.confirm ? "Hide password" : "Show password"
                        }
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-faint transition-colors hover:text-muted"
                      >
                        {show.confirm ? (
                          <EyeOff size={16} />
                        ) : (
                          <Eye size={16} />
                        )}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="referral-code" className={labelClass}>
                      Referral code{" "}
                      <span className="normal-case tracking-normal">
                        (optional)
                      </span>
                    </label>

                    <div className="relative">
                      <Gift size={16} className={iconClass} />
                      <input
                        id="referral-code"
                        type="text"
                        autoComplete="off"
                        autoCapitalize="characters"
                        spellCheck={false}
                        placeholder="e.g. INS088BE5CF"
                        value={form.referralCode}
                        onChange={update("referralCode")}
                        className={`${inputClass} font-mono uppercase tracking-wide`}
                      />
                    </div>

                    {referralLooksWrong && (
                      <p className="mt-1.5 text-xs text-faint">
                        Referral codes look like INS088BE5CF — double-check it,
                        or leave it blank.
                      </p>
                    )}
                  </div>

                  <label className="flex items-start gap-2.5 text-xs leading-relaxed text-muted">
                    <input
                      type="checkbox"
                      checked={form.acceptTerms}
                      onChange={update("acceptTerms")}
                      className="mt-0.5 h-4 w-4 shrink-0 accent-(--color-accent)"
                    />

                    <span>
                      I agree to Insanjo's{" "}
                      <Link
                        to="/legal/terms-and-privacy"
                        target="_blank"
                        className="font-medium text-accent underline-offset-2 hover:underline"
                      >
                        Terms &amp; Privacy Policy
                      </Link>
                    </span>
                  </label>

                  {error && (
                    <div
                      role="alert"
                      className="flex items-start gap-2 rounded-lg bg-red-50 px-3.5 py-2.5 dark:bg-red-950/20"
                    >
                      <AlertCircle
                        size={14}
                        className="mt-0.5 shrink-0 text-red-500"
                      />
                      <p className="text-xs font-medium text-red-600 dark:text-red-400">
                        {error}
                      </p>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading || google.busy}
                    className="flex w-full items-center justify-center gap-2 rounded-lg bg-ink px-5 py-3 text-sm font-semibold text-canvas transition-all duration-300 hover:bg-accent disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {loading ? (
                      <>
                        <Loader2 size={16} className="animate-spin" />
                        Sending verification code…
                      </>
                    ) : (
                      "Create account"
                    )}
                  </button>
                </form>

                <div className="my-6 flex items-center gap-3">
                  <div className="h-px flex-1 bg-line" />
                  <span className="text-xs text-faint">
                    OR SIGN UP WITH
                  </span>
                  <div className="h-px flex-1 bg-line" />
                </div>

                <GoogleButton
                  onCredential={google.handleCredential}
                  onError={setError}
                  busy={google.busy}
                  disabled={loading || resending}
                />

                <p className="mt-8 text-center text-xs text-faint">
                  Already have an account?{" "}
                  <Link
                    to={withNext("/login", searchParams)}
                    className="font-medium text-accent hover:underline"
                  >
                    Log in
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
