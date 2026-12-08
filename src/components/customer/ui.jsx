import { useId } from "react";
import * as RadixDialog from "@radix-ui/react-dialog";
import { AlertCircle, CheckCircle2, Loader2, X } from "lucide-react";
import { cn } from "../../utils/cn";

/* Small UI kit for the customer dashboard, on the site's light/dark tokens
   (canvas / surface / ink / muted / line / accent). */

export function Spinner({ size = 16, className }) {
  return <Loader2 size={size} className={cn("animate-spin", className)} aria-hidden="true" />;
}

const BUTTON_VARIANTS = {
  primary: "bg-accent text-white hover:bg-accent-ink",
  secondary: "border border-line bg-surface text-ink hover:border-accent/60 hover:text-accent",
  danger: "bg-red-600 text-white hover:bg-red-700",
  "danger-outline": "border border-red-500/40 text-red-600 hover:bg-red-500/10 dark:text-red-400",
  ghost: "text-muted hover:bg-accent-soft hover:text-ink",
};

export function Button({ variant = "primary", loading = false, disabled, className, children, type = "button", ...props }) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        "relative inline-flex h-10 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold transition-colors",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-55",
        BUTTON_VARIANTS[variant],
        className,
      )}
      {...props}
    >
      <span className={cn("inline-flex items-center gap-2", loading && "invisible")}>{children}</span>
      {loading && (
        <span className="absolute inset-0 grid place-items-center">
          <Spinner />
        </span>
      )}
    </button>
  );
}

export const inputClass = (hasError) =>
  cn(
    "h-11 w-full rounded-lg border bg-surface px-3.5 text-sm text-ink outline-none transition-colors placeholder:text-faint",
    "focus:border-accent focus:ring-2 focus:ring-accent/20 disabled:opacity-60",
    hasError ? "border-red-500" : "border-line",
  );

/** Labelled input / textarea with an inline error. Pass `as="textarea"` for multi-line. */
export function Field({ label, error, hint, as = "input", className, id, ...props }) {
  const autoId = useId();
  const fieldId = id || autoId;
  const Tag = as;
  return (
    <div className={className}>
      <label htmlFor={fieldId} className="mb-1.5 block text-sm font-medium text-ink">
        {label}
      </label>
      <Tag
        id={fieldId}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${fieldId}-error` : undefined}
        className={cn(inputClass(Boolean(error)), as === "textarea" && "h-auto min-h-32 py-3 leading-relaxed")}
        {...props}
      />
      {error ? (
        <p id={`${fieldId}-error`} className="mt-1.5 text-xs text-red-600 dark:text-red-400">
          {error}
        </p>
      ) : (
        hint && <p className="mt-1.5 text-xs text-muted">{hint}</p>
      )}
    </div>
  );
}

/** Inline success / error message, announced to screen readers. */
export function Notice({ tone = "error", children, className }) {
  if (!children) return null;
  const success = tone === "success";
  const Icon = success ? CheckCircle2 : AlertCircle;
  return (
    <div
      role={success ? "status" : "alert"}
      className={cn(
        "flex items-start gap-2.5 rounded-lg border px-3.5 py-3 text-sm",
        success
          ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
          : "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300",
        className,
      )}
    >
      <Icon size={17} className="mt-px shrink-0" aria-hidden="true" />
      <div className="min-w-0">{children}</div>
    </div>
  );
}

/* Original / <customer currency> price switch (Android: "Original" | "NGN") */
export function PriceToggle({ showConverted, onChange, currency }) {
  const option = (active, label, onClick, aria) => (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      aria-label={aria}
      className={cn(
        "rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
        active ? "bg-accent text-white" : "text-muted hover:text-ink",
      )}
    >
      {label}
    </button>
  );
  return (
    <div className="flex shrink-0 items-center gap-0.5 rounded-lg border border-line p-0.5">
      {option(!showConverted, "Original", () => onChange(false), "Show original prices")}
      {option(showConverted, currency, () => onChange(true), `Show prices in ${currency}`)}
    </div>
  );
}

/** A titled card section on a dashboard page. */
export function Section({ id, title, description, action, children, className }) {
  return (
    <section id={id} aria-labelledby={id ? `${id}-title` : undefined} className={cn("rounded-xl border border-line bg-surface p-5 sm:p-6", className)}>
      {(title || action) && (
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            {title && (
              <h2 id={id ? `${id}-title` : undefined} className="text-base font-semibold text-ink">
                {title}
              </h2>
            )}
            {description && <p className="mt-1 text-sm text-muted">{description}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

/** Page title block used at the top of each dashboard page. */
export function PageHeader({ title, description, action }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4 sm:mb-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-[28px]">{title}</h1>
        {description && <p className="mt-1.5 text-sm text-muted sm:text-[15px]">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, body, action }) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-dashed border-line px-6 py-12 text-center">
      {Icon && (
        <span className="grid h-11 w-11 place-items-center rounded-lg border border-line text-muted">
          <Icon size={20} aria-hidden="true" />
        </span>
      )}
      <p className="mt-4 text-sm font-semibold text-ink">{title}</p>
      {body && <p className="mt-1 max-w-sm text-sm text-muted">{body}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function initialsOf(name) {
  return (
    String(name || "")
      .split(/[\s@._-]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join("") || "IN"
  );
}

export function Avatar({ name, src, size = 40, className }) {
  return src ? (
    <img src={src} alt="" width={size} height={size} className={cn("shrink-0 rounded-full object-cover", className)} style={{ width: size, height: size }} />
  ) : (
    <span
      aria-hidden="true"
      className={cn("grid shrink-0 place-items-center rounded-full bg-ink font-semibold text-canvas", className)}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.36) }}
    >
      {initialsOf(name)}
    </span>
  );
}

/* Google Places suggestions are attached to <body>, outside the dialog. */
const isPlacesSuggestion = (event) => Boolean(event.target?.closest?.(".pac-container"));

/** Accessible modal (focus trap, Escape, scroll lock) built on Radix Dialog. */
export function Modal({ open, onClose, title, description, children, size = "md", dismissible = true }) {
  return (
    <RadixDialog.Root open={open} onOpenChange={(next) => !next && dismissible && onClose?.()}>
      <RadixDialog.Portal>
        <RadixDialog.Overlay className="fixed inset-0 z-50 bg-ink/50 backdrop-blur-sm" />
        <RadixDialog.Content
          onPointerDownOutside={(e) => (isPlacesSuggestion(e) || !dismissible) && e.preventDefault()}
          onInteractOutside={(e) => (isPlacesSuggestion(e) || !dismissible) && e.preventDefault()}
          onEscapeKeyDown={(e) => !dismissible && e.preventDefault()}
          className={cn(
            "fixed inset-x-0 bottom-0 z-50 max-h-[92dvh] overflow-y-auto rounded-t-2xl border border-line bg-surface p-5 shadow-xl outline-none",
            "sm:inset-x-auto sm:bottom-auto sm:left-1/2 sm:top-1/2 sm:w-full sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-xl sm:p-6",
            size === "sm" ? "sm:max-w-sm" : size === "lg" ? "sm:max-w-xl" : "sm:max-w-md",
          )}
        >
          <div className="mb-5 flex items-start justify-between gap-4">
            <div>
              <RadixDialog.Title className="text-lg font-semibold text-ink">{title}</RadixDialog.Title>
              {description ? (
                <RadixDialog.Description className="mt-1 text-sm text-muted">{description}</RadixDialog.Description>
              ) : (
                <RadixDialog.Description className="sr-only">{title}</RadixDialog.Description>
              )}
            </div>
            {dismissible && (
              <RadixDialog.Close
                aria-label="Close"
                className="-mr-1 -mt-1 grid h-9 w-9 shrink-0 place-items-center rounded-lg text-muted transition-colors hover:bg-line hover:text-ink"
              >
                <X size={18} />
              </RadixDialog.Close>
            )}
          </div>
          {children}
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}
