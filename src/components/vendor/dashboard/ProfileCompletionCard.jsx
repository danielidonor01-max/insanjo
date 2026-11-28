import { Link } from "react-router-dom";
import { ArrowRight, Store } from "lucide-react";

export default function ProfileCompletionCard({ percentage }) {
  if (percentage === null || percentage === undefined || percentage >= 100) {
    return null;
  }

  return (
    <section className="mb-8 rounded-2xl border border-line bg-surface p-5 sm:p-6">
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
            <Store size={20} />
          </div>

          <div>
            <h2 className="font-semibold text-ink">
              Complete your business profile
            </h2>

            <p className="mt-1 max-w-xl text-sm leading-6 text-muted">
              Add the remaining business information to help customers
              discover and trust your store.
            </p>
          </div>
        </div>

        <div className="w-full sm:max-w-55">
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="text-muted">Profile completion</span>

            <span className="font-semibold text-ink">
              {percentage}%
            </span>
          </div>

          <div className="h-2 overflow-hidden rounded-full bg-accent-soft">
            <div
              className="h-full rounded-full bg-accent transition-all duration-500"
              style={{ width: `${percentage}%` }}
            />
          </div>

          <Link
            to="/vendor/business-profile"
            className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-accent hover:underline"
          >
            Complete profile <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    </section>
  );
}