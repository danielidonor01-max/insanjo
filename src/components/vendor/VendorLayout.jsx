
import React, { useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import {
    LayoutDashboard,
    Package,
    Plus,
    PlusCircle,
    Share2,
    PanelLeftClose,
    PanelLeftOpen,
    ChevronDown,
    Receipt,
    ShoppingBag,
    RotateCcw,
} from "lucide-react";
import Logo, { InsanjoMark } from "../Logo";

function VendorLayout() {
    const [collapsed, setCollapsed] = useState(true);
    const [inventoryOpen, setInventoryOpen] = useState(false);
    const [salesOpen, setSalesOpen] = useState(false);

    const location = useLocation();

    const isInventoryRoute = location.pathname.startsWith("/vendor/products");

    const isSalesRoute =
        location.pathname.startsWith("/vendor/sales") ||
        location.pathname.startsWith("/vendor/returns") ||
        location.pathname.startsWith("/vendor/receipt");

    const inventoryLinks = [
        {
            label: "Products",
            path: "/vendor/products",
            icon: Package,
            end: true,
        },
        {
            label: "Add product",
            path: "/vendor/products/add",
            icon: Plus,
        },
        {
            label: "Share inventory",
            path: "/vendor/products/share",
            icon: Share2,
        },
    ];

  const salesLinks = [
  {
    label: "All sales",
    path: "/vendor/sales",
    icon: ShoppingBag,
    end: true,
  },
  {
    label: "Add sales",
    path: "/vendor/sales/new",
    icon: PlusCircle,
    end: true,
  },
  {
    label: "Return sales",
    path: "/vendor/returns",
    icon: RotateCcw,
    end: true,
  },
];

    const navItemClass = ({ isActive }) =>
        [
            "group flex items-center rounded-xl text-sm font-medium transition-colors",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
            isActive
                ? "bg-accent text-white"
                : "text-muted hover:bg-surface-hover hover:text-ink",
        ].join(" ");

    const toggleSection = (section) => {
        if (collapsed) {
            setCollapsed(false);

            if (section === "sales") {
                setSalesOpen(true);
                setInventoryOpen(false);
            } else {
                setInventoryOpen(true);
                setSalesOpen(false);
            }

            return;
        }

        if (section === "sales") {
            setSalesOpen((value) => !value);
            setInventoryOpen(false);
        } else {
            setInventoryOpen((value) => !value);
            setSalesOpen(false);
        }
    };

    return (
        <div className="min-h-screen bg-canvas text-ink">
            <div className="flex min-h-screen">
                {/* Desktop sidebar */}
                <aside
                    className={[
                        "sticky top-0 hidden h-screen shrink-0 flex-col border-r border-line bg-surface lg:flex",
                        "transition-[width] duration-200 ease-in-out",
                        collapsed ? "w-19" : "w-62",
                    ].join(" ")}
                >
                    {/* Logo */}
                    <div
                        className={[
                            "flex h-19 shrink-0 items-center",
                            collapsed
                                ? "justify-center px-3"
                                : "justify-between px-5",
                        ].join(" ")}
                    >
                        <Link
                            to="/vendor/dashboard"
                            className="flex min-w-0 items-center gap-3"
                            aria-label="Insanjo vendor dashboard"
                        >
                            {collapsed ? (
                                <InsanjoMark />
                            ) : (
                                <Logo height={28} className="w-auto" />
                            )}
                        </Link>
                    </div>

                    {/* Navigation */}
                    <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-6">
                        {!collapsed && (
                            <p className="mb-3 px-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
                                Workspace
                            </p>
                        )}

                        {/* Dashboard */}
                        <NavLink
                            to="/vendor/dashboard"
                            end
                            title={collapsed ? "Home" : undefined}
                            className={({ isActive }) =>
                                `${navItemClass({ isActive })} ${
                                    collapsed
                                        ? "h-12 justify-center px-0"
                                        : "min-h-12 gap-3 px-3"
                                }`
                            }
                        >
                            <LayoutDashboard size={19} strokeWidth={1.9} />
                            {!collapsed && <span>Home</span>}
                        </NavLink>

                        {/* Sales parent */}
                        <button
                            type="button"
                            onClick={() => toggleSection("sales")}
                            title={collapsed ? "Sales" : undefined}
                            className={[
                                "flex min-h-12 w-full items-center rounded-xl text-sm font-medium transition-colors",
                                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                                isSalesRoute
                                    ? "bg-accent text-white"
                                    : "text-muted hover:bg-surface-hover hover:text-ink",
                                collapsed
                                    ? "justify-center px-0"
                                    : "justify-between gap-3 px-3",
                            ].join(" ")}
                        >
                            <span className="flex items-center gap-3">
                                <Receipt size={19} strokeWidth={1.9} />
                                {!collapsed && <span>Sales</span>}
                            </span>

                            {!collapsed && (
                                <ChevronDown
                                    size={16}
                                    className={[
                                        "transition-transform duration-200",
                                        salesOpen || isSalesRoute
                                            ? "rotate-180"
                                            : "",
                                    ].join(" ")}
                                />
                            )}
                        </button>

                        {/* Sales submenu */}
                        {!collapsed && (salesOpen || isSalesRoute) && (
                            <div className="ml-5 space-y-1 border-l border-line py-1 pl-3">
                                {salesLinks.map(
                                    ({ label, path, icon: Icon, end }) => (
                                        <NavLink
                                            key={path}
                                            to={path}
                                            end={end}
                                            className={({ isActive }) =>
                                                [
                                                    "flex min-h-10 items-center gap-3 rounded-lg px-3 text-[13px] font-medium transition-colors",
                                                    isActive
                                                        ? "bg-accent/10 text-accent"
                                                        : "text-muted hover:bg-surface-hover hover:text-ink",
                                                ].join(" ")
                                            }
                                        >
                                            <Icon size={16} strokeWidth={1.9} />
                                            <span>{label}</span>
                                        </NavLink>
                                    )
                                )}
                            </div>
                        )}

                        {/* Inventory parent */}
                        <button
                            type="button"
                            onClick={() => toggleSection("inventory")}
                            title={collapsed ? "Inventory" : undefined}
                            className={[
                                "flex min-h-12 w-full items-center rounded-xl text-sm font-medium transition-colors",
                                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                                isInventoryRoute
                                    ? "bg-accent text-white"
                                    : "text-muted hover:bg-surface-hover hover:text-ink",
                                collapsed
                                    ? "justify-center px-0"
                                    : "justify-between gap-3 px-3",
                            ].join(" ")}
                        >
                            <span className="flex items-center gap-3">
                                <Package size={19} strokeWidth={1.9} />
                                {!collapsed && <span>Inventory</span>}
                            </span>

                            {!collapsed && (
                                <ChevronDown
                                    size={16}
                                    className={[
                                        "transition-transform duration-200",
                                        inventoryOpen || isInventoryRoute
                                            ? "rotate-180"
                                            : "",
                                    ].join(" ")}
                                />
                            )}
                        </button>

                        {/* Inventory submenu */}
                        {!collapsed &&
                            (inventoryOpen || isInventoryRoute) && (
                                <div className="ml-5 space-y-1 border-l border-line py-1 pl-3">
                                    {inventoryLinks.map(
                                        ({ label, path, icon: Icon, end }) => (
                                            <NavLink
                                                key={path}
                                                to={path}
                                                end={end}
                                                className={({ isActive }) =>
                                                    [
                                                        "flex min-h-10 items-center gap-3 rounded-lg px-3 text-[13px] font-medium transition-colors",
                                                        isActive
                                                            ? "bg-accent/10 text-accent"
                                                            : "text-muted hover:bg-surface-hover hover:text-ink",
                                                    ].join(" ")
                                                }
                                            >
                                                <Icon size={16} strokeWidth={1.9} />
                                                <span>{label}</span>
                                            </NavLink>
                                        )
                                    )}
                                </div>
                            )}
                    </nav>

                    {/* Collapse button */}
                    <div className="border-t border-line p-3">
                        <button
                            type="button"
                            onClick={() => {
                                setCollapsed((value) => !value);
                                setInventoryOpen(false);
                                setSalesOpen(false);
                            }}
                            className={[
                                "flex h-11 w-full items-center rounded-xl text-sm text-muted",
                                "transition-colors hover:bg-surface-hover hover:text-ink",
                                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                                collapsed ? "justify-center" : "gap-3 px-3",
                            ].join(" ")}
                            aria-label={
                                collapsed
                                    ? "Expand sidebar"
                                    : "Minimize sidebar"
                            }
                            title={
                                collapsed
                                    ? "Expand sidebar"
                                    : "Minimize sidebar"
                            }
                        >
                            {collapsed ? (
                                <PanelLeftOpen size={19} />
                            ) : (
                                <>
                                    <PanelLeftClose size={19} />
                                    <span>Minimize sidebar</span>
                                </>
                            )}
                        </button>
                    </div>
                </aside>

                {/* Page content */}
                <main className="min-w-0 flex-1 pb-24 lg:pb-0">
                    <Outlet />
                </main>
            </div>

            {/* Fixed mobile and tablet navigation */}
            <nav className="fixed inset-x-0 bottom-0 z-50 border-t border-line bg-surface/95 px-4 pb-[env(safe-area-inset-bottom)] pt-2 backdrop-blur lg:hidden">
                <div className="mx-auto grid max-w-sm grid-cols-3 gap-2">
                    <NavLink
                        to="/vendor/dashboard"
                        end
                        className={({ isActive }) =>
                            [
                                "flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl px-2",
                                "text-xs font-medium transition-colors",
                                isActive
                                    ? "text-accent"
                                    : "text-muted hover:text-ink",
                            ].join(" ")
                        }
                    >
                        {({ isActive }) => (
                            <>
                                <span
                                    className={`flex h-8 w-10 items-center justify-center rounded-xl ${
                                        isActive ? "bg-accent/10" : ""
                                    }`}
                                >
                                    <LayoutDashboard
                                        size={20}
                                        strokeWidth={1.9}
                                    />
                                </span>
                                <span>Home</span>
                            </>
                        )}
                    </NavLink>

                    <NavLink
                        to="/vendor/sales"
                        className={() =>
                            [
                                "flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl px-2",
                                "text-xs font-medium transition-colors",
                                isSalesRoute
                                    ? "text-accent"
                                    : "text-muted hover:text-ink",
                            ].join(" ")
                        }
                    >
                        <span
                            className={`flex h-8 w-10 items-center justify-center rounded-xl ${
                                isSalesRoute ? "bg-accent/10" : ""
                            }`}
                        >
                            <Receipt size={20} strokeWidth={1.9} />
                        </span>
                        <span>Sales</span>
                    </NavLink>

                    <NavLink
                        to="/vendor/products"
                        className={() =>
                            [
                                "flex min-h-[56px] flex-col items-center justify-center gap-1 rounded-xl px-2",
                                "text-xs font-medium transition-colors",
                                isInventoryRoute
                                    ? "text-accent"
                                    : "text-muted hover:text-ink",
                            ].join(" ")
                        }
                    >
                        <span
                            className={`flex h-8 w-10 items-center justify-center rounded-xl ${
                                isInventoryRoute ? "bg-accent/10" : ""
                            }`}
                        >
                            <Package size={20} strokeWidth={1.9} />
                        </span>
                        <span>Inventory</span>
                    </NavLink>
                </div>
            </nav>
        </div>
    );
}

export default VendorLayout;
