import { useCallback, useEffect, useMemo, useState } from "react";
import { HelpCircle, Inbox, MessageSquareWarning, RefreshCw, Search } from "lucide-react";
import SEO from "../../components/SEO";
import { Button, EmptyState, Field, Notice, PageHeader, Section, Spinner, inputClass } from "../../components/customer/ui";
import { fetchSupportMessages, submitSupportMessage } from "../../services/customerAccount";
import { cn } from "../../utils/cn";

/* Android: ChooseSupport → Support (enquiry | complaint) and TrackSupport. */

const TYPES = {
  enquiry: {
    label: "Make an enquiry",
    icon: HelpCircle,
    description:
      "Have a question or need clarification? Send us your enquiry and our support team will respond as soon as possible.",
    messageLabel: "Your enquiry",
    placeholder: "Type your enquiry here…",
  },
  complaint: {
    label: "Make a complaint",
    icon: MessageSquareWarning,
    description:
      "Use this form to submit a complaint or concern. Please provide clear details so we can review and resolve the issue effectively.",
    messageLabel: "Your complaint",
    placeholder: "Describe your complaint…",
  },
};

const STATUS_FILTERS = ["all", "open", "pending", "resolved"];
const STATUS_STYLE = {
  open: "bg-accent-soft text-accent",
  pending: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  resolved: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
};

function relativeTime(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const seconds = Math.round((Date.now() - date.getTime()) / 1000);
  const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });
  const steps = [
    [60, "second"],
    [60, "minute"],
    [24, "hour"],
    [7, "day"],
    [4.35, "week"],
    [12, "month"],
    [Infinity, "year"],
  ];
  let amount = seconds;
  for (const [size, unit] of steps) {
    if (Math.abs(amount) < size) return rtf.format(-Math.round(amount), unit);
    amount /= size;
  }
  return "";
}

function NewRequest({ onSubmitted }) {
  const [type, setType] = useState("enquiry");
  const [values, setValues] = useState({ subject: "", message: "" });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState({ tone: "", text: "" });
  const copy = TYPES[type];

  const submit = async (e) => {
    e.preventDefault();
    const nextErrors = {
      subject: values.subject.trim() ? "" : "Please enter a subject.",
      message: values.message.trim() ? "" : "Please enter your message.",
    };
    setErrors(nextErrors);
    if (nextErrors.subject || nextErrors.message) return;
    setSubmitting(true);
    setResult({ tone: "", text: "" });
    try {
      await submitSupportMessage({ type, subject: values.subject.trim(), message: values.message.trim() });
      setValues({ subject: "", message: "" });
      setResult({ tone: "success", text: "Your message has been sent. We’ll get back to you shortly." });
      onSubmitted?.();
    } catch (err) {
      setResult({ tone: "error", text: err.userMessage });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Section>
      <div role="radiogroup" aria-label="Request type" className="grid gap-2 sm:grid-cols-2">
        {Object.entries(TYPES).map(([id, t]) => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={type === id}
            onClick={() => setType(id)}
            className={cn(
              "flex items-center gap-3 rounded-lg border p-3.5 text-left text-sm font-semibold transition-colors",
              type === id ? "border-accent bg-accent-soft text-accent" : "border-line text-ink hover:border-accent/50",
            )}
          >
            <t.icon size={18} aria-hidden="true" />
            {t.label}
          </button>
        ))}
      </div>
      <p className="mt-4 text-sm text-muted">{copy.description}</p>

      <form onSubmit={submit} noValidate className="mt-5 space-y-4">
        <Field
          label="Subject"
          value={values.subject}
          onChange={(e) => setValues((v) => ({ ...v, subject: e.target.value }))}
          error={errors.subject}
          placeholder="Enter subject…"
          maxLength={150}
        />
        <Field
          as="textarea"
          label={copy.messageLabel}
          value={values.message}
          onChange={(e) => setValues((v) => ({ ...v, message: e.target.value }))}
          error={errors.message}
          placeholder={copy.placeholder}
          rows={6}
        />
        <Notice tone={result.tone || "error"}>{result.text}</Notice>
        <Button type="submit" loading={submitting}>
          Submit
        </Button>
      </form>
    </Section>
  );
}

function MyRequests({ reloadKey }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("all");
  const [query, setQuery] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setItems(await fetchSupportMessages());
    } catch (err) {
      setError(err.userMessage);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load, reloadKey]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items
      .filter((item) => status === "all" || String(item.status).toLowerCase() === status)
      .filter(
        (item) =>
          !q || String(item.subject || "").toLowerCase().includes(q) || String(item.message || "").toLowerCase().includes(q),
      );
  }, [items, status, query]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search your requests…"
            aria-label="Search your requests"
            className={cn(inputClass(false), "pl-10")}
          />
        </div>
        <div className="flex gap-1 overflow-x-auto" role="group" aria-label="Filter by status">
          {STATUS_FILTERS.map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={status === s}
              onClick={() => setStatus(s)}
              className={cn(
                "rounded-full px-3.5 py-2 text-xs font-semibold capitalize transition-colors",
                status === s ? "bg-accent text-white" : "border border-line text-muted hover:text-ink",
              )}
            >
              {s}
            </button>
          ))}
          <button
            type="button"
            onClick={load}
            aria-label="Refresh"
            title="Refresh"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-line text-muted hover:text-ink"
          >
            <RefreshCw size={14} />
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center gap-2 py-8 text-sm text-muted">
          <Spinner /> Loading your requests…
        </div>
      ) : error ? (
        <Notice>
          {error}{" "}
          <button type="button" onClick={load} className="font-semibold underline">
            Try again
          </button>
        </Notice>
      ) : visible.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title={items.length ? "No requests match" : "No requests yet"}
          body={items.length ? "Try another search or status." : "Enquiries and complaints you send will appear here."}
        />
      ) : (
        <ul className="space-y-3">
          {visible.map((item, i) => {
            const s = String(item.status || "open").toLowerCase();
            return (
              <li key={item.id ?? i} className="rounded-xl border border-line bg-surface p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-ink">{item.subject || "No subject"}</p>
                    <p className="text-xs text-muted">
                      {item.type === "complaint" ? "Complaint" : "Enquiry"}
                      {relativeTime(item.created_at || item.createdAt) && ` · ${relativeTime(item.created_at || item.createdAt)}`}
                    </p>
                  </div>
                  <span className={cn("rounded-full px-2.5 py-1 text-xs font-semibold capitalize", STATUS_STYLE[s] || STATUS_STYLE.open)}>
                    {s}
                  </span>
                </div>
                {item.message && <p className="mt-3 whitespace-pre-line text-sm text-ink">{item.message}</p>}
                {item.admin_reply && (
                  <div className="mt-3 rounded-xl bg-accent-soft p-3">
                    <p className="text-xs font-semibold text-accent">Reply from Insanjo support</p>
                    <p className="mt-1 whitespace-pre-line text-sm text-ink">{item.admin_reply}</p>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export default function Support() {
  const [tab, setTab] = useState("new");
  const [reloadKey, setReloadKey] = useState(0);
  const tabs = [
    { id: "new", label: "New request" },
    { id: "track", label: "My requests" },
  ];

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-8 sm:py-10">
      <SEO title="Help & support | Insanjo" description="Contact Insanjo support." url="https://insanjo.com/customer/support" />
      <PageHeader title="Help & support" description="Make an enquiry or complaint, or track one you’ve sent." />

      <div role="tablist" aria-label="Support" className="mb-6 flex gap-1 border-b border-line">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`support-tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls={`support-panel-${t.id}`}
            onClick={() => setTab(t.id)}
            className={cn(
              "-mb-px border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors",
              tab === t.id ? "border-accent text-accent" : "border-transparent text-muted hover:text-ink",
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div role="tabpanel" id={`support-panel-${tab}`} aria-labelledby={`support-tab-${tab}`}>
        {tab === "new" ? <NewRequest onSubmitted={() => setReloadKey((k) => k + 1)} /> : <MyRequests reloadKey={reloadKey} />}
      </div>
    </div>
  );
}
