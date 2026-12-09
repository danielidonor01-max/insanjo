
import { useCallback, useEffect, useState } from "react";
import { Bell, BellRing, LoaderCircle, Volume2, Vibrate } from "lucide-react";
import api from "../../services/webApi";
import { useAuthContext } from "../../context/AuthContext";

const DEFAULT_PREFERENCES = {
  push_notifications_enabled: true,
  low_stock_threshold: 5,
};

const STORAGE_KEYS = {
  SOUND: "pref_sound_enabled",
  VIBRATION: "pref_vibration_enabled",
};

function readLocalPreference(key) {
  try {
    const value = localStorage.getItem(key);
    return value !== null ? JSON.parse(value) : true;
  } catch {
    return true;
  }
}

function ToggleRow({
  icon: Icon,
  title,
  description,
  checked,
  onChange,
  disabled = false,
}) {
  return (
    <div className="flex items-center justify-between gap-5 py-5">
      <div className="flex min-w-0 items-start gap-3">
        <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface-hover text-muted">
          <Icon size={19} strokeWidth={1.8} />
        </div>

        <div className="min-w-0">
          <h3 className="text-sm font-medium text-ink">{title}</h3>
          <p className="mt-1 text-sm leading-5 text-muted">{description}</p>
        </div>
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={title}
        disabled={disabled}
        onClick={onChange}
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-accent focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${
          checked ? "bg-accent" : "bg-line"
        }`}
      >
        <span
          className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
            checked ? "translate-x-5" : "translate-x-0"
          }`}
        />
      </button>
    </div>
  );
}

export default function Notifications() {
  const { user } = useAuthContext();
  const userId = user?.id;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saveMessage, setSaveMessage] = useState("");

  const [preferences, setPreferences] = useState(DEFAULT_PREFERENCES);
  const [localPrefs, setLocalPrefs] = useState({
    soundEnabled: true,
    vibrationEnabled: true,
  });

  useEffect(() => {
    setLocalPrefs({
      soundEnabled: readLocalPreference(STORAGE_KEYS.SOUND),
      vibrationEnabled: readLocalPreference(STORAGE_KEYS.VIBRATION),
    });
  }, []);

  const loadPreferences = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await api.get(
        `/notifications/preferences/${userId}`
      );

      if (response?.data) {
        setPreferences({
          push_notifications_enabled: !!response.data.push_notifications_enabled,
          low_stock_threshold:
            Number(response.data.low_stock_threshold) || 5,
        });
      }
    } catch (err) {
      console.error("Failed to load notification preferences:", err);
      setError("Failed to load notification settings. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    loadPreferences();
  }, [loadPreferences]);

  const savePushPreference = async (value) => {
    if (!userId || saving) return;

    const previous = preferences;

    setPreferences((current) => ({
      ...current,
      push_notifications_enabled: value,
    }));

    setSaving(true);
    setError("");
    setSaveMessage("");

    try {
      const response = await api.put(
        `/notifications/preferences/${userId}`,
        {
          push_notifications_enabled: value ? 1 : 0,
          low_stock_threshold:
            Number(preferences.low_stock_threshold) || 5,
        }
      );

      if (!response?.data?.success) {
        throw new Error("Save failed");
      }

      setSaveMessage("Notification preference saved.");
    } catch (err) {
      console.error("Failed to save notification preference:", err);
      setPreferences(previous);
      setError("Failed to save notification preference. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const toggleLocalPreference = (key) => {
    const storageKey =
      key === "soundEnabled"
        ? STORAGE_KEYS.SOUND
        : STORAGE_KEYS.VIBRATION;

    const updatedValue = !localPrefs[key];

    setLocalPrefs((current) => ({
      ...current,
      [key]: updatedValue,
    }));

    try {
      localStorage.setItem(storageKey, JSON.stringify(updatedValue));
    } catch (err) {
      console.error("Failed to save local notification preference:", err);
      setLocalPrefs((current) => ({
        ...current,
        [key]: !updatedValue,
      }));
      setError("Unable to save this preference on your device.");
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <LoaderCircle className="animate-spin text-accent" size={28} />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full bg-surface min-h-dvh px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-8">
        <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-accent-soft text-accent">
          <BellRing size={21} />
        </div>

        <h1 className="text-xl font-semibold tracking-tight text-ink">
          Notification settings
        </h1>

        <p className="mt-1 text-sm text-muted">
          Manage how Insanjo keeps you informed about activity and updates.
        </p>
      </div>

      {error && (
        <div className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-red-500/20 bg-red-500/5 px-4 py-3">
          <p className="text-sm text-red-500">{error}</p>
          <button
            type="button"
            onClick={loadPreferences}
            className="shrink-0 text-sm font-medium text-red-500 hover:underline"
          >
            Retry
          </button>
        </div>
      )}

      {saveMessage && !error && (
        <p className="mb-5 text-sm text-green-600">{saveMessage}</p>
      )}

      <section className="overflow-hidden rounded-2xl border border-line bg-surface">
        <div className="border-b border-line px-5 py-4 sm:px-6">
          <h2 className="text-sm font-semibold text-ink">
            Push notifications
          </h2>
          <p className="mt-1 text-xs text-muted">
            Control notifications sent to your account.
          </p>
        </div>

        <div className="divide-y divide-line px-5 sm:px-6">
          <ToggleRow
            icon={Bell}
            title="Enable Push Notifications"
            description="Receive notifications about relevant activity and updates."
            checked={preferences.push_notifications_enabled}
            onChange={() =>
              savePushPreference(!preferences.push_notifications_enabled)
            }
            disabled={saving}
          />
        </div>
      </section>

      <section className="mt-5 overflow-hidden rounded-2xl border border-line bg-surface">
        <div className="border-b border-line px-5 py-4 sm:px-6">
          <h2 className="text-sm font-semibold text-ink">
            In-app notification preferences
          </h2>
          <p className="mt-1 text-xs text-muted">
            Customize how notifications behave on this device.
          </p>
        </div>

        <div className="divide-y divide-line px-5 sm:px-6">
          <ToggleRow
            icon={Volume2}
            title="In-app Notification Sound"
            description="Play a sound when you receive notifications."
            checked={localPrefs.soundEnabled}
            onChange={() => toggleLocalPreference("soundEnabled")}
          />

          <ToggleRow
            icon={Vibrate}
            title="In-app Notification Vibration"
            description="Vibrate your device when notifications arrive."
            checked={localPrefs.vibrationEnabled}
            onChange={() => toggleLocalPreference("vibrationEnabled")}
          />
        </div>
      </section>

      {saving && (
        <div className="mt-4 flex items-center gap-2 text-xs text-muted">
          <LoaderCircle size={14} className="animate-spin" />
          Saving notification preferences...
        </div>
      )}

      <p className="mt-5 text-xs leading-5 text-muted">
        Sound and vibration preferences are saved locally in this browser.
        Push notification preferences are saved to your Insanjo account.
      </p>
    </div>
  );
}
