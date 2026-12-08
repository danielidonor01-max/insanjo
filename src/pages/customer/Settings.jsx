import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Check, ChevronRight, Copy, LifeBuoy, LogOut, Moon, Share2, Sun } from "lucide-react";
import SEO from "../../components/SEO";
import GoogleButton, { GoogleG } from "../../components/auth/ui/GoogleButton";
import AccountActionModal from "../../components/customer/AccountActionModal";
import { displayName } from "../../components/customer/CustomerLayout";
import { Avatar, Button, Field, Modal, Notice, PageHeader, Section, Spinner } from "../../components/customer/ui";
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
import { validateConfirmPassword, validateNewPassword, validatePassword, validateRequired } from "../../utils/authValidation";
import { cn } from "../../utils/cn";

const REFERRAL_BASE = "https://insanjo.com/auth/cus?ref=";

/* ── Profile ─────────────────────────────────────────── */
function ProfileSection({ profile, onSaved }) {
  const [values, setValues] = useState({ firstName: "", lastName: "" });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ tone: "", text: "" });

  useEffect(() => {
    setValues({ firstName: profile?.firstName || "", lastName: profile?.lastName || "" });
  }, [profile?.firstName, profile?.lastName]);

  const dirty =
    values.firstName.trim() !== (profile?.firstName || "") || values.lastName.trim() !== (profile?.lastName || "");

  const save = async (e) => {
    e.preventDefault();
    const nextErrors = {
      firstName: validateRequired(values.firstName, "first name"),
      lastName: validateRequired(values.lastName, "last name"),
    };
    setErrors(nextErrors);
    if (nextErrors.firstName || nextErrors.lastName) return;
    setSaving(true);
    setMessage({ tone: "", text: "" });
    try {
      const firstName = values.firstName.trim();
      const lastName = values.lastName.trim();
      await updateProfile({ firstName, lastName, username: profile?.username });
      await onSaved({ firstName, lastName });
      setMessage({ tone: "success", text: "Profile updated." });
    } catch (err) {
      setMessage({ tone: "error", text: err.userMessage });
    } finally {
      setSaving(false);
    }
  };

  const joined = profile?.createdAt || profile?.created_at;

  return (
    <Section id="profile" title="Profile" description="Your name as it appears on Insanjo.">
      <div className="mb-5 flex items-center gap-4">
        <Avatar name={displayName(profile)} src={profile?.profileImage} size={56} />
        <div className="min-w-0">
          <p className="truncate font-semibold text-ink">{displayName(profile) || "Customer"}</p>
          {profile?.email && <p className="truncate text-sm text-muted">{profile.email}</p>}
          {joined && !Number.isNaN(new Date(joined).getTime()) && (
            <p className="text-xs text-faint">
              Joined {new Date(joined).toLocaleDateString(undefined, { month: "long", year: "numeric" })}
            </p>
          )}
        </div>
      </div>
      <form onSubmit={save} noValidate className="grid gap-4 sm:grid-cols-2">
        <Field
          label="First name"
          value={values.firstName}
          onChange={(e) => setValues((v) => ({ ...v, firstName: e.target.value }))}
          error={errors.firstName}
          autoComplete="given-name"
        />
        <Field
          label="Last name"
          value={values.lastName}
          onChange={(e) => setValues((v) => ({ ...v, lastName: e.target.value }))}
          error={errors.lastName}
          autoComplete="family-name"
        />
        <Notice tone={message.tone || "error"} className="sm:col-span-2">
          {message.text}
        </Notice>
        <div className="sm:col-span-2">
          <Button type="submit" loading={saving} disabled={!dirty}>
            Save changes
          </Button>
        </div>
      </form>
    </Section>
  );
}

/* ── Google + password ───────────────────────────────── */
function SecuritySection({ profile, onChanged }) {
  const signOut = useCustomerSignOut();
  const loginMethod = getLoginMethod(profile);
  const googleLinked = loginMethod === "google" || loginMethod === "both";
  const isGoogleOnly = loginMethod === "google";

  const [googleBusy, setGoogleBusy] = useState(false);
  const [googleMessage, setGoogleMessage] = useState({ tone: "", text: "" });
  const [confirmUnlink, setConfirmUnlink] = useState(false);

  const [pw, setPw] = useState({ current: "", next: "", confirm: "" });
  const [pwErrors, setPwErrors] = useState({});
  const [pwSaving, setPwSaving] = useState(false);
  const [pwError, setPwError] = useState("");

  const handleLink = async (idToken) => {
    setGoogleBusy(true);
    setGoogleMessage({ tone: "", text: "" });
    try {
      await linkGoogle(idToken);
      await onChanged();
      setGoogleMessage({ tone: "success", text: "Google account linked." });
    } catch (err) {
      setGoogleMessage({ tone: "error", text: err.userMessage });
    } finally {
      setGoogleBusy(false);
    }
  };

  const handleUnlink = async () => {
    setGoogleBusy(true);
    setGoogleMessage({ tone: "", text: "" });
    try {
      await unlinkGoogle();
      // As on Android: unlinking ends the session; log in again with email and password.
      signOut("Google account unlinked. Log in with your email and password.");
    } catch (err) {
      setConfirmUnlink(false);
      setGoogleMessage({ tone: "error", text: err.userMessage });
      setGoogleBusy(false);
    }
  };

  const submitPassword = async (e) => {
    e.preventDefault();
    const errors = {
      current: isGoogleOnly ? "" : validatePassword(pw.current),
      next: validateNewPassword(pw.next),
      confirm: validateConfirmPassword(pw.confirm, pw.next),
    };
    if (!errors.next && !isGoogleOnly && pw.next === pw.current) {
      errors.next = "Your new password must be different from your current password.";
    }
    setPwErrors(errors);
    if (Object.values(errors).some(Boolean)) return;
    setPwSaving(true);
    setPwError("");
    try {
      if (isGoogleOnly) await setPassword(pw.next);
      else await changePassword({ currentPassword: pw.current, newPassword: pw.next });
      // As on Android: sign in again with the new password.
      signOut(
        isGoogleOnly
          ? "Password set. Log in with your email and new password."
          : "Password updated. Log in with your new password.",
      );
    } catch (err) {
      setPwError(err.userMessage);
      setPwSaving(false);
    }
  };

  const setField = (key) => (e) => setPw((v) => ({ ...v, [key]: e.target.value }));

  return (
    <Section id="security" title="Sign-in & security" description="How you log in to Insanjo.">
      <div className="flex flex-col gap-4 rounded-xl border border-line p-4 sm:flex-row sm:items-center">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-white shadow-sm ring-1 ring-line">
          <GoogleG size={20} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-ink">Google account</p>
          <p className="text-sm text-muted">
            {googleLinked ? "Linked. You can log in with Google." : "Not linked. Link it to log in with Google."}
          </p>
        </div>
        {googleLinked ? (
          <Button variant="secondary" onClick={() => setConfirmUnlink(true)} disabled={isGoogleOnly}>
            Unlink
          </Button>
        ) : (
          <div className="w-full sm:w-60">
            <GoogleButton
              label="Link Google account"
              busy={googleBusy}
              onCredential={handleLink}
              onError={(text) => text && setGoogleMessage({ tone: "error", text })}
            />
          </div>
        )}
      </div>
      {isGoogleOnly && (
        <p className="mt-2 text-xs text-muted">Set a password below before unlinking Google, so you can still log in.</p>
      )}
      <Notice tone={googleMessage.tone || "error"} className="mt-3">
        {googleMessage.text}
      </Notice>

      <form onSubmit={submitPassword} noValidate className="mt-6 border-t border-line pt-6">
        <h3 className="text-sm font-semibold text-ink">{isGoogleOnly ? "Set a password" : "Change password"}</h3>
        <p className="mt-1 text-sm text-muted">
          {isGoogleOnly
            ? "Add a password so you can also log in with your email."
            : "You’ll be asked to log in again with your new password."}
        </p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {!isGoogleOnly && (
            <Field
              className="sm:col-span-2"
              label="Current password"
              type="password"
              value={pw.current}
              onChange={setField("current")}
              error={pwErrors.current}
              autoComplete="current-password"
            />
          )}
          <Field
            label="New password"
            type="password"
            value={pw.next}
            onChange={setField("next")}
            error={pwErrors.next}
            autoComplete="new-password"
            hint="At least 8 characters, with upper and lower case letters, a number and a symbol."
          />
          <Field
            label="Confirm new password"
            type="password"
            value={pw.confirm}
            onChange={setField("confirm")}
            error={pwErrors.confirm}
            autoComplete="new-password"
          />
        </div>
        <Notice className="mt-4">{pwError}</Notice>
        <Button type="submit" className="mt-4" loading={pwSaving}>
          {isGoogleOnly ? "Set password" : "Update password"}
        </Button>
      </form>

      <Modal
        open={confirmUnlink}
        onClose={() => setConfirmUnlink(false)}
        size="sm"
        title="Unlink Google account?"
        description="You’ll be signed out and will need to log in with your email and password."
        dismissible={!googleBusy}
      >
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={() => setConfirmUnlink(false)} disabled={googleBusy}>
            Cancel
          </Button>
          <Button variant="danger" onClick={handleUnlink} loading={googleBusy}>
            Unlink
          </Button>
        </div>
      </Modal>
    </Section>
  );
}

/* ── Appearance ──────────────────────────────────────── */
function AppearanceSection() {
  const { theme, setTheme } = useTheme();
  const options = [
    { id: "light", label: "Light", icon: Sun },
    { id: "dark", label: "Dark", icon: Moon },
  ];
  return (
    <Section id="appearance" title="Appearance">
      <div role="radiogroup" aria-label="Theme" className="grid max-w-sm grid-cols-2 gap-2">
        {options.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={theme === id}
            onClick={() => setTheme(id)}
            className={cn(
              "flex items-center justify-center gap-2 rounded-lg border px-4 py-3 text-sm font-medium transition-colors",
              theme === id ? "border-accent bg-accent-soft text-accent" : "border-line text-muted hover:text-ink",
            )}
          >
            <Icon size={16} aria-hidden="true" />
            {label}
          </button>
        ))}
      </div>
    </Section>
  );
}

/* ── Refer a friend ──────────────────────────────────── */
function CopyButton({ text, label }) {
  const [copied, setCopied] = useState(false);
  return (
    <Button
      variant="secondary"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        } catch {
          /* clipboard blocked: the value is still visible to copy by hand */
        }
      }}
      aria-label={label}
    >
      {copied ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
      {copied ? "Copied" : "Copy"}
    </Button>
  );
}

function ReferralSection({ code }) {
  const link = code ? `${REFERRAL_BASE}${encodeURIComponent(code)}` : "";
  const shareText = `Join me on Insanjo and see the best stores in your area!\n\nUse my referral code: ${code}\nOr sign up here 👉 ${link}`;
  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  return (
    <Section id="referral" title="Refer a friend" description="Invite friends to see the best stores around them.">
      {code ? (
        <div className="space-y-4">
          <div>
            <p className="mb-1.5 text-sm font-medium text-ink">Your referral code</p>
            <div className="flex items-center gap-2">
              <code className="flex h-11 flex-1 items-center rounded-lg border border-dashed border-accent/50 bg-accent-soft px-4 font-mono text-base font-semibold tracking-wider text-accent">
                {code}
              </code>
              <CopyButton text={code} label="Copy referral code" />
            </div>
          </div>
          <div>
            <p className="mb-1.5 text-sm font-medium text-ink">Your invite link</p>
            <div className="flex items-center gap-2">
              <input readOnly value={link} aria-label="Referral link" className="h-11 min-w-0 flex-1 rounded-lg border border-line bg-canvas px-3.5 text-sm text-muted" />
              <CopyButton text={link} label="Copy referral link" />
            </div>
          </div>
          {canShare && (
            <Button onClick={() => navigator.share({ title: "Insanjo", text: shareText, url: link }).catch(() => {})}>
              <Share2 size={15} aria-hidden="true" />
              Share referral link
            </Button>
          )}
        </div>
      ) : (
        <p className="text-sm text-muted">Your referral code isn’t available yet. Please check back later.</p>
      )}
    </Section>
  );
}

/* ── Page ────────────────────────────────────────────── */
export default function Settings() {
  const { user, startSession } = useAuth();
  const customerSignOut = useCustomerSignOut();
  const [profile, setProfile] = useState(user);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [accountAction, setAccountAction] = useState(null);

  /* Fresh profile for loginMethod / referralCode (Android re-fetches on More too) */
  const refresh = useCallback(async () => {
    try {
      const data = await getProfile();
      setProfile((prev) => ({ ...prev, ...data }));
      setLoadError("");
      return data;
    } catch (err) {
      setLoadError(err.userMessage);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  /* Keep the signed-in user (sidebar name etc.) in step after edits */
  const syncSession = async (patch = {}) => {
    const fresh = await refresh();
    await startSession({ user: { ...profile, ...fresh, ...patch }, role: "customer" });
  };

  const signOut = () => customerSignOut();

  const isGoogleOnly = getLoginMethod(profile) === "google";

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-8 sm:py-10">
      <SEO title="Settings | Insanjo" description="Manage your Insanjo account." url="https://insanjo.com/customer/settings" />
      <PageHeader title="Settings" description="Manage your profile, sign-in, referrals and account." />

      {loading ? (
        <div className="flex items-center gap-2 text-sm text-muted">
          <Spinner /> Loading your account…
        </div>
      ) : (
        <div className="space-y-5">
          {loadError && (
            <Notice>
              {loadError}{" "}
              <button type="button" onClick={refresh} className="font-semibold underline">
                Try again
              </button>
            </Notice>
          )}
          <ProfileSection profile={profile} onSaved={syncSession} />
          <SecuritySection profile={profile} onChanged={syncSession} />
          <ReferralSection code={profile?.referralCode} />
          <AppearanceSection />

          <Link
            to="/customer/support"
            className="flex items-center gap-4 rounded-xl border border-line bg-surface p-5 transition-colors hover:border-ink/25 sm:p-6"
          >
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-line text-muted">
              <LifeBuoy size={19} aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-base font-semibold text-ink">Help & support</span>
              <span className="block text-sm text-muted">Make an enquiry or complaint, and track its progress.</span>
            </span>
            <ChevronRight size={18} className="text-muted" aria-hidden="true" />
          </Link>

          <Section id="account" title="Account" description="Sign out, or deactivate or delete your account.">
            <div className="divide-y divide-line">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
                <div>
                  <p className="text-sm font-semibold text-ink">Sign out</p>
                  <p className="text-sm text-muted">Sign out of Insanjo on this browser.</p>
                </div>
                <Button variant="secondary" onClick={signOut}>
                  <LogOut size={15} aria-hidden="true" /> Sign out
                </Button>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 py-4">
                <div>
                  <p className="text-sm font-semibold text-ink">Deactivate account</p>
                  <p className="text-sm text-muted">Temporarily hide your account. You can log back in any time.</p>
                </div>
                <Button variant="danger-outline" onClick={() => setAccountAction("deactivate")}>
                  Deactivate
                </Button>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 pt-4">
                <div>
                  <p className="text-sm font-semibold text-ink">Delete account</p>
                  <p className="text-sm text-muted">Permanently erase your account and all its data.</p>
                </div>
                <Button variant="danger" onClick={() => setAccountAction("delete")}>
                  Delete
                </Button>
              </div>
            </div>
            <p className="mt-4 text-xs text-muted">
              For your security, we’ll confirm your identity first. See our{" "}
              <Link to="/legal/account-deletion" className="text-accent hover:underline">
                account deletion policy
              </Link>
              .
            </p>
          </Section>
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
