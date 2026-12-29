
import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  Check,
  ChevronRight,
  Copy,
  ExternalLink,
  HeartHandshake,
  LifeBuoy,
  LogOut,
  Moon,
  ShieldCheck,
  Share2,
  Sun,
  UserRound,
  WalletCards,
  LockKeyhole,
  Trash2,
  Eye,
} from "lucide-react";

import SEO from "../../components/SEO";
import GoogleButton, {
  GoogleG,
} from "../../components/auth/ui/GoogleButton";
import AccountActionModal from "../../components/customer/AccountActionModal";
import { displayName } from "../../components/customer/CustomerLayout";
import {
  Avatar,
  Button,
  Field,
  Modal,
  Notice,
  PageHeader,
  Section,
  Spinner,
} from "../../components/customer/ui";

import { useAuth } from "../../hooks/useAuth";
import useCustomerSignOut from "../../hooks/useCustomerSignOut";
import { useTheme } from "../../hooks/useTheme";

import {
  changePassword,
  getLoginMethod,
  getProfile,
  linkGoogle,
  setPassword,
  unlinkGoogle,
  updateProfile,
} from "../../services/customerAccount";

import {
  validateConfirmPassword,
  validateNewPassword,
  validatePassword,
  validateRequired,
} from "../../utils/authValidation";

import { cn } from "../../utils/cn";

const REFERRAL_BASE = "https://insanjo.com/auth/cus?ref=";

const getErrorMessage = (error, fallback = "Something went wrong. Please try again.") =>
  error?.userMessage || error?.message || fallback;

const formatJoinedDate = (date) => {
  if (!date) return "";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "";

  return parsed.toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  });
};

/* ─────────────────────────────────────────────
   PROFILE
───────────────────────────────────────────── */

const ProfileSection = memo(function ProfileSection({
  profile,
  onSaved,
}) {
  const [values, setValues] = useState({
    firstName: "",
    lastName: "",
  });

  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({
    tone: "",
    text: "",
  });

  useEffect(() => {
    setValues({
      firstName: profile?.firstName || "",
      lastName: profile?.lastName || "",
    });
  }, [profile?.firstName, profile?.lastName]);

  const joined = useMemo(
    () => formatJoinedDate(profile?.createdAt || profile?.created_at),
    [profile?.createdAt, profile?.created_at],
  );

  const dirty =
    values.firstName.trim() !== (profile?.firstName || "") ||
    values.lastName.trim() !== (profile?.lastName || "");

  const setField = useCallback((key, value) => {
    setValues((current) => ({
      ...current,
      [key]: value,
    }));

    setErrors((current) => ({
      ...current,
      [key]: "",
    }));
  }, []);

  const save = async (event) => {
    event.preventDefault();

    const nextErrors = {
      firstName: validateRequired(values.firstName, "first name"),
      lastName: validateRequired(values.lastName, "last name"),
    };

    setErrors(nextErrors);

    if (nextErrors.firstName || nextErrors.lastName) return;
    if (!dirty || saving) return;

    setSaving(true);
    setMessage({ tone: "", text: "" });

    try {
      const firstName = values.firstName.trim();
      const lastName = values.lastName.trim();

      await updateProfile({
        firstName,
        lastName,
        username: profile?.username,
      });

      await onSaved({ firstName, lastName });

      setMessage({
        tone: "success",
        text: "Your profile has been updated successfully.",
      });
    } catch (error) {
      setMessage({
        tone: "error",
        text: getErrorMessage(error, "Couldn't update your profile."),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Section
      id="profile"
      title="Personal information"
      description="Manage the details associated with your Insanjo account."
    >
      <div className="mb-6 flex items-center gap-4">
        <div className="relative shrink-0">
          <Avatar
            name={displayName(profile)}
            src={profile?.profileImage}
            size={64}
          />

          <span className="absolute -bottom-1 -right-1 grid h-6 w-6 place-items-center rounded-full border-2 border-surface bg-accent text-white">
            <UserRound size={11} />
          </span>
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate text-base font-bold tracking-tight text-ink">
            {displayName(profile) || "Customer"}
          </p>

          {profile?.email && (
            <p className="mt-0.5 truncate text-sm text-muted">
              {profile.email}
            </p>
          )}

          {joined && (
            <p className="mt-1 text-[11px] font-medium text-faint">
              Member since {joined}
            </p>
          )}
        </div>
      </div>

      <form onSubmit={save} noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="First name"
            value={values.firstName}
            onChange={(event) =>
              setField("firstName", event.target.value)
            }
            error={errors.firstName}
            autoComplete="given-name"
          />

          <Field
            label="Last name"
            value={values.lastName}
            onChange={(event) =>
              setField("lastName", event.target.value)
            }
            error={errors.lastName}
            autoComplete="family-name"
          />
        </div>

        <Notice tone={message.tone || "error"} className="mt-4">
          {message.text}
        </Notice>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button
            type="submit"
            loading={saving}
            disabled={!dirty || saving}
          >
            Save changes
          </Button>

          {dirty && !saving && (
            <button
              type="button"
              onClick={() => {
                setValues({
                  firstName: profile?.firstName || "",
                  lastName: profile?.lastName || "",
                });
                setErrors({});
                setMessage({ tone: "", text: "" });
              }}
              className="text-xs font-semibold text-muted transition-colors hover:text-ink"
            >
              Discard changes
            </button>
          )}
        </div>
      </form>
    </Section>
  );
});

/* ─────────────────────────────────────────────
   SECURITY
───────────────────────────────────────────── */

const SecuritySection = memo(function SecuritySection({
  profile,
  onChanged,
}) {
  const signOut = useCustomerSignOut();

  const loginMethod = getLoginMethod(profile);
  const googleLinked =
    loginMethod === "google" || loginMethod === "both";
  const isGoogleOnly = loginMethod === "google";

  const [googleBusy, setGoogleBusy] = useState(false);
  const [googleMessage, setGoogleMessage] = useState({
    tone: "",
    text: "",
  });
  const [confirmUnlink, setConfirmUnlink] = useState(false);

  const [pw, setPw] = useState({
    current: "",
    next: "",
    confirm: "",
  });

  const [pwErrors, setPwErrors] = useState({});
  const [pwSaving, setPwSaving] = useState(false);
  const [pwError, setPwError] = useState("");

  const setPasswordField = useCallback((key, value) => {
    setPw((current) => ({
      ...current,
      [key]: value,
    }));

    setPwErrors((current) => ({
      ...current,
      [key]: "",
    }));
  }, []);

  const handleLink = async (idToken) => {
    if (googleBusy) return;

    setGoogleBusy(true);
    setGoogleMessage({ tone: "", text: "" });

    try {
      await linkGoogle(idToken);
      await onChanged();

      setGoogleMessage({
        tone: "success",
        text: "Your Google account is now linked.",
      });
    } catch (error) {
      setGoogleMessage({
        tone: "error",
        text: getErrorMessage(error, "Couldn't link your Google account."),
      });
    } finally {
      setGoogleBusy(false);
    }
  };

  const handleUnlink = async () => {
    if (googleBusy) return;

    setGoogleBusy(true);
    setGoogleMessage({ tone: "", text: "" });

    try {
      await unlinkGoogle();

      signOut(
        "Google account unlinked. Log in again with your email and password.",
      );
    } catch (error) {
      setConfirmUnlink(false);

      setGoogleMessage({
        tone: "error",
        text: getErrorMessage(error, "Couldn't unlink your Google account."),
      });

      setGoogleBusy(false);
    }
  };

  const submitPassword = async (event) => {
    event.preventDefault();

    if (pwSaving) return;

    const errors = {
      current: isGoogleOnly ? "" : validatePassword(pw.current),
      next: validateNewPassword(pw.next),
      confirm: validateConfirmPassword(pw.confirm, pw.next),
    };

    if (
      !errors.next &&
      !isGoogleOnly &&
      pw.next === pw.current
    ) {
      errors.next =
        "Your new password must be different from your current password.";
    }

    setPwErrors(errors);

    if (Object.values(errors).some(Boolean)) return;

    setPwSaving(true);
    setPwError("");

    try {
      if (isGoogleOnly) {
        await setPassword(pw.next);
      } else {
        await changePassword({
          currentPassword: pw.current,
          newPassword: pw.next,
        });
      }

      signOut(
        isGoogleOnly
          ? "Password set. Log in with your email and new password."
          : "Password updated. Log in with your new password.",
      );
    } catch (error) {
      setPwError(
        getErrorMessage(error, "Couldn't update your password."),
      );
      setPwSaving(false);
    }
  };

  return (
    <Section
      id="security"
      title="Sign-in & security"
      description="Manage how you access and protect your account."
    >
      {/* Google account */}
      <div className="rounded-2xl bg-surface p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white shadow-sm ring-1 ring-black/[0.04]">
            <GoogleG size={21} />
          </span>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-semibold text-ink">
                Google account
              </p>

              {googleLinked && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                  <Check size={10} />
                  Connected
                </span>
              )}
            </div>

            <p className="mt-1 text-xs leading-relaxed text-muted">
              {googleLinked
                ? "Your Google account can be used to sign in."
                : "Connect Google for a quicker sign-in experience."}
            </p>
          </div>

          {googleLinked ? (
            <Button
              variant="secondary"
              onClick={() => setConfirmUnlink(true)}
              disabled={isGoogleOnly || googleBusy}
            >
              Unlink
            </Button>
          ) : (
            <div className="w-full sm:w-auto">
              <GoogleButton
                label="Link Google"
                busy={googleBusy}
                onCredential={handleLink}
                onError={(text) =>
                  text &&
                  setGoogleMessage({
                    tone: "error",
                    text,
                  })
                }
              />
            </div>
          )}
        </div>

        {isGoogleOnly && (
          <div className="mt-4 flex items-start gap-2 rounded-xl bg-accent/5 p-3">
            <ShieldCheck
              size={16}
              className="mt-0.5 shrink-0 text-accent"
            />
            <p className="text-xs leading-relaxed text-muted">
              Set a password below before unlinking Google. This ensures
              you can continue accessing your account.
            </p>
          </div>
        )}
      </div>

      <Notice
        tone={googleMessage.tone || "error"}
        className="mt-3"
      >
        {googleMessage.text}
      </Notice>

      {/* Password */}
      <form
        onSubmit={submitPassword}
        noValidate
        className="mt-6 border-t border-line/70 pt-6"
      >
        <div className="mb-5 flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-accent/10 text-accent">
            <LockKeyhole size={18} />
          </span>

          <div>
            <h3 className="text-sm font-bold text-ink">
              {isGoogleOnly ? "Create a password" : "Change password"}
            </h3>

            <p className="mt-1 text-xs leading-relaxed text-muted">
              {isGoogleOnly
                ? "Add email and password sign-in to your account."
                : "Choose a strong password to keep your account secure."}
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {!isGoogleOnly && (
            <Field
              className="sm:col-span-2"
              label="Current password"
              type="password"
              value={pw.current}
              onChange={(event) =>
                setPasswordField("current", event.target.value)
              }
              error={pwErrors.current}
              autoComplete="current-password"
            />
          )}

          <Field
            label="New password"
            type="password"
            value={pw.next}
            onChange={(event) =>
              setPasswordField("next", event.target.value)
            }
            error={pwErrors.next}
            autoComplete="new-password"
            hint="At least 8 characters, with upper and lower case letters, a number and a symbol."
          />

          <Field
            label="Confirm new password"
            type="password"
            value={pw.confirm}
            onChange={(event) =>
              setPasswordField("confirm", event.target.value)
            }
            error={pwErrors.confirm}
            autoComplete="new-password"
          />
        </div>

        <Notice className="mt-4">
          {pwError}
        </Notice>

        <Button
          type="submit"
          className="mt-4"
          loading={pwSaving}
          disabled={pwSaving}
        >
          {isGoogleOnly ? "Set password" : "Update password"}
        </Button>
      </form>

      <Modal
        open={confirmUnlink}
        onClose={() => setConfirmUnlink(false)}
        size="sm"
        title="Unlink Google account?"
        description="You'll be signed out and will need to log in using your email and password."
        dismissible={!googleBusy}
      >
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button
            variant="ghost"
            onClick={() => setConfirmUnlink(false)}
            disabled={googleBusy}
          >
            Cancel
          </Button>

          <Button
            variant="danger"
            onClick={handleUnlink}
            loading={googleBusy}
          >
            Unlink account
          </Button>
        </div>
      </Modal>
    </Section>
  );
});

/* ─────────────────────────────────────────────
   APPEARANCE
───────────────────────────────────────────── */

const THEME_OPTIONS = [
  {
    id: "light",
    label: "Light",
    description: "Bright and clean",
    icon: Sun,
  },
  {
    id: "dark",
    label: "Dark",
    description: "Easy on the eyes",
    icon: Moon,
  },
];

const AppearanceSection = memo(function AppearanceSection() {
  const { theme, setTheme } = useTheme();

  return (
    <Section
      id="appearance"
      title="Appearance"
      description="Choose how Insanjo looks on this device."
    >
      <div
        role="radiogroup"
        aria-label="Choose appearance"
        className="grid grid-cols-2 gap-3"
      >
        {THEME_OPTIONS.map(({ id, label, description, icon: Icon }) => {
          const active = theme === id;

          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => setTheme(id)}
              className={cn(
                "relative flex flex-col items-start gap-4 overflow-hidden rounded-2xl p-4 text-left",
                "transition-all duration-200",
                active
                  ? "bg-accent/8 ring-1 ring-accent/35"
                  : "bg-surface ring-1 ring-transparent hover:bg-ink/[0.025]",
              )}
            >
              <span
                className={cn(
                  "grid h-10 w-10 place-items-center rounded-xl",
                  active
                    ? "bg-accent text-white"
                    : "bg-ink/[0.05] text-muted",
                )}
              >
                <Icon size={19} />
              </span>

              <span>
                <span className="block text-sm font-bold text-ink">
                  {label}
                </span>
                <span className="mt-1 block text-xs text-muted">
                  {description}
                </span>
              </span>

              {active && (
                <span className="absolute right-3 top-3 grid h-5 w-5 place-items-center rounded-full bg-accent text-white">
                  <Check size={12} />
                </span>
              )}
            </button>
          );
        })}
      </div>
    </Section>
  );
});

/* ─────────────────────────────────────────────
   REFERRALS
───────────────────────────────────────────── */

const CopyButton = memo(function CopyButton({
  text,
  label,
}) {
  const [copied, setCopied] = useState(false);
  const timeoutRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);

      setCopied(true);

      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }

      timeoutRef.current = setTimeout(() => {
        setCopied(false);
      }, 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <Button
      variant="secondary"
      onClick={copy}
      aria-label={label}
    >
      {copied ? (
        <Check size={15} />
      ) : (
        <Copy size={15} />
      )}
      {copied ? "Copied" : "Copy"}
    </Button>
  );
});

const ReferralSection = memo(function ReferralSection({ code }) {
  const link = code
    ? `${REFERRAL_BASE}${encodeURIComponent(code)}`
    : "";

  const shareText = useMemo(
    () =>
      `Join me on Insanjo and discover great stores around you!\n\nUse my referral code: ${code}\n\nSign up here: ${link}`,
    [code, link],
  );

  const canShare =
    typeof navigator !== "undefined" &&
    typeof navigator.share === "function";

  const share = async () => {
    try {
      await navigator.share({
        title: "Join me on Insanjo",
        text: shareText,
        url: link,
      });
    } catch (error) {
      if (error?.name !== "AbortError") {
        // The user can still copy the referral link.
      }
    }
  };

  return (
    <Section
      id="referral"
      title="Refer a friend"
      description="Share Insanjo with friends and help them discover great local businesses."
    >
      {code ? (
        <div className="overflow-hidden rounded-2xl bg-gradient-to-br from-[#044395] via-[#0759B9] to-[#066FF2] p-5 text-white shadow-[0_14px_40px_-22px_rgba(4,67,149,0.65)] sm:p-6">
          <div className="relative z-10">
            <div className="mb-5 flex items-center gap-2">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-white/15">
                <HeartHandshake size={19} />
              </span>

              <span className="text-xs font-semibold text-white/80">
                YOUR INSANJO INVITE
              </span>
            </div>

            <h3 className="max-w-xs text-xl font-bold leading-tight tracking-tight sm:text-2xl">
              Good finds are better when shared.
            </h3>

            <p className="mt-2 max-w-sm text-sm leading-relaxed text-white/75">
              Invite your friends to discover products and stores around them.
            </p>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/15 bg-white/10 p-3 backdrop-blur-md">
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-[0.13em] text-white/65">
                  Your referral code
                </p>

                <p className="mt-1 truncate font-mono text-lg font-bold tracking-[0.16em]">
                  {code}
                </p>
              </div>

              <CopyButton
                text={code}
                label="Copy referral code"
              />
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {canShare && (
                <Button
                  onClick={share}
                  className="!bg-white !text-[#044395] hover:!bg-white/90"
                >
                  <Share2 size={15} />
                  Share invite
                </Button>
              )}

              <Button
                variant="secondary"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(link);
                  } catch {
                    // Link remains available in the field below.
                  }
                }}
                className="!border-white/20 !bg-white/10 !text-white hover:!bg-white/20"
              >
                <Copy size={15} />
                Copy invite link
              </Button>
            </div>
          </div>

          <div
            aria-hidden="true"
            className="pointer-events-none absolute"
          />
        </div>
      ) : (
        <p className="text-sm text-muted">
          Your referral code isn't available yet. Please check back later.
        </p>
      )}

      {code && (
        <div className="mt-4">
          <label className="mb-2 block text-xs font-semibold text-muted">
            Your personal invite link
          </label>

          <div className="flex items-center gap-2">
            <input
              readOnly
              value={link}
              aria-label="Referral link"
              className="h-11 min-w-0 flex-1 rounded-xl bg-surface px-3.5 text-xs text-muted outline-none"
              onFocus={(event) => event.target.select()}
            />

            <CopyButton
              text={link}
              label="Copy referral link"
            />
          </div>
        </div>
      )}
    </Section>
  );
});

/* ─────────────────────────────────────────────
   SUPPORT LINK
───────────────────────────────────────────── */

const SupportLink = memo(function SupportLink() {
  return (
    <Link
      to="/customer/support"
      className={cn(
        "group flex items-center gap-4 rounded-2xl bg-surface p-4 sm:p-5",
        "transition-all duration-200",
        "hover:bg-ink/[0.025] active:scale-[0.995]",
      )}
    >
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-accent/10 text-accent">
        <LifeBuoy size={20} />
      </span>

      <span className="min-w-0 flex-1">
        <span className="block text-sm font-bold text-ink">
          Help & support
        </span>

        <span className="mt-1 block text-xs leading-relaxed text-muted">
          Get help, make an enquiry, or track a complaint.
        </span>
      </span>

      <ChevronRight
        size={18}
        className="shrink-0 text-muted transition-transform duration-200 group-hover:translate-x-1 group-hover:text-accent"
      />
    </Link>
  );
});

/* ─────────────────────────────────────────────
   ACCOUNT ACTIONS
───────────────────────────────────────────── */

const AccountSection = memo(function AccountSection({
  onSignOut,
  onAccountAction,
}) {
  return (
    <Section
      id="account"
      title="Account management"
      description="Manage your account access and account status."
    >
      <div className="divide-y divide-line/70">
        <div className="flex flex-wrap items-center justify-between gap-4 py-4 first:pt-0">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-ink/[0.045] text-muted">
              <LogOut size={17} />
            </span>

            <div className="min-w-0">
              <p className="text-sm font-semibold text-ink">
                Sign out
              </p>
              <p className="mt-0.5 text-xs text-muted">
                Sign out of this browser.
              </p>
            </div>
          </div>

          <Button variant="secondary" onClick={onSignOut}>
            Sign out
          </Button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 py-4">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <Eye size={17} />
            </span>

            <div className="min-w-0">
              <p className="text-sm font-semibold text-ink">
                Deactivate account
              </p>
              <p className="mt-0.5 text-xs text-muted">
                Temporarily hide your account.
              </p>
            </div>
          </div>

          <Button
            variant="danger-outline"
            onClick={() => onAccountAction("deactivate")}
          >
            Deactivate
          </Button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 py-4 last:pb-0">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-red-500/10 text-red-500">
              <Trash2 size={17} />
            </span>

            <div className="min-w-0">
              <p className="text-sm font-semibold text-ink">
                Delete account
              </p>
              <p className="mt-0.5 text-xs text-muted">
                Permanently delete your account and data.
              </p>
            </div>
          </div>

          <Button
            variant="danger"
            onClick={() => onAccountAction("delete")}
          >
            Delete
          </Button>
        </div>
      </div>

      <p className="mt-5 text-xs leading-relaxed text-muted">
        For your security, we'll confirm your identity first. Read our{" "}
        <Link
          to="/legal/account-deletion"
          className="font-semibold text-accent hover:underline"
        >
          account deletion policy
        </Link>
        .
      </p>
    </Section>
  );
});

/* ─────────────────────────────────────────────
   MAIN SETTINGS PAGE
───────────────────────────────────────────── */

export default function Settings() {
  const { user, startSession } = useAuth();
  const customerSignOut = useCustomerSignOut();

  const [profile, setProfile] = useState(user);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [accountAction, setAccountAction] = useState(null);

  const refresh = useCallback(async () => {
    try {
      const data = await getProfile();

      setProfile((previous) => ({
        ...previous,
        ...data,
      }));

      setLoadError("");

      return data;
    } catch (error) {
      setLoadError(
        getErrorMessage(error, "Couldn't load your account details."),
      );

      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const syncSession = useCallback(
    async (patch = {}) => {
      const fresh = await refresh();

      const updatedUser = {
        ...(fresh ? { ...user, ...fresh } : profile || user || {}),
        ...patch,
      };

      await startSession({
        user: updatedUser,
        role: "customer",
      });
    },
    [refresh, startSession, user, profile],
  );

  const handleSignOut = useCallback(() => {
    customerSignOut();
  }, [customerSignOut]);

  const handleAccountAction = useCallback((action) => {
    setAccountAction(action);
  }, []);

  const isGoogleOnly = getLoginMethod(profile) === "google";

  return (
    <div className=" max-w-4xl px-4 pb-12 pt-6 sm:px-8 sm:pb-16 sm:pt-9">
      <SEO
        title="Settings | Insanjo"
        description="Manage your Insanjo account, security, referrals and preferences."
        url="https://insanjo.com/customer/settings"
      />

      <PageHeader
        title="Settings"
        description="Your account, your preferences, all in one place."
      />

      {loading ? (
        <div className="flex min-h-[280px] items-center justify-center">
          <div className="flex flex-col items-center gap-3">
            <Spinner />
            <p className="text-sm text-muted">
              Preparing your account…
            </p>
          </div>
        </div>
      ) : (
        <div className="mt-7 space-y-5">
          {loadError && (
            <Notice>
              {loadError}{" "}
              <button
                type="button"
                onClick={refresh}
                className="font-semibold underline underline-offset-2"
              >
                Try again
              </button>
            </Notice>
          )}

          <ProfileSection
            profile={profile}
            onSaved={syncSession}
          />

          <SecuritySection
            profile={profile}
            onChanged={syncSession}
          />

          <ReferralSection
            code={profile?.referralCode}
          />

          <AppearanceSection />

          <SupportLink />

          <AccountSection
            onSignOut={handleSignOut}
            onAccountAction={handleAccountAction}
          />
        </div>
      )}

      <AccountActionModal
        action={accountAction}
        onClose={() => setAccountAction(null)}
        email={profile?.email}
        isGoogleOnly={isGoogleOnly}
      />
    </div>
  );
}
