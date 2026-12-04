
import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Mail, LoaderCircle, CheckCircle2 } from "lucide-react";

import { requestPasswordReset } from "../../services/auth";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();

    const normalizedEmail = email.trim().toLowerCase();

    setError("");
    setSuccess("");

    if (!normalizedEmail) {
      setError("Please enter your email address.");
      return;
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(normalizedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    try {
      setLoading(true);

      const response = await requestPasswordReset(normalizedEmail);

      if (response?.success === false) {
        setError(
          response.message ||
          response.data?.message ||
          "We couldn't process your request. Please try again."
        );
        return;
      }

      setSuccess(
        response?.message ||
        response?.data?.message ||
        "If an eligible account exists for this email, a password reset link will be sent shortly. Please check your inbox."
      );
    } catch (err) {
      setError(
        err?.userMessage ||
        err?.message ||
        "Unable to send the reset link. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-bg text-text flex items-center justify-center px-5 py-12">
      <div className="w-full max-w-md">
        <div className="mb-9 text-center">
          <Link to="/" className="inline-flex items-center justify-center">
            <img
              src="/logo.png"
              alt="Insanjo"
              className="h-10 w-auto object-contain"
            />
          </Link>

          <p className="mt-3 text-sm text-muted">
            Account recovery
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-6 sm:p-9">
          <Link
            to="/login"
            className="mb-8 inline-flex items-center gap-2 text-sm text-muted transition-colors hover:text-text"
          >
            <ArrowLeft size={16} />
            Back to login
          </Link>

          <div className="mb-7">
            <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-store-primary/10 text-primary">
              <Mail size={23} />
            </div>

            <h1 className="text-2xl font-semibold tracking-tight">
              Forgot your password?
            </h1>

            <p className="mt-2 text-sm leading-6 text-muted">
              Don't worry. Enter the email address associated with your
              account and we'll help you reset your password.
            </p>
          </div>

          {success ? (
            <div
              role="status"
              className="rounded-xl border border-green-500/20 bg-green-500/5 p-5"
            >
              <div className="flex items-start gap-3">
                <CheckCircle2
                  size={21}
                  className="mt-0.5 shrink-0 text-green-500"
                />

                <div>
                  <p className="text-sm font-medium text-text">
                    Request submitted
                  </p>

                  <p className="mt-2 text-sm leading-6 text-muted">
                    {success}
                  </p>

                  <p className="mt-3 break-all text-sm font-medium text-text">
                    {email.trim().toLowerCase()}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSuccess("");
                  setError("");
                }}
                className="mt-5 text-sm font-medium text-primary hover:underline"
              >
                Try another email
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label
                  htmlFor="email"
                  className="mb-2 block text-sm font-medium"
                >
                  Email address
                </label>

                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    setError("");
                  }}
                  placeholder="you@example.com"
                  autoComplete="email"
                  autoCapitalize="none"
                  disabled={loading}
                  className="w-full rounded-xl border border-border bg-bg px-4 py-3.5 text-sm text-text outline-none transition-colors placeholder:text-muted/60 focus:border-primary disabled:opacity-60"
                />
              </div>

              {error && (
                <p
                  role="alert"
                  className="rounded-lg bg-red-500/5 px-3 py-2.5 text-sm text-red-500"
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-13 flex items-center justify-center gap-2 rounded-xl bg-blue px-5 py-3.5 text-sm font-semibold text-white hover:bg-[#033575] transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <>
                    <LoaderCircle size={18} className="animate-spin" />
                    Sending reset link...
                  </>
                ) : (
                  "Send reset link"
                )}
              </button>
            </form>
          )}
        </div>

        <p className="mt-7 text-center text-xs text-muted">
          Need help? Contact the Insanjo support team.
        </p>
      </div>
    </main>
  );
}
