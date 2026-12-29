
import { useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Bell, Moon, Sun } from "lucide-react";

import { useTheme } from "../../../hooks/useTheme";

import { useAuthContext } from "../../../context/AuthContext";
import useVendorDashboard from "../../../hooks/vendor/useVendorDashboard";
import Avatar from "../../auth/ui/Avatar";

function getGreeting() {
  const hour = new Date().getHours();

  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";

  return "Good evening";
}

function getUserId(user) {

  return user?.userId ?? user?._id ?? user?.id ?? user?.user_id;
}

function getNotificationCount(notifications) {
  if (typeof notifications === "number") return notifications;

  if (Array.isArray(notifications)) {
    return notifications.filter(
      (notification) =>
        notification?.isRead === false ||
        notification?.read === false
    ).length;
  }

  if (notifications && typeof notifications === "object") {
    return (
      notifications.unreadCount ??
      notifications.unread ??
      notifications.count ??
      0
    );
  }

  return 0;
}

export default function DashboardHeader({
  title,
  subtitle,
  showGreeting = true,
  showBackButton = false,
  onBack,
  backTo,
  showNotifications = true,
  showAvatar = true,
  actions,
  className = "",
}) {
  const navigate = useNavigate();
  const { user } = useAuthContext();

  const userId = getUserId(user);

  const { dashboard } = useVendorDashboard(userId);
  const { isDark, toggleTheme } = useTheme();


  const themeButton = (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={`Switch to ${isDark ? "light" : "dark"} mode`}
      className="group grid h-10 w-10 shrink-0 place-items-center rounded-full border border-line/80 bg-surface/70 text-muted transition-all duration-300 hover:border-accent/30 hover:bg-accent-soft hover:text-ink"
    >
      {isDark ? (
        <Sun size={17} className="transition-transform duration-300 group-hover:rotate-45" />
      ) : (
        <Moon size={17} className="transition-transform duration-300 group-hover:-rotate-12" />
      )}
    </button>
  );



  const profile = useMemo(
    () => ({
      ...user,
      ...dashboard?.profile,
      ...dashboard?.business,
    }),
    [user, dashboard?.profile, dashboard?.business]
  );



  const firstName = profile?.firstName || user?.firstName || "User";
  const fullName = profile?.fullName || firstName;



  const notificationCount = getNotificationCount(
    dashboard?.notifications
  );

  const handleBack = () => {
    if (onBack) {
      onBack();
      return;
    }

    if (backTo) {
      navigate(backTo);
      return;
    }

    navigate(-1);
  };

  const heading = title || (
    showGreeting ? `${getGreeting()}, ${firstName}!` : firstName
  );

  const description = subtitle ?? (
    showGreeting ? "Vendor workspace" : ""
  );

  return (
    <header
      className={`sticky top-0 z-30 border-b border-line bg-surface/40 backdrop-blur-xl ${className}`}
    >
      <div className="mx-auto flex h-18 max-w-360 items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">

        <div className="flex min-w-0 items-center gap-3">
          {showBackButton && (
            <button
              type="button"
              onClick={handleBack}
              aria-label="Go back"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line bg-surface text-muted transition-colors hover:bg-surface-hover hover:text-ink"
            >
              <ArrowLeft size={19} />
            </button>
          )}

          <div className="min-w-0">
            <p className="truncate font-semibold tracking-tight text-ink">
              {heading}
            </p>

            {description && (
              <p className="truncate text-[11px] text-muted">
                {description}
              </p>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-3">

          {actions}

          {themeButton}

          {showNotifications && (
            <Link
              to="/vendor/notifications"
              aria-label="Notifications"
              className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-surface text-muted transition-colors hover:bg-surface-hover hover:text-ink"
            >
              <Bell size={19} />

              {notificationCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-400 px-1 text-[10px] font-semibold text-white">
                  {notificationCount > 99 ? "99+" : notificationCount}
                </span>
              )}
            </Link>
          )}



          {showAvatar && (
            <Avatar
              size={40}
              source={profile?.businessProfile?.businessProfileImage}
              initials={fullName}
            />
          )}
        </div>
      </div>
    </header>
  );
}
