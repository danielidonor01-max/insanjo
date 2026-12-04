import { Link } from "react-router-dom";
import { Bell, Store } from "lucide-react";
import { InsanjoMark } from "../../Logo";

export default function DashboardHeader({
  firstName = "User",
  notificationCount = 0,
}) {
    function getGreeting() {
  const hour = new Date().getHours();

  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";

  return "Good evening";
}
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-canvas/90 backdrop-blur-xl">
      <div className="mx-auto flex h-18 max-w-360 items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link to="/vendor/dashboard" className="flex items-center gap-3">
         
           
         

          <div>
            <p className="font-semibold tracking-tight text-ink">
              {getGreeting()}, {firstName}!
            </p>
            <p className="text-[11px] text-muted">
              Vendor workspace
            </p>
          </div>
        </Link>

        <div className="flex items-center gap-3">
          <Link
            to="/vendor/notifications"
            aria-label="Notifications"
            className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-surface text-muted transition-colors hover:text-ink"
          >
            <Bell size={19} />

            {notificationCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-semibold text-white">
                {notificationCount > 99 ? "99+" : notificationCount}
              </span>
            )}
          </Link>

          <div className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-accent-soft text-sm font-semibold text-accent">
            {firstName.slice(0, 1).toUpperCase()}
          </div>
        </div>
      </div>
    </header>
  );
}