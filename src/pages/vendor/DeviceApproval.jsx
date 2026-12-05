
import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  LoaderCircle,
  ShieldCheck,
  ShieldX,
  ArrowLeft,
} from "lucide-react";

import { useAuth } from "../../hooks/useAuth";

const POLL_INTERVAL = 3000;
const TIMEOUT = 3 * 60 * 1000;

export default function DeviceApproval() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const approvalId = searchParams.get("approvalId");
  const role = searchParams.get("role");
  const requestedNext = searchParams.get("next");

  const nextPath = useMemo(() => {
    if (
      requestedNext &&
      requestedNext.startsWith("/") &&
      !requestedNext.startsWith("//")
    ) {
      return requestedNext;
    }

    return role === "customer"
      ? "/customer/home"
      : "/vendor/dashboard";
  }, [requestedNext, role]);

  const {
    getDeviceApprovalStatus,
    completeDeviceApproval,
  } = useAuth();

  const [status, setStatus] = useState("pending");
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    if (!approvalId) {
      setStatus("failed");
      setErrorMessage(
        "We couldn't find your device verification request."
      );
      return;
    }

    let active = true;
    let timer;
    const startedAt = Date.now();

    const stopPolling = () => {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
    };

    const pollApproval = async () => {
      if (!active) return;

      if (Date.now() - startedAt >= TIMEOUT) {
        setStatus("failed");
        setErrorMessage(
          "Your device verification took too long. Please try logging in again."
        );
        return;
      }

      try {
        const response = await getDeviceApprovalStatus(approvalId);

        if (!active) return;

        if (response.status === "approved") {
          await completeDeviceApproval({
            token: response.token,
            deviceId: response.deviceId,
            user: response.user,
          });

          if (!active) return;

          setStatus("approved");
          return;
        }

        if (
          response.status === "rejected" ||
          response.status === "expired"
        ) {
          setStatus("failed");
          setErrorMessage(
            response.status === "rejected"
              ? "Your new device verification was declined. Please contact support if you believe this was a mistake."
              : "This verification request has expired. Please log in again to request a new one."
          );
          return;
        }
      } catch (error) {
        // Temporary network errors should not immediately end verification.
        if (!active) return;
      }

      if (active) {
        timer = setTimeout(pollApproval, POLL_INTERVAL);
      }
    };

    pollApproval();

    return () => {
      active = false;
      stopPolling();
    };
  }, [
    approvalId,
    getDeviceApprovalStatus,
    completeDeviceApproval,
  ]);

  useEffect(() => {
    if (status !== "approved") return;

    const timer = setTimeout(() => {
      navigate(nextPath, { replace: true });
    }, 1800);

    return () => clearTimeout(timer);
  }, [status, navigate, nextPath]);

  const goToLogin = () => {
    navigate(
      role === "customer" ? "/customer/login" : "/vendor/login",
      { replace: true }
    );
  };

  return (
    <main className="min-h-screen bg-bg text-text flex items-center justify-center px-5 py-12">
      <div className="w-full max-w-md">
        <div className="mb-10 text-center">
          <div className="inline-flex items-center justify-center mb-5">
            <img
              src="/logo.png"
              alt="Insanjo"
              className="h-10 w-auto object-contain"
            />
          </div>

          <p className="text-sm text-muted">
            Secure account verification
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-card px-6 py-10 sm:px-10 text-center">
          {status === "pending" && (
            <>
              <div className="mx-auto mb-7 flex h-20 w-20 items-center justify-center rounded-full bg-store-primary/10">
                <LoaderCircle
                  size={36}
                  className="animate-spin text-primary"
                />
              </div>

              <h1 className="text-2xl font-semibold tracking-tight">
                Waiting for approval
              </h1>

              <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-muted">
                You're signing in from a new device. Please approve this
                sign-in request using a device already connected to your
                Insanjo account.
              </p>

              <div className="mt-8 flex items-center justify-center gap-2 rounded-xl border border-border bg-bg px-4 py-3">
                <span className="h-2 w-2 rounded-full bg-store-primary animate-pulse" />
                <span className="text-sm text-muted">
                  Checking verification status...
                </span>
              </div>

              <p className="mt-5 text-xs text-muted">
                This page will update automatically once your device is
                approved.
              </p>
            </>
          )}

          {status === "approved" && (
            <>
              <div className="mx-auto mb-7 flex h-20 w-20 items-center justify-center rounded-full bg-green-500/10">
                <ShieldCheck size={40} className="text-green-500" />
              </div>

              <h1 className="text-2xl font-semibold tracking-tight">
                Device verified
              </h1>

              <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-muted">
                Your new device has been successfully verified. You can
                now securely access your Insanjo account.
              </p>

              <div className="mt-8 flex items-center justify-center gap-2 text-sm text-muted">
                <LoaderCircle size={16} className="animate-spin" />
                Redirecting you...
              </div>
            </>
          )}

          {status === "failed" && (
            <>
              <div className="mx-auto mb-7 flex h-20 w-20 items-center justify-center rounded-full bg-red-500/10">
                <ShieldX size={40} className="text-red-500" />
              </div>

              <h1 className="text-2xl font-semibold tracking-tight">
                Verification unsuccessful
              </h1>

              <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-muted">
                {errorMessage ||
                  "We couldn't complete your device verification. Please try again."}
              </p>

              <button
                type="button"
                onClick={goToLogin}
                className="mt-8 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-store-primary px-5 py-3.5 text-sm font-medium text-white transition-opacity hover:opacity-90"
              >
                <ArrowLeft size={17} />
                Back to login
              </button>
            </>
          )}
        </div>

        <p className="mt-7 text-center text-xs text-muted">
          Your account security is important to us.
        </p>
      </div>
    </main>
  );
}
