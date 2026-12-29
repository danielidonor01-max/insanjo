
import { memo } from "react";
import { NavLink, Outlet } from "react-router-dom";
import {
  ChevronDown,
  Heart,
  LayoutGrid,
  LifeBuoy,
  LogOut,
  Map as MapIcon,
  MapPin,
  Search,
  Settings,
} from "lucide-react";

import Logo from "../Logo";
import { useAuth } from "../../hooks/useAuth";
import useCustomerSignOut from "../../hooks/useCustomerSignOut";
import {
  CustomerLocationProvider,
  useCustomerLocation,
} from "../../context/CustomerLocationContext";
import { Avatar } from "./ui";
import { cn } from "../../utils/cn";

export const displayName = (user) => {
  const fullName = [user?.firstName, user?.lastName]
    .filter(Boolean)
    .join(" ")
    .trim();

  return (
    fullName ||
    user?.fullName ||
    user?.name ||
    user?.username ||
    user?.email ||
    ""
  );
};

const NAV = [
  {
    to: "/customer/home",
    label: "Overview",
    short: "Home",
    icon: LayoutGrid,
  },
  {
    to: "/customer/stores",
    label: "Stores map",
    short: "Stores",
    icon: MapIcon,
  },
  {
    to: "/customer/items",
    label: "Search items",
    short: "Items",
    icon: Search,
  },
  {
    to: "/customer/favorites",
    label: "Favorites",
    short: "Saved",
    icon: Heart,
  },
  {
    to: "/customer/settings",
    label: "Settings",
    short: "More",
    icon: Settings,
  },
];

const SECONDARY = [
  {
    to: "/customer/support",
    label: "Help & support",
    icon: LifeBuoy,
  },
];

/* ─────────────────────────────────────────────
   LOCATION CONTROL
───────────────────────────────────────────── */

const LocationButton = memo(function LocationButton({
  compact = false,
}) {
  const { location, locating, openLocationPicker } =
    useCustomerLocation();

  const label = locating && !location
    ? "Finding you…"
    : location?.label || "Set location";

  if (compact) {
    return (
      <button
        type="button"
        onClick={openLocationPicker}
        aria-label={`Location: ${label}. Change location`}
        className={cn(
          "group flex min-w-0 max-w-[58vw] items-center gap-2",
          "rounded-full bg-surface/90 px-3 py-2",
          "text-xs font-medium text-ink",
          "shadow-[0_2px_12px_rgba(10,30,60,0.05)]",
          "transition-all duration-200",
          "hover:bg-surface active:scale-[0.97]",
        )}
      >
        <MapPin
          size={14}
          className="shrink-0 text-accent"
          aria-hidden="true"
        />

        <span className="truncate">{label}</span>

        <ChevronDown
          size={13}
          className="shrink-0 text-muted transition-transform duration-200 group-hover:translate-y-0.5"
          aria-hidden="true"
        />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={openLocationPicker}
      className={cn(
        "group flex w-full items-center gap-3 rounded-xl p-3",
        "bg-surface transition-all duration-200",
        "hover:bg-ink/[0.035] active:scale-[0.99]",
      )}
    >
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-accent/10 text-accent">
        <MapPin size={18} aria-hidden="true" />
      </span>

      <span className="min-w-0 flex-1 text-left">
        <span className="mb-0.5 block text-[10px] font-semibold uppercase tracking-[0.13em] text-faint">
          Your location
        </span>

        <span className="block truncate text-sm font-semibold text-ink">
          {label}
        </span>
      </span>

      <span className="text-xs font-semibold text-accent transition-transform duration-200 group-hover:translate-x-0.5">
        Change
      </span>
    </button>
  );
});

/* ─────────────────────────────────────────────
   DESKTOP NAVIGATION
───────────────────────────────────────────── */

const SidebarLink = memo(function SidebarLink({
  to,
  label,
  icon: Icon,
}) {
  return (
    <NavLink
      to={to}
      end={to === "/customer/home"}
      className={({ isActive }) =>
        cn(
          "group relative flex items-center gap-3 rounded-xl px-3.5 py-3",
          "text-[13px] transition-all duration-200",
          "before:absolute before:left-0 before:top-1/2",
          "before:h-5 before:w-[3px] before:-translate-y-1/2",
          "before:rounded-full before:bg-accent",
          "before:transition-opacity before:duration-200",
          isActive
            ? "bg-accent/[0.075] font-semibold text-ink before:opacity-100"
            : [
                "font-medium text-muted before:opacity-0",
                "hover:bg-ink/[0.035] hover:text-ink",
              ],
        )
      }
    >
      {({ isActive }) => (
        <>
          <span
            className={cn(
              "grid h-8 w-8 shrink-0 place-items-center rounded-lg",
              "transition-all duration-200",
              isActive
                ? "bg-accent/10 text-accent"
                : "text-muted group-hover:bg-ink/[0.045] group-hover:text-ink",
            )}
          >
            <Icon size={18} strokeWidth={isActive ? 2.2 : 1.8} />
          </span>

          <span>{label}</span>
        </>
      )}
    </NavLink>
  );
});

/* ─────────────────────────────────────────────
   MOBILE NAVIGATION
───────────────────────────────────────────── */

const MobileNavItem = memo(function MobileNavItem({
  to,
  short,
  icon: Icon,
}) {
  return (
    <NavLink
      to={to}
      end={to === "/customer/home"}
      className={({ isActive }) =>
        cn(
          "group relative flex min-w-0 flex-col items-center justify-center gap-1",
          "py-2 text-[10px] font-medium transition-colors duration-200",
          isActive ? "text-accent" : "text-muted hover:text-ink",
        )
      }
    >
      {({ isActive }) => (
        <>
          <span
            className={cn(
              "grid h-8 min-w-12 place-items-center rounded-full",
              "transition-all duration-200",
              isActive
                ? "bg-accent/10"
                : "bg-transparent group-active:scale-90",
            )}
          >
            <Icon
              size={20}
              strokeWidth={isActive ? 2.3 : 1.8}
              aria-hidden="true"
            />
          </span>

          <span className={isActive ? "font-semibold" : ""}>
            {short}
          </span>
        </>
      )}
    </NavLink>
  );
});

/* ─────────────────────────────────────────────
   LAYOUT
───────────────────────────────────────────── */

function LayoutShell() {
  const { user } = useAuth();
  const signOut = useCustomerSignOut();

  const name = displayName(user);

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-canvas text-ink lg:flex-row">

      {/* DESKTOP SIDEBAR */}
      <aside
        className={cn(
          "hidden w-65 shrink-0 flex-col lg:flex",
          " bg-surface",
          "xl:w-69",
        )}
      >
        {/* Brand */}
        <div className="flex h-[76px] shrink-0 items-center px-6">
          <Logo height={25} />
        </div>

        {/* Navigation */}
        <div className="flex-1 overflow-y-auto px-3 pb-4">
          <p className="mb-3 px-3.5 pt-4 text-[10px] font-bold  text-faint">
            Discover
          </p>

          <nav aria-label="Customer navigation" className="flex flex-col gap-1">
            {NAV.map((item) => (
              <SidebarLink key={item.to} {...item} />
            ))}
          </nav>

          <div className="mx-3 my-5 h-px bg-line/70" />

          <p className="mb-3 px-3.5 text-[10px] font-bold  text-faint">
            Assistance
          </p>

          <nav aria-label="Customer assistance" className="flex flex-col gap-1">
            {SECONDARY.map((item) => (
              <SidebarLink key={item.to} {...item} />
            ))}
          </nav>
        </div>

        {/* Sidebar footer */}
        <div className="shrink-0 space-y-3 p-3">
          <LocationButton />

          <div className="flex items-center gap-3 rounded-xl bg-surface p-2.5">
            <Avatar
              name={name}
              src={user?.profileImage}
              size={36}
            />

            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-semibold text-ink">
                {name || "Customer"}
              </p>

              {user?.email && (
                <p className="truncate text-[11px] text-muted">
                  {user.email}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => signOut()}
              aria-label="Sign out"
              title="Sign out"
              className={cn(
                "grid h-9 w-9 shrink-0 place-items-center rounded-lg",
                "text-muted transition-all duration-200",
                "hover:bg-red-500/10 hover:text-red-500",
                "active:scale-90",
              )}
            >
              <LogOut size={17} />
            </button>
          </div>
        </div>
      </aside>

      {/* MOBILE / TABLET HEADER */}
      <header
        className={cn(
          "flex shrink-0 items-center justify-between gap-3",
          "border-b border-line/60 bg-canvas/90 px-4",
          "pt-[env(safe-area-inset-top)]",
          "backdrop-blur-xl lg:hidden",
          "min-h-14",
        )}
      >
        <Logo height={23} />
        <LocationButton compact />
      </header>

      {/* PAGE CONTENT */}
      <main
        id="customer-main"
        className={cn(
          "min-h-0 min-w-0 flex-1 overflow-y-auto",
          "overscroll-y-contain",
        )}
      >
        <Outlet />
      </main>

      {/* MOBILE BOTTOM NAVIGATION */}
      <nav
        aria-label="Customer navigation"
        className={cn(
          "z-30 grid shrink-0 grid-cols-5 lg:hidden",
          "border-t border-line/60",
          "bg-canvas/95 px-1 pt-1",
          "pb-[max(0.4rem,env(safe-area-inset-bottom))]",
          "backdrop-blur-2xl",
        )}
      >
        {NAV.map((item) => (
          <MobileNavItem key={item.to} {...item} />
        ))}
      </nav>
    </div>
  );
}

/** Signed-in customer area. Wrap in <ProtectedRoute role="customer">. */
export default function CustomerLayout() {
  return (
    <CustomerLocationProvider>
      <LayoutShell />
    </CustomerLocationProvider>
  );
}
