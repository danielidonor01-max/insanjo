
import { useEffect, useRef, useState } from "react";
import {
  Link,
  Navigate,
  useNavigate,
} from "react-router-dom";
import {
  Lock,
  Eye,
  EyeOff,
  User,
  Loader2,
  AlertCircle,
  Store,
  Gift,
  Users,
  ShieldCheck,
} from "lucide-react";

import AuthBrandPanel from "../components/auth/AuthBrandPanel";
import SEO from "../components/SEO";
import Logo from "../components/Logo";
import { GoogleButton } from "../components/auth/ui";

import { useAuth } from "../hooks/useAuth";
import { useGoogleSignIn } from "../hooks/useGoogleSignIn";

const VENDOR_DASHBOARD = "/vendor/dashboard";

export default function Login() {
  const navigate = useNavigate();

  const { login, isAuthenticated, role } = useAuth();

  const [form, setForm] = useState({
    identifier: "",
    password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const identifierRef = useRef(null);

  const google = useGoogleSignIn({
    role: "vendor",
    onError: setError,
  });

  useEffect(() => {
    identifierRef.current?.focus();
  }, []);

  // Only an authenticated vendor skips this page.
  if (isAuthenticated && role === "vendor" && !loading) {
    return <Navigate to={VENDOR_DASHBOARD} replace />;
  }

  const busy = loading || google.busy;

  const update = (field) => (event) => {
    setForm((previous) => ({
      ...previous,
      [field]: event.target.value,
    }));

    if (error) setError("");
    if (notice) setNotice("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const identifier = form.identifier.trim();

    if (!identifier) {
      setError("Please enter your email or username.");
      return;
    }

    if (!form.password) {
      setError("Please enter your password.");
      return;
    }

    setLoading(true);
    setError("");
    setNotice("");

    try {
      const result = await login(identifier, form.password);

      if (result?.requiresDeviceApproval) {
        if (!result.approvalId) {
          setError(
            "Unable to start device verification. Please try again."
          );
          return;
        }

        const params = new URLSearchParams({
          approvalId: result.approvalId,
          role: "vendor",
        });

        navigate(`/device-approval?${params.toString()}`);
        return;
      }

      if (result?.requiresReactivation) {
        const accountEmail =
          result.email ||
          result.user?.email ||
          result.account?.email ||
          (identifier.includes("@") ? identifier : "");

        if (!accountEmail) {
          setError(
            "Your account requires reactivation, but we couldn't retrieve its email address. Please contact support."
          );
          return;
        }

        const params = new URLSearchParams({
          email: accountEmail,
          loginMethod: "email",
        });

        navigate(`/reactivate-account?${params.toString()}`);
        return;
      }

      if (!result?.user) {
        throw new Error(
          result?.message ||
            "Login was not completed. Please check your details and try again."
        );
      }

      navigate(VENDOR_DASHBOARD, { replace: true });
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

  const inputClass =
    "w-full rounded-lg border border-line bg-canvas py-3 pl-11 pr-4 text-sm text-ink placeholder:text-faint transition-all duration-200 focus:border-accent focus:outline-none focus:ring-[3px] focus:ring-accent/15";

  const labelClass =
    "mb-2 block text-xs font-semibold uppercase tracking-wider text-faint";

  const iconClass =
    "pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-faint";

  return (
    <>
      <SEO
        title="Log in | Insanjo"
        description="Log in to your Insanjo vendor account."
        url="https://insanjo.com/login"
      />

      <div className="flex min-h-screen flex-col lg:flex-row">
        <AuthBrandPanel
          heroImage="/2.png"
          heroHeading={
            <>
              welcome
              <br />
              back
            </>
          }
          heroParagraph="Log in to get your referral link and invite other vendors to Insanjo."
          trustItems={[
            { icon: Store, text: "One account for your whole business" },
            { icon: Gift, text: "Your own referral code and invite link" },
            { icon: Users, text: "See who joined with your link" },
          ]}
        />

        <div className="flex flex-1 items-center justify-center bg-canvas px-6 py-12 lg:px-16">
          <div className="w-full max-w-sm">
            <div className="mb-8">
              <Logo height={24} />
            </div>

            <h1 className="font-serif text-2xl font-semibold text-ink">
              Log in
            </h1>

            <p className="mt-1.5 text-sm leading-relaxed text-muted">
              Welcome back to Insanjo.
            </p>

            <form
              onSubmit={handleSubmit}
              noValidate
              className="mt-7 space-y-5"
            >
              <div>
                <label htmlFor="identifier" className={labelClass}>
                  Email or username
                </label>

                <div className="relative">
                  <User size={16} className={iconClass} />

                  <input
                    ref={identifierRef}
                    id="identifier"
                    type="text"
                    autoComplete="username"
                    placeholder="you@business.com or username"
                    value={form.identifier}
                    onChange={update("identifier")}
                    disabled={busy}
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
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="Your password"
                    value={form.password}
                    onChange={update("password")}
                    disabled={busy}
                    className={`${inputClass} pr-11`}
                  />

                  <button
                    type="button"
                    onClick={() =>
                      setShowPassword((previous) => !previous)
                    }
                    disabled={busy}
                    tabIndex={-1}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-faint transition-colors hover:text-muted disabled:opacity-50"
                  >
                    {showPassword ? (
                      <EyeOff size={16} />
                    ) : (
                      <Eye size={16} />
                    )}
                  </button>
                </div>

                <div className="mt-2 flex justify-end">
                  <Link
                    to="/vendors/forgot-password"
                    className="text-xs font-medium text-accent hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>
              </div>

              {notice && (
                <div
                  role="status"
                  className="flex items-start gap-2 rounded-lg border border-accent/20 bg-accent-soft px-3.5 py-2.5"
                >
                  <ShieldCheck
                    size={15}
                    className="mt-0.5 shrink-0 text-accent"
                  />

                  <p className="text-xs font-medium text-ink">
                    {notice}
                  </p>
                </div>
              )}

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
                disabled={busy}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-ink px-5 py-3 text-sm font-semibold text-canvas transition-all duration-300 hover:bg-accent disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    Logging in…
                  </>
                ) : (
                  "Log in"
                )}
              </button>
            </form>

            <div className="my-6 flex items-center gap-4">
              <div className="h-px flex-1 bg-line" />
              <span className="text-xs font-medium text-faint">
                OR
              </span>
              <div className="h-px flex-1 bg-line" />
            </div>

            <GoogleButton
              onCredential={google.handleCredential}
              onError={setError}
              busy={google.busy}
              disabled={loading}
            />

            <p className="mt-8 text-center text-xs text-faint">
              New to Insanjo?{" "}
              <Link
                to="/signup"
                className="font-medium text-accent hover:underline"
              >
                Create a vendor account
              </Link>
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
