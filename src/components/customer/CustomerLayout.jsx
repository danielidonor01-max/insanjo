import { NavLink, Outlet } from "react-router-dom";
import { ChevronDown, Heart, LayoutGrid, LifeBuoy, LogOut, Map as MapIcon, MapPin, Search, Settings } from "lucide-react";
import Logo from "../Logo";
import { useAuth } from "../../hooks/useAuth";
import useCustomerSignOut from "../../hooks/useCustomerSignOut";
import { CustomerLocationProvider, useCustomerLocation } from "../../context/CustomerLocationContext";
import { Avatar } from "./ui";
import { cn } from "../../utils/cn";

export const displayName = (user) => {
  const full = [user?.firstName, user?.lastName].filter(Boolean).join(" ").trim();
  return full || user?.fullName || user?.name || user?.username || user?.email || "";
};

/* Android customer tabs: Home · Search (store map) · Favorite · More (+ item search from Home) */
const NAV = [
  { to: "/customer/home", label: "Overview", short: "Home", icon: LayoutGrid },
  { to: "/customer/stores", label: "Stores map", short: "Stores", icon: MapIcon },
  { to: "/customer/items", label: "Search items", short: "Items", icon: Search },
  { to: "/customer/favorites", label: "Favorites", short: "Saved", icon: Heart },
  { to: "/customer/settings", label: "Settings", short: "More", icon: Settings },
];
const SECONDARY = [{ to: "/customer/support", label: "Help & support", icon: LifeBuoy }];

function LocationButton({ compact = false }) {
  const { location, locating, openLocationPicker } = useCustomerLocation();
  const label = locating && !location ? "Finding you…" : location?.label || "Set location";
  if (compact) {
    return (
      <button
        type="button"
        onClick={openLocationPicker}
        className="flex min-w-0 max-w-[60vw] items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink"
        aria-label={`Location: ${label}. Change location`}
      >
        <MapPin size={14} className="shrink-0 text-accent" aria-hidden="true" />
        <span className="truncate">{label}</span>
        <ChevronDown size={14} className="shrink-0 text-muted" aria-hidden="true" />
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={openLocationPicker}
      className="group flex w-full items-center gap-3 rounded-lg border border-line bg-surface p-3 text-left transition-colors hover:border-ink/25"
    >
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md border border-line text-muted">
        <MapPin size={17} aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[11px] font-medium uppercase tracking-wider text-faint">Location</span>
        <span className="block truncate text-sm font-semibold text-ink">{label}</span>
      </span>
      <span className="text-xs font-semibold text-accent group-hover:underline">Change</span>
    </button>
  );
}

function SidebarLink({ to, label, icon: Icon }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        cn(
          "relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
          "before:absolute before:left-0 before:top-1/2 before:h-5 before:w-0.5 before:-translate-y-1/2 before:rounded-full before:bg-accent before:transition-opacity",
          isActive
            ? "bg-ink/5 font-semibold text-ink before:opacity-100"
            : "font-medium text-muted before:opacity-0 hover:bg-ink/3 hover:text-ink",
        )
      }
    >
      {({ isActive }) => (
        <>
          <Icon size={18} aria-hidden="true" className={isActive ? "text-accent" : "text-muted"} />
          {label}
        </>
      )}
    </NavLink>
  );
}

function LayoutShell() {
  const { user } = useAuth();
  const signOut = useCustomerSignOut();
  const name = displayName(user);


  return (
    <div className="flex h-dvh flex-col bg-canvas text-ink lg:flex-row">
      {/* ── Desktop sidebar ── */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-line bg-canvas lg:flex xl:w-72">
        <div className="flex h-16 items-center px-5">
          <Logo height={24} />
        </div>
        <nav aria-label="Customer" className="flex flex-col gap-1 px-3 pt-2">
          {NAV.map((item) => (
            <SidebarLink key={item.to} {...item} />
          ))}
          <div className="my-2 h-px bg-line" />
          {SECONDARY.map((item) => (
            <SidebarLink key={item.to} {...item} />
          ))}
        </nav>
        <div className="mt-auto space-y-3 p-3">
          <LocationButton />
          <div className="flex items-center gap-3 rounded-lg border border-line p-2.5">
            <Avatar name={name} src={user?.profileImage} size={34} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-ink">{name || "Customer"}</p>
              {user?.email && <p className="truncate text-xs text-muted">{user.email}</p>}
            </div>
            <button
              type="button"
              onClick={() => signOut()}
              aria-label="Sign out"
              title="Sign out"
              className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-muted transition-colors hover:bg-ink/4 hover:text-ink"
            >
              <LogOut size={17} />
            </button>
          </div>
        </div>
      </aside>

      {/* ── Phone / tablet top bar ── */}
      <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-line bg-canvas px-4 pt-[env(safe-area-inset-top)] lg:hidden">
        <Logo height={22} />
        <LocationButton compact />
      </header>

      <main id="customer-main" className="min-h-0 min-w-0 flex-1 overflow-y-auto">
        <Outlet />
      </main>

      {/* ── Phone / tablet bottom tabs ── */}
      <nav
        aria-label="Customer"
        className="grid shrink-0 grid-cols-5 border-t border-line bg-canvas pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        {NAV.map(({ to, short, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              cn(
                "flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium transition-colors",
                isActive ? "text-accent" : "text-muted hover:text-ink",
              )
            }
          >
            <Icon size={20} aria-hidden="true" />
            {short}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}

/** Signed-in customer area (wrap in <ProtectedRoute role="customer">). */
export default function CustomerLayout() {
  return (
    <CustomerLocationProvider>
      <LayoutShell />
    </CustomerLocationProvider>
  );
}
