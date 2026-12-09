
import { useCallback, useEffect, useMemo, useState } from "react";
import {
    Sun,
    Moon,
    ShieldCheck,
    Mail,
    UserRound,
    Link2,
    Unlink,
    LockKeyhole,
    CheckCircle2,
    AlertCircle,
    RefreshCw,
    Eye,
    EyeOff,
    ChevronDown,
} from "lucide-react";

import DashboardHeader from "../../components/vendor/dashboard/DashboardHeader";

import api from "../../services/webApi";
import {
    getToken,
    linkGoogle,
    unlinkGoogle,
    requestPasswordReset,
} from "../../services/auth";

import { useAuthContext } from "../../context/AuthContext";
import { useThemeContext } from "../../context/ThemeContext";
import GoogleButton from "../../components/auth/ui/GoogleButton";

const getErrorMessage = (error) =>
    error?.response?.data?.message ||
    error?.userMessage ||
    error?.message ||
    "Something went wrong. Please try again.";

const extractProfile = (response) => {
    const data = response?.data ?? response;

    return data
};

function Section({ title, description, children }) {
    return (
        <section className="overflow-hidden rounded-xl  bg-canvas">
            <div className="border-b border-line px-5 py-4">
                <h2 className="text-sm font-semibold text-ink">{title}</h2>
                {description && (
                    <p className="mt-1 text-sm text-muted">{description}</p>
                )}
            </div>
            <div className="divide-y divide-line">{children}</div>
        </section>
    );
}

function SettingRow({ icon: Icon, title, description, children }) {
    return (
        <div className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-start gap-3">
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent">
                    <Icon size={17} />
                </div>

                <div className="min-w-0">
                    <p className="text-sm font-medium text-ink">{title}</p>
                    <p className="mt-1 text-sm leading-5 text-muted">
                        {description}
                    </p>
                </div>
            </div>

            <div className="sm:shrink-0">{children}</div>
        </div>
    );
}

function ThemeOption({ active, icon: Icon, label, onClick }) {
    return (
        <button
            type="button"
            onClick={onClick}
            aria-pressed={active}
            className={`flex min-w-25 flex-1 flex-col items-center gap-2 rounded-lg border px-3 py-3 text-sm transition-colors ${
                active
                    ? "border-accent bg-accent-soft text-accent"
                    : "border-line bg-surface text-muted hover:bg-surface-hover"
            }`}
        >
            <Icon size={19} />
            <span className="font-medium">{label}</span>
        </button>
    );
}

function PasswordField({
    label,
    value,
    onChange,
    placeholder,
    visible,
    onToggle,
    autoComplete = "new-password",
}) {
    return (
        <div>
            <label className="mb-1.5 block text-sm font-medium text-ink">
                {label}
            </label>

            <div className="relative">
                <input
                    type={visible ? "text" : "password"}
                    value={value}
                    onChange={(event) => onChange(event.target.value)}
                    placeholder={placeholder}
                    autoComplete={autoComplete}
                    required
                    className="w-full rounded-lg border border-line bg-canvas px-3 py-2.5 pr-11 text-sm text-ink outline-none transition-colors placeholder:text-muted focus:border-accent"
                />

                <button
                    type="button"
                    onClick={onToggle}
                    aria-label={visible ? "Hide password" : "Show password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted transition-colors hover:text-ink"
                >
                    {visible ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
            </div>
        </div>
    );
}

function Message({ error, success }) {
    if (!error && !success) return null;

    return (
        <div
            role="status"
            aria-live="polite"
            className={`flex items-start gap-3 rounded-lg border px-4 py-3 text-sm ${
                error
                    ? "border-red-500/30 bg-red-500/5 text-red-600"
                    : "border-green-500/30 bg-green-500/5 text-green-600"
            }`}
        >
            {error ? (
                <AlertCircle size={17} className="mt-0.5 shrink-0" />
            ) : (
                <CheckCircle2 size={17} className="mt-0.5 shrink-0" />
            )}

            <span>{error || success}</span>
        </div>
    );
}

export default function Settings() {
    const { user, logout } = useAuthContext();
    const { theme, setTheme } = useThemeContext();

    const [profile, setProfile] = useState(user || {});
    const [loading, setLoading] = useState(true);

    const [googleBusy, setGoogleBusy] = useState(false);
    const [passwordBusy, setPasswordBusy] = useState(false);
    const [resetBusy, setResetBusy] = useState(false);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [passwordFormOpen, setPasswordFormOpen] = useState(false);

    const [passwords, setPasswords] = useState({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
    });

    const [showPasswords, setShowPasswords] = useState({
        current: false,
        new: false,
        confirm: false,
    });

    const loginMethod = String(
        profile?.loginMethod ||
        profile?.login_method ||
        profile?.authProvider ||
        profile?.auth_provider ||
        user?.loginMethod ||
        "email"
    ).toLowerCase();

    const isGoogleOnly = loginMethod === "google";

    const googleConnected =
        ["google", "both"].includes(loginMethod) ||
        Boolean(
            profile?.googleId ||
            profile?.google_id ||
            profile?.googleAccountLinked ||
            profile?.googleConnected
        );

    const email =
        profile?.email ||
        profile?.user?.email ||
        user?.email ||
        "";

    const fullName =
        profile?.fullName ||
        profile?.full_name ||
        profile?.name ||
        [profile?.firstName, profile?.lastName].filter(Boolean).join(" ") ||
        user?.fullName ||
        user?.name ||
        "Your account";

    const updateMessage = (message, isError = false) => {
        setError(isError ? message : "");
        setSuccess(isError ? "" : message);
    };

    const loadProfile = useCallback(async () => {
        try {
            setLoading(true);

            const response = await api.get("/pages/profile");
           
            const result = extractProfile(response);

            if (!result || typeof result !== "object") {
                throw new Error("Unable to retrieve your account information.");
            }

            setProfile(result);
        } catch (err) {
            updateMessage(getErrorMessage(err), true);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadProfile();
    }, [loadProfile]);

    const updatePassword = (field, value) => {
        setPasswords((previous) => ({
            ...previous,
            [field]: value,
        }));
    };

    const clearPasswords = () => {
        setPasswords({
            currentPassword: "",
            newPassword: "",
            confirmPassword: "",
        });

        setShowPasswords({
            current: false,
            new: false,
            confirm: false,
        });
    };

    const togglePasswordVisibility = (field) => {
        setShowPasswords((previous) => ({
            ...previous,
            [field]: !previous[field],
        }));
    };

    const passwordError = useMemo(() => {
        if (!passwords.newPassword) return "";

        if (passwords.newPassword.length < 8) {
            return "Password must contain at least 8 characters.";
        }

        return "";
    }, [passwords.newPassword]);

    const confirmError =
        passwords.confirmPassword &&
        passwords.confirmPassword !== passwords.newPassword
            ? "Passwords do not match."
            : "";

    const isPasswordValid =
        passwords.newPassword.length >= 8 &&
        !passwordError &&
        passwords.confirmPassword.length > 0 &&
        passwords.newPassword === passwords.confirmPassword &&
        (isGoogleOnly || passwords.currentPassword.length > 0) &&
        (
            isGoogleOnly ||
            passwords.currentPassword !== passwords.newPassword
        );

    const handlePasswordSubmit = async (event) => {
        event.preventDefault();

        if (!isPasswordValid) return;

        try {
            setPasswordBusy(true);
            setError("");
            setSuccess("");

            let response;

            if (isGoogleOnly) {
                const token = await getToken();

                if (!token) {
                    throw new Error(
                        "Your session has expired. Please sign in again."
                    );
                }

                response = await api.post("/pages/set-password", {
                    token,
                    newPassword: passwords.newPassword,
                });
            } else {
                response = await api.patch("/pages/change-password", {
                    currentPassword: passwords.currentPassword,
                    newPassword: passwords.newPassword,
                });
            }

            const message =
                response?.data?.message ||
                (isGoogleOnly
                    ? "Password set successfully."
                    : "Password changed successfully.");

            clearPasswords();
            setPasswordFormOpen(false);

            updateMessage(
                `${message} Please sign in again with your new password.`
            );

            await logout();
        } catch (err) {
            updateMessage(getErrorMessage(err), true);
        } finally {
            setPasswordBusy(false);
        }
    };

    const handlePasswordReset = async () => {
        if (!email) {
            updateMessage(
                "We couldn't find an email address for this account.",
                true
            );
            return;
        }

        try {
            setResetBusy(true);
            setError("");
            setSuccess("");

            await requestPasswordReset(email);

            updateMessage(
                `Password reset instructions have been sent to ${email}.`
            );
        } catch (err) {
            updateMessage(getErrorMessage(err), true);
        } finally {
            setResetBusy(false);
        }
    };

    const handleGoogleLink = async (idToken) => {
        if (googleBusy) return;

        try {
            setGoogleBusy(true);
            setError("");
            setSuccess("");

            await linkGoogle(idToken);
            await loadProfile();

            updateMessage(
                "Your Google account has been connected successfully."
            );
        } catch (err) {
            updateMessage(getErrorMessage(err), true);
        } finally {
            setGoogleBusy(false);
        }
    };

    const handleGoogleUnlink = async () => {
        if (googleBusy) return;

        const confirmed = window.confirm(
            "Are you sure you want to disconnect your Google account?"
        );

        if (!confirmed) return;

        try {
            setGoogleBusy(true);
            setError("");
            setSuccess("");

            await unlinkGoogle();
            await loadProfile();

            updateMessage("Your Google account has been disconnected.");
        } catch (err) {
            updateMessage(getErrorMessage(err), true);
        } finally {
            setGoogleBusy(false);
        }
    };

    const handlePasswordFormToggle = () => {
        setPasswordFormOpen((previous) => !previous);
        clearPasswords();
        setError("");
        setSuccess("");
    };

    return (
        <div className="min-w-0 bg-surface min-h-dvh">
            <DashboardHeader showBackButton title="Settings" subtitle="Manage your account preferences and security." />
            <div className="mx-auto w-full  space-y-6 px-4 sm:px-6 lg:px-8 py-10">
                
                <Message error={error} success={success} />
                <Section
                    title="Account information"
                    description="Your basic account details."
                >
                    <SettingRow
                        icon={UserRound}
                        title="Name"
                        description={
                            loading ? "Loading account information..." : fullName
                        }
                    >
                        <span className="text-sm text-muted">Vendor account</span>
                    </SettingRow>
                    <SettingRow
                        icon={Mail}
                        title="Email address"
                        description={
                            loading
                                ? "Loading email..."
                                : email || "No email address available"
                        }
                    >
                        <span className="rounded-full bg-accent-soft px-2.5 py-1 text-xs font-medium text-accent">
                            {profile?.emailVerified || profile?.email_verified
                                ? "Verified"
                                : "Account email"}
                        </span>
                    </SettingRow>
                </Section>
                <Section
                    title="Appearance"
                    description="Choose how Insanjo looks on this device."
                >
                    <div className="px-5 py-5">
                        <div className="flex flex-wrap gap-3">
                            <ThemeOption
                                icon={Sun}
                                label="Light"
                                active={theme === "light"}
                                onClick={() => setTheme("light")}
                            />
                            <ThemeOption
                                icon={Moon}
                                label="Dark"
                                active={theme === "dark"}
                                onClick={() => setTheme("dark")}
                            />
                        </div>
                        <p className="mt-3 text-xs text-muted">
                            Your appearance preference is saved automatically on this device.
                        </p>
                    </div>
                </Section>
                <Section
                    title="Password & security"
                    description="Manage your password and account access."
                >
                    <div className="space-y-5 px-5 py-5">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                            <div className="flex items-start gap-3">
                                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent">
                                    <LockKeyhole size={17} />
                                </div>
                                <div>
                                    <p className="text-sm font-medium text-ink">
                                        {isGoogleOnly
                                            ? "Set a password"
                                            : "Change password"}
                                    </p>
                                    <p className="mt-1 text-sm leading-5 text-muted">
                                        {isGoogleOnly
                                            ? "Create a password to also sign in using your email address."
                                            : "Update your existing password to keep your account secure."}
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={handlePasswordFormToggle}
                                className="inline-flex items-center justify-center gap-2 rounded-lg border border-line px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-surface-hover"
                                aria-expanded={passwordFormOpen}
                            >
                                {passwordFormOpen
                                    ? "Close"
                                    : isGoogleOnly
                                        ? "Set password"
                                        : "Change password"}
                                <ChevronDown
                                    size={15}
                                    className={`transition-transform ${
                                        passwordFormOpen ? "rotate-180" : ""
                                    }`}
                                />
                            </button>
                        </div>
                        {passwordFormOpen && (
                            <form
                                onSubmit={handlePasswordSubmit}
                                className="max-w-xl space-y-4 border-t border-line pt-5"
                            >
                                {!isGoogleOnly && (
                                    <PasswordField
                                        label="Current password"
                                        placeholder="Enter your current password"
                                        value={passwords.currentPassword}
                                        onChange={(value) =>
                                            updatePassword("currentPassword", value)
                                        }
                                        visible={showPasswords.current}
                                        onToggle={() =>
                                            togglePasswordVisibility("current")
                                        }
                                        autoComplete="current-password"
                                    />
                                )}
                                <PasswordField
                                    label="New password"
                                    placeholder="Enter your new password"
                                    value={passwords.newPassword}
                                    onChange={(value) =>
                                        updatePassword("newPassword", value)
                                    }
                                    visible={showPasswords.new}
                                    onToggle={() =>
                                        togglePasswordVisibility("new")
                                    }
                                />
                                {passwords.newPassword && (
                                    <div className="text-xs">
                                        <p
                                            className={
                                                passwords.newPassword.length >= 8
                                                    ? "text-green-600"
                                                    : "text-muted"
                                            }
                                        >
                                            {passwords.newPassword.length >= 8
                                                ? "✓"
                                                : "○"}{" "}
                                            At least 8 characters
                                        </p>
                                    </div>
                                )}
                                {passwordError && (
                                    <p className="text-xs text-red-500">
                                        {passwordError}
                                    </p>
                                )}
                                <PasswordField
                                    label="Confirm new password"
                                    placeholder="Confirm your new password"
                                    value={passwords.confirmPassword}
                                    onChange={(value) =>
                                        updatePassword("confirmPassword", value)
                                    }
                                    visible={showPasswords.confirm}
                                    onToggle={() =>
                                        togglePasswordVisibility("confirm")
                                    }
                                />
                                {confirmError && (
                                    <p className="text-xs text-red-500">
                                        {confirmError}
                                    </p>
                                )}
                                <div className="flex flex-wrap items-center gap-3 pt-1">
                                    <button
                                        type="submit"
                                        disabled={
                                            passwordBusy || !isPasswordValid
                                        }
                                        className="inline-flex items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        {passwordBusy && (
                                            <RefreshCw
                                                size={14}
                                                className="animate-spin"
                                            />
                                        )}
                                        {passwordBusy
                                            ? "Updating..."
                                            : isGoogleOnly
                                                ? "Set password"
                                                : "Update password"}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handlePasswordFormToggle}
                                        disabled={passwordBusy}
                                        className="rounded-lg border border-line px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-surface-hover disabled:opacity-50"
                                    >
                                        Cancel
                                    </button>
                                </div>
                            </form>
                        )}
                        <div className="border-t border-line pt-4">
                            <p className="text-sm text-muted">
                                Forgot your current password?
                            </p>
                            <button
                                type="button"
                                onClick={handlePasswordReset}
                                disabled={resetBusy || !email}
                                className="mt-2 inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-accent transition-colors hover:underline disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {resetBusy && (
                                    <RefreshCw
                                        size={14}
                                        className="animate-spin"
                                    />
                                )}
                                {resetBusy
                                    ? "Sending reset link..."
                                    : "Forgot password? Send reset link"}
                            </button>
                        </div>
                    </div>
                </Section>
                <Section
                    title="Connected accounts"
                    description="Manage external accounts used to access Insanjo."
                >
                    <SettingRow
                        icon={Link2}
                        title="Google"
                        description={
                            googleConnected
                                ? `Your Google account is connected. (${typeof user.googleEmail === "string" ? user.googleEmail : ""})`
                                : "Connect Google to add another way to access your account."
                        }
                    >
                        {loading ? (
                            <span className="text-sm text-muted">Checking...</span>
                        ) : googleConnected ? (
                            <button
                                type="button"
                                onClick={handleGoogleUnlink}
                                disabled={googleBusy}
                                className="inline-flex items-center justify-center gap-2 rounded-lg border border-line px-3.5 py-2 text-sm font-medium text-ink transition-colors hover:bg-surface-hover disabled:opacity-50"
                            >
                                <Unlink size={14} />
                                {googleBusy ? "Please wait..." : "Disconnect"}
                            </button>
                        ) : (
                            <div className="w-full sm:w-52">
                                <GoogleButton
                                    context="use"
                                    label="Connect Google"
                                    busy={googleBusy}
                                    disabled={googleBusy}
                                    onCredential={handleGoogleLink}
                                    onError={(message) =>
                                        updateMessage(message, true)
                                    }
                                />
                            </div>
                        )}
                    </SettingRow>
                </Section>
                <div className="rounded-xl border border-line bg-surface px-5 py-4">
                    <div className="flex items-start gap-3">
                        <ShieldCheck
                            size={19}
                            className="mt-0.5 shrink-0 text-muted"
                        />
                        <div>
                            <p className="text-sm font-medium text-ink">
                                Account security
                            </p>
                            <p className="mt-1 text-sm leading-5 text-muted">
                                Never share your password or verification codes with anyone.
                                Insanjo will never ask you to disclose these details.
                            </p>
                        </div>
                    </div>
                </div>
                <Section
    title="Sign out"
    description="End your current Insanjo session on this device."
>
    <SettingRow
        icon={LockKeyhole}
        title="Sign out of your account"
        description="You will need to sign in again to access your account."
    >
        <button
            type="button"
            onClick={async () => {
                const confirmed = window.confirm(
                    "Are you sure you want to sign out of your account?"
                );

                if (!confirmed) return;

                await logout();
            }}
            className="inline-flex items-center justify-center rounded-lg border border-red-500/30 px-4 py-2 text-sm font-medium text-red-600 transition-colors hover:bg-red-500/5"
        >
            Sign out
        </button>
    </SettingRow>
</Section>
            </div>
            
        </div>
    );
}
