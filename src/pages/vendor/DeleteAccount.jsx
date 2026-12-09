
import React, { useEffect, useMemo, useState } from "react";
import {
    AlertCircle,
    ArrowLeft,
    CheckCircle2,
    Clock3,
    ExternalLink,
    Eye,
    EyeOff,
    LoaderCircle,
    LockKeyhole,
    Mail,
    PauseCircle,
    ShieldCheck,
    Trash2,
    X,
} from "lucide-react";

import api from "../../services/webApi";
import { useAuthContext } from "../../context/AuthContext";

const CONFIRM_PHRASES = {
    delete: "DELETE MY ACCOUNT",
    deactivate: "DEACTIVATE MY ACCOUNT",
};

const ACCOUNT_ENDPOINTS = {
    delete: "/pages/delete-account",
    deactivate: "/pages/deactivate-account",
};

const RESEND_DELAY = 24 * 60 * 60;

const ACCOUNT_DELETION_URL = "https://insanjo.com/legal/account-deletion";

const extractProfile = (response) => {
    const payload = response?.data ?? response;

    return (
        payload?.user ||
        payload?.data?.user ||
        payload?.data?.profile ||
        payload?.profile ||
        payload?.data ||
        payload ||
        null
    );
};

const getErrorMessage = (error, fallback) =>
    error?.response?.data?.message ||
    error?.userMessage ||
    error?.message ||
    fallback;

const formatCountdown = (seconds) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remainingSeconds = seconds % 60;

    return [
        String(hours).padStart(2, "0"),
        String(minutes).padStart(2, "0"),
        String(remainingSeconds).padStart(2, "0"),
    ].join(":");
};

const getLoginMethod = (value) => {
    const method = String(value || "email").toLowerCase();

    if (method === "google") return "google";
    if (method === "both") return "both";

    return "email";
};

function ActionCard({ type, onClick }) {
    const isDelete = type === "delete";

    const Icon = isDelete ? Trash2 : PauseCircle;

    return (
        <button
            type="button"
            onClick={onClick}
            className={`group flex w-full items-center gap-4 rounded-xl border p-5 text-left transition hover:bg-surface-hover ${
                isDelete
                    ? "border-red-500/20 bg-red-500/[0.035] hover:border-red-500/40"
                    : "border-amber-500/20 bg-amber-500/[0.035] hover:border-amber-500/40"
            }`}
        >
            <div
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${
                    isDelete
                        ? "bg-red-500/10 text-red-500"
                        : "bg-amber-500/10 text-amber-600"
                }`}
            >
                <Icon size={22} />
            </div>

            <div className="min-w-0 flex-1">
                <h3 className="text-sm font-semibold text-ink">
                    {isDelete ? "Delete account" : "Deactivate account"}
                </h3>

                <p className="mt-1 text-sm leading-6 text-muted">
                    {isDelete
                        ? "Permanently delete your account and its associated data."
                        : "Temporarily disable your account. You may be able to reactivate it later."}
                </p>
            </div>

            <ArrowLeft
                size={17}
                className="rotate-180 shrink-0 text-muted transition group-hover:translate-x-1"
            />
        </button>
    );
}

function StepIndicator({ step, action }) {
    const activeColor =
        action === "delete" ? "bg-red-500" : "bg-amber-500";

    return (
        <div className="mb-7">
            <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted">
                    Step {step + 1} of 2
                </span>

                <span className="text-xs text-muted">
                    {step === 0 ? "Confirmation" : "Identity verification"}
                </span>
            </div>

            <div className="flex gap-2">
                <div className={`h-1.5 flex-1 rounded-full ${activeColor}`} />
                <div
                    className={`h-1.5 flex-1 rounded-full ${
                        step === 1 ? activeColor : "bg-surface-hover"
                    }`}
                />
            </div>
        </div>
    );
}

export default function DeleteAccount() {
    const { user } = useAuthContext();

    const [profile, setProfile] = useState(null);
    const [profileLoading, setProfileLoading] = useState(true);

    const [loginMethod, setLoginMethod] = useState(
        getLoginMethod(user?.loginMethod || user?.login_method)
    );

    const email =
        user?.email ||
        user?.user?.email ||
        profile?.email ||
        profile?.user?.email ||
        "";

    const isGoogleOnly = loginMethod === "google";

    const [selectedAction, setSelectedAction] = useState(null);
    const [showModal, setShowModal] = useState(false);
    const [step, setStep] = useState(0);

    const [phrase, setPhrase] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);

    const [otp, setOtp] = useState("");
    const [otpSent, setOtpSent] = useState(false);
    const [sendingOtp, setSendingOtp] = useState(false);
    const [secondsLeft, setSecondsLeft] = useState(0);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [showSuccess, setShowSuccess] = useState(false);

    useEffect(() => {
        let active = true;

        const fetchProfile = async () => {
            try {
                const response = await api.get("/pages/profile");
                const result = extractProfile(response);

                if (!active || !result) return;

                setProfile(result);

                const method =
                    result?.loginMethod ||
                    result?.login_method ||
                    result?.user?.loginMethod ||
                    result?.user?.login_method;

                if (method) {
                    setLoginMethod(getLoginMethod(method));
                }
            } catch (requestError) {
                console.error("Failed to fetch account profile:", requestError);
            } finally {
                if (active) setProfileLoading(false);
            }
        };

        fetchProfile();

        return () => {
            active = false;
        };
    }, []);

    useEffect(() => {
        if (secondsLeft <= 0) return;

        const timer = setInterval(() => {
            setSecondsLeft((current) =>
                current > 0 ? current - 1 : 0
            );
        }, 1000);

        return () => clearInterval(timer);
    }, [secondsLeft]);

    const isPhraseValid = useMemo(() => {
        if (!selectedAction) return false;

        return (
            phrase.trim().toUpperCase() ===
            CONFIRM_PHRASES[selectedAction]
        );
    }, [phrase, selectedAction]);

    const isCredentialValid = isGoogleOnly
        ? otp.length === 6
        : password.trim().length > 0;

    const canConfirm =
        isPhraseValid && isCredentialValid && !loading;

    const resetForm = () => {
        setStep(0);
        setPhrase("");
        setPassword("");
        setShowPassword(false);
        setOtp("");
        setOtpSent(false);
        setSendingOtp(false);
        setSecondsLeft(0);
        setLoading(false);
        setError("");
    };

    const openAction = (action) => {
        resetForm();
        setSelectedAction(action);
        setShowModal(true);
    };

    const closeModal = () => {
        if (loading || sendingOtp) return;

        setShowModal(false);
        setSelectedAction(null);
        resetForm();
    };

    const handleSendCode = async () => {
        if (!selectedAction || !email || sendingOtp || secondsLeft > 0) {
            return;
        }

        setSendingOtp(true);
        setError("");

        try {
            const response = await api.post(
                `/pages/${selectedAction}-account/request`,
                {
                    email,
                    phrase: CONFIRM_PHRASES[selectedAction],
                }
            );

            setOtpSent(true);
            setOtp("");
            setSecondsLeft(RESEND_DELAY);

            if (response?.data?.message) {
                setSuccess(response.data.message);
            }
        } catch (requestError) {
            setError(
                getErrorMessage(
                    requestError,
                    "Failed to send the verification code. Please try again."
                )
            );
        } finally {
            setSendingOtp(false);
        }
    };

    const handleConfirmAction = async () => {
        if (!selectedAction || !canConfirm) return;

        setLoading(true);
        setError("");

        try {
            const response = await api.post(
                ACCOUNT_ENDPOINTS[selectedAction],
                {
                    phrase: CONFIRM_PHRASES[selectedAction],
                    otp: isGoogleOnly ? otp : undefined,
                    password: isGoogleOnly ? undefined : password,
                }
            );

            const payload = response?.data ?? response;

            if (payload?.success === false) {
                throw new Error(
                    payload?.message || "Unable to complete this action."
                );
            }

            setShowModal(false);
            setSelectedAction(null);
            setShowSuccess(true);

            setSuccess(
                payload?.message ||
                payload?.data?.message ||
                (selectedAction === "delete"
                    ? "Your account has been successfully deleted."
                    : "Your account has been deactivated.")
            );

            // The session is no longer valid after either account action.
            try {
                localStorage.clear();
                sessionStorage.clear();
            } catch (storageError) {
                console.error("Failed to clear browser storage:", storageError);
            }

            // Give the success message a moment before leaving the dashboard.
            setTimeout(() => {
                window.location.replace("/choose");
            }, 1800);
        } catch (requestError) {
            setError(
                getErrorMessage(
                    requestError,
                    "Failed to complete the account action. Please try again."
                )
            );
        } finally {
            setLoading(false);
        }
    };

    const isDelete = selectedAction === "delete";

    return (
        <div className="mx-auto w-full bg-surface min-h-dvh px-4 py-6 sm:px-6 lg:px-8">
            <div className="mb-8">
                <div className="flex items-center gap-2 text-sm text-muted">
                    <span>Settings</span>
                    <span>/</span>
                    <span className="text-ink">Account management</span>
                </div>

                <h1 className="mt-3 text-2xl font-semibold tracking-tight text-ink">
                    Account management
                </h1>

                <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
                    Manage the status of your Insanjo account. You can
                    temporarily deactivate your account or permanently delete
                    it.
                </p>
            </div>

            <section className="overflow-hidden rounded-xl border border-line bg-surface">
                <div className="border-b border-line px-5 py-5 sm:px-6">
                    <h2 className="text-sm font-semibold text-ink">
                        Account actions
                    </h2>

                    <p className="mt-1 text-sm text-muted">
                        Choose what you would like to do with your account.
                    </p>
                </div>

                <div className="space-y-3 p-5 sm:p-6">
                    <ActionCard
                        type="deactivate"
                        onClick={() => openAction("deactivate")}
                    />

                    <ActionCard
                        type="delete"
                        onClick={() => openAction("delete")}
                    />
                </div>
            </section>

            <div className="mt-5 flex items-start gap-3 rounded-xl border border-line bg-surface p-4">
                <ShieldCheck
                    size={19}
                    className="mt-0.5 shrink-0 text-accent"
                />

                <div>
                    <h3 className="text-sm font-semibold text-ink">
                        Your account security matters
                    </h3>

                    <p className="mt-1 text-sm leading-6 text-muted">
                        To protect your account, we require you to confirm
                        your decision and verify your identity before
                        proceeding.
                    </p>
                </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-x-6 gap-y-3 text-sm">
                <a
                    href={ACCOUNT_DELETION_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-accent hover:underline"
                >
                    Account deletion policy
                    <ExternalLink size={13} />
                </a>

                <a
                    href={ACCOUNT_DELETION_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-accent hover:underline"
                >
                    Privacy policy
                    <ExternalLink size={13} />
                </a>
            </div>

            {showModal && selectedAction && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) {
                            closeModal();
                        }
                    }}
                >
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="account-action-title"
                        className="my-auto w-full max-w-lg overflow-hidden rounded-2xl border border-line bg-surface"
                    >
                        <div className="flex items-center justify-between border-b border-line px-5 py-4 sm:px-6">
                            <div>
                                <p className="text-xs font-medium uppercase tracking-wider text-muted">
                                    Account security
                                </p>

                                <h2
                                    id="account-action-title"
                                    className="mt-1 text-lg font-semibold text-ink"
                                >
                                    {isDelete
                                        ? "Delete account"
                                        : "Deactivate account"}
                                </h2>
                            </div>

                            <button
                                type="button"
                                onClick={closeModal}
                                disabled={loading || sendingOtp}
                                aria-label="Close dialog"
                                className="rounded-lg p-2 text-muted transition hover:bg-surface-hover hover:text-ink disabled:opacity-50"
                            >
                                <X size={19} />
                            </button>
                        </div>

                        <div className="p-5 sm:p-6">
                            <StepIndicator
                                step={step}
                                action={selectedAction}
                            />

                            {step === 0 ? (
                                <>
                                    <div className="text-center">
                                        <div
                                            className={`mx-auto flex h-14 w-14 items-center justify-center rounded-full ${
                                                isDelete
                                                    ? "bg-red-500/10 text-red-500"
                                                    : "bg-amber-500/10 text-amber-600"
                                            }`}
                                        >
                                            {isDelete ? (
                                                <Trash2 size={25} />
                                            ) : (
                                                <PauseCircle size={27} />
                                            )}
                                        </div>

                                        <h3 className="mt-4 text-lg font-semibold text-ink">
                                            {isDelete
                                                ? "Confirm permanent deletion"
                                                : "Confirm account deactivation"}
                                        </h3>

                                        <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-muted">
                                            {isDelete
                                                ? "This action is permanent. Your account and associated data may no longer be recoverable."
                                                : "Your account will be deactivated and access will be restricted until it is reactivated."}
                                        </p>
                                    </div>

                                    <div className="mt-7">
                                        <label
                                            htmlFor="confirmation-phrase"
                                            className="mb-2 block text-sm font-medium text-ink"
                                        >
                                            Type the following phrase to
                                            continue:
                                        </label>

                                        <p className="mb-3 rounded-lg bg-canvas px-3 py-3 text-center text-sm font-semibold tracking-wide text-ink">
                                            {CONFIRM_PHRASES[selectedAction]}
                                        </p>

                                        <input
                                            id="confirmation-phrase"
                                            type="text"
                                            value={phrase}
                                            onChange={(event) =>
                                                setPhrase(event.target.value)
                                            }
                                            placeholder="Enter confirmation phrase"
                                            autoComplete="off"
                                            className="w-full rounded-lg border border-line bg-canvas px-4 py-3 text-sm text-ink outline-none transition placeholder:text-muted focus:border-accent focus:ring-2 focus:ring-accent/15"
                                        />

                                        <p className="mt-2 text-xs text-muted">
                                            The phrase must match exactly.
                                        </p>
                                    </div>
                                </>
                            ) : (
                                <>
                                    <div className="text-center">
                                        <div
                                            className={`mx-auto flex h-14 w-14 items-center justify-center rounded-full ${
                                                isDelete
                                                    ? "bg-red-500/10 text-red-500"
                                                    : "bg-amber-500/10 text-amber-600"
                                            }`}
                                        >
                                            <LockKeyhole size={25} />
                                        </div>

                                        <h3 className="mt-4 text-lg font-semibold text-ink">
                                            Verify your identity
                                        </h3>

                                        <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-muted">
                                            Confirm that you own this account
                                            before proceeding.
                                        </p>
                                    </div>

                                    <div className="mt-7">
                                        {isGoogleOnly ? (
                                            <>
                                                <div className="mb-5 flex items-start gap-3 rounded-lg border border-line bg-canvas p-3">
                                                    <Mail
                                                        size={18}
                                                        className="mt-0.5 shrink-0 text-muted"
                                                    />

                                                    <div className="min-w-0">
                                                        <p className="text-sm font-medium text-ink">
                                                            Email verification
                                                        </p>

                                                        <p className="mt-1 break-all text-xs text-muted">
                                                            {email || "Email address unavailable"}
                                                        </p>
                                                    </div>
                                                </div>

                                                {!otpSent ? (
                                                    <button
                                                        type="button"
                                                        onClick={handleSendCode}
                                                        disabled={
                                                            sendingOtp ||
                                                            !email ||
                                                            profileLoading
                                                        }
                                                        className="flex w-full items-center justify-center gap-2 rounded-lg bg-accent px-4 py-3 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                                                    >
                                                        {sendingOtp ? (
                                                            <>
                                                                <LoaderCircle
                                                                    size={17}
                                                                    className="animate-spin"
                                                                />
                                                                Sending code...
                                                            </>
                                                        ) : (
                                                            <>
                                                                <Mail size={17} />
                                                                Send verification code
                                                            </>
                                                        )}
                                                    </button>
                                                ) : (
                                                    <>
                                                        <label
                                                            htmlFor="account-otp"
                                                            className="mb-2 block text-sm font-medium text-ink"
                                                        >
                                                            Enter your 6-digit
                                                            verification code
                                                        </label>

                                                        <input
                                                            id="account-otp"
                                                            type="text"
                                                            inputMode="numeric"
                                                            autoComplete="one-time-code"
                                                            maxLength={6}
                                                            value={otp}
                                                            onChange={(event) =>
                                                                setOtp(
                                                                    event.target.value
                                                                        .replace(/\D/g, "")
                                                                        .slice(0, 6)
                                                                )
                                                            }
                                                            placeholder="000000"
                                                            className="w-full rounded-lg border border-line bg-canvas px-4 py-3 text-center text-xl font-semibold tracking-[0.5em] text-ink outline-none transition placeholder:text-muted focus:border-accent focus:ring-2 focus:ring-accent/15"
                                                        />

                                                        <div className="mt-4 flex items-center justify-between gap-3">
                                                            <p className="text-xs text-muted">
                                                                {secondsLeft > 0 ? (
                                                                    <>
                                                                        Resend
                                                                        available
                                                                        in{" "}
                                                                        <span className="font-medium tabular-nums text-ink">
                                                                            {formatCountdown(secondsLeft)}
                                                                        </span>
                                                                    </>
                                                                ) : (
                                                                    "Didn't receive a code?"
                                                                )}
                                                            </p>

                                                            <button
                                                                type="button"
                                                                onClick={handleSendCode}
                                                                disabled={
                                                                    sendingOtp ||
                                                                    secondsLeft > 0
                                                                }
                                                                className="shrink-0 text-xs font-semibold text-accent hover:underline disabled:cursor-not-allowed disabled:opacity-40"
                                                            >
                                                                {sendingOtp
                                                                    ? "Sending..."
                                                                    : "Resend code"}
                                                            </button>
                                                        </div>
                                                    </>
                                                )}
                                            </>
                                        ) : (
                                            <>
                                                <label
                                                    htmlFor="account-password"
                                                    className="mb-2 block text-sm font-medium text-ink"
                                                >
                                                    Enter your account password
                                                </label>

                                                <div className="relative">
                                                    <input
                                                        id="account-password"
                                                        type={
                                                            showPassword
                                                                ? "text"
                                                                : "password"
                                                        }
                                                        value={password}
                                                        onChange={(event) =>
                                                            setPassword(event.target.value)
                                                        }
                                                        placeholder="Your current password"
                                                        autoComplete="current-password"
                                                        className="w-full rounded-lg border border-line bg-canvas px-4 py-3 pr-12 text-sm text-ink outline-none transition placeholder:text-muted focus:border-accent focus:ring-2 focus:ring-accent/15"
                                                    />

                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setShowPassword((value) => !value)
                                                        }
                                                        aria-label={
                                                            showPassword
                                                                ? "Hide password"
                                                                : "Show password"
                                                        }
                                                        className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted hover:text-ink"
                                                    >
                                                        {showPassword ? (
                                                            <EyeOff size={17} />
                                                        ) : (
                                                            <Eye size={17} />
                                                        )}
                                                    </button>
                                                </div>
                                            </>
                                        )}
                                    </div>
                                </>
                            )}

                            {error && (
                                <div className="mt-5 flex items-start gap-2 rounded-lg border border-red-500/20 bg-red-500/5 p-3">
                                    <AlertCircle
                                        size={17}
                                        className="mt-0.5 shrink-0 text-red-500"
                                    />

                                    <p className="text-sm leading-5 text-red-500">
                                        {error}
                                    </p>
                                </div>
                            )}

                            {success && !showSuccess && (
                                <div className="mt-4 text-sm text-muted">
                                    {success}
                                </div>
                            )}

                            <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row">
                                <button
                                    type="button"
                                    onClick={() => {
                                        if (step === 1) {
                                            setStep(0);
                                            setError("");
                                        } else {
                                            closeModal();
                                        }
                                    }}
                                    disabled={loading || sendingOtp}
                                    className="flex-1 rounded-lg border border-line px-4 py-3 text-sm font-medium text-ink transition hover:bg-surface-hover disabled:opacity-50"
                                >
                                    {step === 0 ? "Cancel" : "Back"}
                                </button>

                                {step === 0 ? (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setStep(1);
                                            setError("");
                                            setSuccess("");
                                        }}
                                        disabled={!isPhraseValid}
                                        className={`flex-1 rounded-lg px-4 py-3 text-sm font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-40 ${
                                            isDelete
                                                ? "bg-red-500 hover:bg-red-600"
                                                : "bg-amber-600 hover:bg-amber-700"
                                        }`}
                                    >
                                        Continue
                                    </button>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={handleConfirmAction}
                                        disabled={!canConfirm}
                                        className={`flex-1 inline-flex items-center justify-center gap-2 rounded-lg px-4 py-3 text-sm font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-40 ${
                                            isDelete
                                                ? "bg-red-500 hover:bg-red-600"
                                                : "bg-amber-600 hover:bg-amber-700"
                                        }`}
                                    >
                                        {loading ? (
                                            <>
                                                <LoaderCircle
                                                    size={17}
                                                    className="animate-spin"
                                                />
                                                Processing...
                                            </>
                                        ) : isDelete ? (
                                            "Delete my account"
                                        ) : (
                                            "Deactivate my account"
                                        )}
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {showSuccess && (
                <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/50 p-4">
                    <div className="w-full max-w-sm rounded-2xl border border-line bg-surface p-7 text-center">
                        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600">
                            <CheckCircle2 size={28} />
                        </div>

                        <h2 className="mt-4 text-lg font-semibold text-ink">
                            {isDelete
                                ? "Account deleted"
                                : "Account deactivated"}
                        </h2>

                        <p className="mt-2 text-sm leading-6 text-muted">
                            {success}
                        </p>

                        <p className="mt-4 text-xs text-muted">
                            Redirecting you to the sign-in page...
                        </p>
                    </div>
                </div>
            )}
        </div>
    );
}
