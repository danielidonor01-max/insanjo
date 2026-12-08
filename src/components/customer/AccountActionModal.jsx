import { useEffect, useState } from "react";
import useCustomerSignOut from "../../hooks/useCustomerSignOut";
import { formatCountdown, useCountdown } from "../../hooks/useCountdown";
import { ACCOUNT_PHRASES, performAccountAction, sendAccountActionOtp } from "../../services/customerAccount";
import { Button, Field, Modal, Notice } from "./ui";

const RESEND_SECONDS = 60;

const COPY = {
  deactivate: {
    title: "Deactivate account",
    warning: "Your account will be hidden until you reactivate it. You can reactivate it later by logging in.",
    confirm: "Deactivate account",
    done: "Your account has been deactivated. Log in any time to reactivate it.",
  },
  delete: {
    title: "Delete account",
    warning: "This permanently deletes your account and all associated data. This cannot be undone.",
    confirm: "Delete account permanently",
    done: "Your account has been deleted.",
  },
};

/**
 * Deactivate or permanently delete the customer account (Android:
 * components/customer/delete/DeleteAccount). Two steps:
 *   1. type the confirmation phrase exactly;
 *   2. re-confirm identity: the account password, or for Google-only
 *      accounts a code emailed to them.
 * On success the session ends and the customer is taken to log in.
 */
export default function AccountActionModal({ action, onClose, email, isGoogleOnly }) {
  const open = Boolean(action);
  const copy = COPY[action] || COPY.deactivate;
  const phrase = ACCOUNT_PHRASES[action] || "";
  const signOut = useCustomerSignOut();

  const [step, setStep] = useState(0);
  const [typed, setTyped] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [seconds, start] = useCountdown(0);

  useEffect(() => {
    if (!open) return;
    setStep(0);
    setTyped("");
    setPassword("");
    setOtp("");
    setOtpSent(false);
    setError("");
  }, [open, action]);

  const phraseOk = typed.trim().toUpperCase() === phrase;
  const credentialOk = isGoogleOnly ? /^\d{6}$/.test(otp) : password.length > 0;

  const sendCode = async () => {
    if (!email || sending) return;
    setSending(true);
    setError("");
    try {
      await sendAccountActionOtp(email, action);
      setOtpSent(true);
      start(RESEND_SECONDS);
    } catch (err) {
      setError(err.userMessage);
    } finally {
      setSending(false);
    }
  };

  const confirm = async (e) => {
    e.preventDefault();
    if (step === 0) {
      if (phraseOk) setStep(1);
      return;
    }
    if (!credentialOk || submitting) return;
    setSubmitting(true);
    setError("");
    try {
      await performAccountAction({
        action,
        password: isGoogleOnly ? undefined : password,
        otp: isGoogleOnly ? otp : undefined,
      });
      signOut(copy.done);
    } catch (err) {
      setError(err.userMessage);
      setSubmitting(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={copy.title} description={`Step ${step + 1} of 2`} dismissible={!submitting}>
      <form onSubmit={confirm} noValidate>
        <div className="mb-5 flex gap-1.5" aria-hidden="true">
          <span className="h-1 flex-1 rounded-full bg-red-500" />
          <span className={`h-1 flex-1 rounded-full ${step >= 1 ? "bg-red-500" : "bg-line"}`} />
        </div>

        {step === 0 ? (
          <>
            <Notice>{copy.warning}</Notice>
            <Field
              className="mt-5"
              label={
                <>
                  Type <span className="font-mono font-semibold">{phrase}</span> to continue
                </>
              }
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              placeholder={phrase}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
            />
          </>
        ) : (
          <>
            <h3 className="text-sm font-semibold text-ink">Verify your identity</h3>
            {isGoogleOnly ? (
              <>
                <p className="mt-1 text-sm text-muted">
                  {otpSent
                    ? `A code has been sent to ${email}.`
                    : "Your account signs in with Google, so we’ll email you a verification code."}
                </p>
                <div className="mt-4 flex items-end gap-2">
                  <Field
                    className="flex-1"
                    label="Verification code"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    placeholder="6-digit code"
                    disabled={!otpSent}
                  />
                  <Button variant="secondary" onClick={sendCode} loading={sending} disabled={seconds > 0} className="h-11">
                    {seconds > 0 ? `Resend in ${formatCountdown(seconds)}` : otpSent ? "Resend code" : "Send code"}
                  </Button>
                </div>
              </>
            ) : (
              <Field
                className="mt-3"
                label="Current password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                hint="Enter your password to confirm."
                autoFocus
              />
            )}
          </>
        )}

        <Notice className="mt-4">{error}</Notice>

        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={step === 0 ? onClose : () => setStep(0)} disabled={submitting}>
            {step === 0 ? "Cancel" : "Back"}
          </Button>
          <Button type="submit" variant="danger" disabled={step === 0 ? !phraseOk : !credentialOk} loading={submitting}>
            {step === 0 ? "Continue" : copy.confirm}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
