
import {
  CheckCircle2,
  Circle,
  ArrowRight,
  Store,
} from "lucide-react";

import {
  BUSINESS_PROFILE_LABELS,
  getMissingProfileFields,
  getProfileCompletion,
} from "../../../utils/vendor/businessProfile";

export default function BusinessProfileAside({
  businessProfile,
  onCompleteProfile,
}) {
  const completion = getProfileCompletion(businessProfile);
  const missingFields = getMissingProfileFields(businessProfile);
  const complete = completion === 100;

  const circumference = 2 * Math.PI * 38;
  const progress = (completion / 100) * circumference;

  return (
    <aside className="self-start lg:sticky lg:top-6">
      <section className="rounded-2xl border border-line bg-surface p-5">
        <div className="flex items-center gap-2">
          <div className="flex size-8 items-center justify-center rounded-lg bg-canvas">
            <Store size={16} className="text-muted" />
          </div>

          <div>
            <h2 className="text-sm font-semibold text-ink">
              Business profile
            </h2>
            <p className="text-xs text-muted">
              Your business information
            </p>
          </div>
        </div>

        <div className="my-6 flex flex-col items-center">
          <div className="relative size-28">
            <svg
              viewBox="0 0 100 100"
              className="size-full -rotate-90"
              role="img"
              aria-label={`Business profile ${completion}% complete`}
            >
              <circle
                cx="50"
                cy="50"
                r="38"
                fill="none"
                stroke="currentColor"
                strokeWidth="8"
                className="text-line"
              />

              <circle
                cx="50"
                cy="50"
                r="38"
                fill="none"
                stroke="currentColor"
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={`${progress} ${circumference}`}
                className="text-accent transition-all duration-500"
              />
            </svg>

            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-semibold tracking-tight text-ink tabular-nums">
                {completion}%
              </span>
              <span className="text-[10px] text-muted">
                Completed
              </span>
            </div>
          </div>

          <p className="mt-3 text-sm font-medium text-ink">
            {complete ? "Profile complete" : "Complete your profile"}
          </p>

          <p className="mt-1 text-xs text-muted">
            {complete
              ? "Your business information is up to date."
              : `${missingFields.length} ${
                  missingFields.length === 1 ? "detail" : "details"
                } remaining`}
          </p>
        </div>

        <div className="border-t border-line pt-4">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-medium text-ink">
              Profile checklist
            </span>

            <span className="text-xs text-muted tabular-nums">
              {6 - missingFields.length}/6
            </span>
          </div>

          <div className="space-y-3">
            {Object.entries(BUSINESS_PROFILE_LABELS).map(
              ([field, label]) => {
                const isCompleted = !missingFields.includes(field);

                return (
                  <div
                    key={field}
                    className="flex items-center gap-2"
                  >
                    {isCompleted ? (
                      <CheckCircle2
                        size={15}
                        className="shrink-0 text-accent"
                      />
                    ) : (
                      <Circle
                        size={15}
                        className="shrink-0 text-muted"
                      />
                    )}

                    <span
                      className={`text-xs ${
                        isCompleted
                          ? "text-muted"
                          : "text-ink"
                      }`}
                    >
                      {label}
                    </span>
                  </div>
                );
              },
            )}
          </div>
        </div>

        {!complete && onCompleteProfile && (
          <button
            type="button"
            onClick={onCompleteProfile}
            className="mt-5 flex w-full items-center justify-between rounded-lg bg-accent px-3.5 py-2.5 text-xs font-medium text-white transition-opacity hover:opacity-90"
          >
            Complete profile
            <ArrowRight size={15} />
          </button>
        )}
      </section>
    </aside>
  );
}
