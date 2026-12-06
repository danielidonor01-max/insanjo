
import React, { useCallback, useEffect, useState } from "react";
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
    CircleDollarSign,
    Settings,
    Bell,
    BellRing,
    Store,
    Headset,
    FileText,
    Trash2,
    Menu,
    X,
    MoreHorizontal,
    LogOut,
} from "lucide-react";

import Logo, { InsanjoMark } from "../Logo";
import api from "../../services/webApi";
import CurrencyModal from "../../components/vendor/CurrencyModal";

function VendorLayout() {
    const [collapsed, setCollapsed] = useState(true);
    const [inventoryOpen, setInventoryOpen] = useState(false);
    const [salesOpen, setSalesOpen] = useState(false);
    const [settingsOpen, setSettingsOpen] = useState(false);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    const [currencyModalOpen, setCurrencyModalOpen] = useState(false);
    const [baseCurrency, setBaseCurrency] = useState("NGN");
    const [displayCurrency, setDisplayCurrency] = useState("NGN");

    const location = useLocation();

    const isInventoryRoute = location.pathname.startsWith("/vendor/products");

    const isSalesRoute =
        location.pathname.startsWith("/vendor/sales") ||
        location.pathname.startsWith("/vendor/returns") ||
        location.pathname.startsWith("/vendor/receipt");

    const isSettingsRoute =
        location.pathname.startsWith("/vendor/settings") ||
        location.pathname === "/vendor/notifications/settings";

    const isNotificationsRoute =
        location.pathname.startsWith("/vendor/notifications");

    const isSupportRoute =
        location.pathname.startsWith("/vendor/support");

    const fetchCurrencyDetails = useCallback(async () => {
        try {
            const [businessResponse, currencyResponse] = await Promise.all([
                api.get("/pages/business-profile"),
                api.get("/pages/currency"),
            ]);

            const businessData =
                businessResponse.data?.businessProfile ??
                businessResponse.data?.business ??
                businessResponse.data?.data ??
                businessResponse.data;

            const selectedCurrency =
                currencyResponse.data?.currency ??
                currencyResponse.data?.data?.currency ??
                currencyResponse.data?.userCurrency ??
                "NGN";

            const businessBaseCurrency =
                businessData?.base_currency ??
                businessData?.baseCurrency ??
                "NGN";

            setBaseCurrency(String(businessBaseCurrency).toUpperCase());
            setDisplayCurrency(String(selectedCurrency).toUpperCase());
        } catch (error) {
            console.error("Failed to fetch currency details:", error);
        }
    }, []);

    useEffect(() => {
        fetchCurrencyDetails();
    }, [fetchCurrencyDetails]);

    useEffect(() => {
        setMobileMenuOpen(false);
    }, [location.pathname]);

    useEffect(() => {
        if (!mobileMenuOpen) return;

        const handleEscape = (event) => {
            if (event.key === "Escape") {
                setMobileMenuOpen(false);
            }
        };

        document.addEventListener("keydown", handleEscape);
        document.body.style.overflow = "hidden";

        return () => {
            document.removeEventListener("keydown", handleEscape);
            document.body.style.overflow = "";
        };
    }, [mobileMenuOpen]);

    useEffect(() => {
        if (isSalesRoute) setSalesOpen(true);
        if (isInventoryRoute) setInventoryOpen(true);
        if (isSettingsRoute) setSettingsOpen(true);
    }, [isSalesRoute, isInventoryRoute, isSettingsRoute]);

    const handleCurrencyChange = (currency) => {
        setDisplayCurrency(currency.toUpperCase());
    };

    const inventoryLinks = [
        {
            label: "All products",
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
            label: "Add sale",
            path: "/vendor/sales/new",
            icon: PlusCircle,
            end: true,
        },
        {
            label: "Return sales",
            path: "/vendor/returns",
            icon: RotateCcw,
        },
        {
            label: "Receipts",
            path: "/vendor/receipt",
            icon: FileText,
        },
    ];

    const settingsLinks = [
        {
            label: "General settings",
            path: "/vendor/settings",
            icon: Settings,
            end: true,
        },
        {
            label: "Notification settings",
            path: "/vendor/notifications/settings",
            icon: BellRing,
        },
        {
            label: "Delete account",
            path: "/vendor/settings/delete-account",
            icon: Trash2,
        },
    ];

    const workspaceLinks = [
        {
            label: "Dashboard",
            path: "/vendor/dashboard",
            icon: LayoutDashboard,
            end: true,
        },
        {
            label: "Notifications",
            path: "/vendor/notifications",
            icon: Bell,
        },
        {
            label: "Business profile",
            path: "/vendor/business-profile",
            icon: Store,
        },
        {
            label: "Support",
            path: "/vendor/support",
            icon: Headset,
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

    const submenuClass = ({ isActive }) =>
        [
            "flex min-h-10 items-center gap-3 rounded-lg px-3 text-[13px] font-medium transition-colors",
            isActive
                ? "bg-accent/10 text-accent"
                : "text-muted hover:bg-surface-hover hover:text-ink",
        ].join(" ");

    const toggleSection = (section) => {
        if (collapsed) {
            setCollapsed(false);
            setSalesOpen(section === "sales");
            setInventoryOpen(section === "inventory");
            setSettingsOpen(section === "settings");
            return;
        }

        if (section === "sales") {
            setSalesOpen((value) => !value);
            setInventoryOpen(false);
            setSettingsOpen(false);
        } else if (section === "inventory") {
            setInventoryOpen((value) => !value);
            setSalesOpen(false);
            setSettingsOpen(false);
        } else {
            setSettingsOpen((value) => !value);
            setSalesOpen(false);
            setInventoryOpen(false);
        }
    };

    const renderSidebarLink = (item) => {
        const Icon = item.icon;

        return (
            <NavLink
                key={item.path}
                to={item.path}
                end={item.end}
                title={collapsed ? item.label : undefined}
                className={({ isActive }) =>
                    `${navItemClass({ isActive })} ${
                        collapsed
                            ? "h-12 justify-center px-0"
                            : "min-h-12 gap-3 px-3"
                    }`
                }
            >
                <Icon size={19} strokeWidth={1.9} />
                {!collapsed && <span>{item.label}</span>}
            </NavLink>
        );
    };

    const renderMobileLink = (item) => {
        const Icon = item.icon;

        return (
            <NavLink
                key={item.path}
                to={item.path}
                end={item.end}
                className={({ isActive }) =>
                    [
                        "flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors",
                        isActive
                            ? "bg-accent/10 text-accent"
                            : "text-muted hover:bg-surface-hover hover:text-ink",
                    ].join(" ")
                }
            >
                <Icon size={18} strokeWidth={1.9} />
                <span>{item.label}</span>
            </NavLink>
        );
    };

    return (
        <div className="min-h-screen bg-canvas text-ink">
            <div className="flex min-h-screen">
                {/* Desktop sidebar */}
                <aside
                    className={[
                        "sticky top-0 hidden h-screen shrink-0 flex-col border-r border-line bg-surface lg:flex",
                        "transition-[width] duration-200 ease-in-out",
                        collapsed ? "w-20" : "w-64",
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
                    <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-5">
                        {!collapsed && (
                            <p className="mb-3 px-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
                                Workspace
                            </p>
                        )}

                        {workspaceLinks.slice(0, 1).map(renderSidebarLink)}

                        {/* Sales */}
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
                                    className={`transition-transform duration-200 ${
                                        salesOpen || isSalesRoute ? "rotate-180" : ""
                                    }`}
                                />
                            )}
                        </button>

                        {!collapsed && (salesOpen || isSalesRoute) && (
                            <div className="ml-5 space-y-1 border-l border-line py-1 pl-3">
                                {salesLinks.map(({ label, path, icon: Icon, end }) => (
                                    <NavLink
                                        key={path}
                                        to={path}
                                        end={end}
                                        className={submenuClass}
                                    >
                                        <Icon size={16} strokeWidth={1.9} />
                                        <span>{label}</span>
                                    </NavLink>
                                ))}
                            </div>
                        )}

                        {/* Inventory */}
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
                                    className={`transition-transform duration-200 ${
                                        inventoryOpen || isInventoryRoute
                                            ? "rotate-180"
                                            : ""
                                    }`}
                                />
                            )}
                        </button>

                        {!collapsed && (inventoryOpen || isInventoryRoute) && (
                            <div className="ml-5 space-y-1 border-l border-line py-1 pl-3">
                                {inventoryLinks.map(({ label, path, icon: Icon, end }) => (
                                    <NavLink
                                        key={path}
                                        to={path}
                                        end={end}
                                        className={submenuClass}
                                    >
                                        <Icon size={16} strokeWidth={1.9} />
                                        <span>{label}</span>
                                    </NavLink>
                                ))}
                            </div>
                        )}

                        <div className="my-4 border-t border-line" />

                        {!collapsed && (
                            <p className="mb-3 px-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
                                Manage
                            </p>
                        )}

                        {workspaceLinks.slice(1).map(renderSidebarLink)}

                        {/* Settings */}
                        <button
                            type="button"
                            onClick={() => toggleSection("settings")}
                            title={collapsed ? "Settings" : undefined}
                            className={[
                                "flex min-h-12 w-full items-center rounded-xl text-sm font-medium transition-colors",
                                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                                isSettingsRoute
                                    ? "bg-accent text-white"
                                    : "text-muted hover:bg-surface-hover hover:text-ink",
                                collapsed
                                    ? "justify-center px-0"
                                    : "justify-between gap-3 px-3",
                            ].join(" ")}
                        >
                            <span className="flex items-center gap-3">
                                <Settings size={19} strokeWidth={1.9} />
                                {!collapsed && <span>Settings</span>}
                            </span>

                            {!collapsed && (
                                <ChevronDown
                                    size={16}
                                    className={`transition-transform duration-200 ${
                                        settingsOpen || isSettingsRoute
                                            ? "rotate-180"
                                            : ""
                                    }`}
                                />
                            )}
                        </button>

                        {!collapsed && (settingsOpen || isSettingsRoute) && (
                            <div className="ml-5 space-y-1 border-l border-line py-1 pl-3">
                                {settingsLinks.map(({ label, path, icon: Icon, end }) => (
                                    <NavLink
                                        key={path}
                                        to={path}
                                        end={end}
                                        className={submenuClass}
                                    >
                                        <Icon size={16} strokeWidth={1.9} />
                                        <span>{label}</span>
                                    </NavLink>
                                ))}
                            </div>
                        )}
                    </nav>

                    {/* Sidebar actions */}
                    <div className="space-y-2 border-t border-line p-3">
                        <button
                            type="button"
                            onClick={() => setCurrencyModalOpen(true)}
                            title={collapsed ? "Change currency" : undefined}
                            className={[
                                "flex h-11 w-full items-center rounded-xl text-sm text-muted",
                                "transition-colors hover:bg-surface-hover hover:text-ink",
                                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                                collapsed ? "justify-center" : "gap-3 px-3",
                            ].join(" ")}
                        >
                            <CircleDollarSign size={19} />
                            {!collapsed && (
                                <span className="flex flex-1 items-center justify-between">
                                    <span>Currency</span>
                                    <span className="text-xs font-semibold text-accent">
                                        {displayCurrency}
                                    </span>
                                </span>
                            )}
                        </button>

                        <button
                            type="button"
                            onClick={() => {
                                setCollapsed((value) => !value);
                                setInventoryOpen(false);
                                setSalesOpen(false);
                                setSettingsOpen(false);
                            }}
                            className={[
                                "flex h-11 w-full items-center rounded-xl text-sm text-muted",
                                "transition-colors hover:bg-surface-hover hover:text-ink",
                                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                                collapsed ? "justify-center" : "gap-3 px-3",
                            ].join(" ")}
                            aria-label={
                                collapsed ? "Expand sidebar" : "Minimize sidebar"
                            }
                            title={
                                collapsed ? "Expand sidebar" : "Minimize sidebar"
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

                {/* Main page content */}
                <main className="min-w-0 flex-1 pb-24 lg:pb-0">
                    <Outlet />
                </main>
            </div>

            {/* Mobile bottom navigation */}
            <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 px-2 pb-[env(safe-area-inset-bottom)] pt-2 backdrop-blur lg:hidden">
                <div className="mx-auto grid max-w-lg grid-cols-5 gap-1">
                    <NavLink
                        to="/vendor/dashboard"
                        end
                        className={({ isActive }) =>
                            `flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl px-1 text-xs font-medium transition-colors ${
                                isActive ? "text-accent" : "text-muted"
                            }`
                        }
                    >
                        {({ isActive }) => (
                            <>
                                <span className={`flex h-8 w-10 items-center justify-center rounded-xl ${isActive ? "bg-accent/10" : ""}`}>
                                    <LayoutDashboard size={20} />
                                </span>
                                <span>Home</span>
                            </>
                        )}
                    </NavLink>

                    <NavLink
                        to="/vendor/sales"
                        className={() =>
                            `flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl px-1 text-xs font-medium transition-colors ${
                                isSalesRoute ? "text-accent" : "text-muted"
                            }`
                        }
                    >
                        <span className={`flex h-8 w-10 items-center justify-center rounded-xl ${isSalesRoute ? "bg-accent/10" : ""}`}>
                            <Receipt size={20} />
                        </span>
                        <span>Sales</span>
                    </NavLink>

                    <NavLink
                        to="/vendor/products"
                        className={() =>
                            `flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl px-1 text-xs font-medium transition-colors ${
                                isInventoryRoute ? "text-accent" : "text-muted"
                            }`
                        }
                    >
                        <span className={`flex h-8 w-10 items-center justify-center rounded-xl ${isInventoryRoute ? "bg-accent/10" : ""}`}>
                            <Package size={20} />
                        </span>
                        <span>Inventory</span>
                    </NavLink>

                    <NavLink
                        to="/vendor/notifications"
                        className={() =>
                            `flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl px-1 text-xs font-medium transition-colors ${
                                isNotificationsRoute ? "text-accent" : "text-muted"
                            }`
                        }
                    >
                        <span className={`flex h-8 w-10 items-center justify-center rounded-xl ${isNotificationsRoute ? "bg-accent/10" : ""}`}>
                            <Bell size={20} />
                        </span>
                        <span>Alerts</span>
                    </NavLink>

                    <button
                        type="button"
                        onClick={() => setMobileMenuOpen(true)}
                        aria-expanded={mobileMenuOpen}
                        aria-label="Open more navigation"
                        className={`flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl px-1 text-xs font-medium transition-colors ${
                            mobileMenuOpen ||
                            isSettingsRoute ||
                            isSupportRoute ||
                            location.pathname === "/vendor/business-profile"
                                ? "text-accent"
                                : "text-muted"
                        }`}
                    >
                        <span className={`flex h-8 w-10 items-center justify-center rounded-xl ${
                            mobileMenuOpen ||
                            isSettingsRoute ||
                            isSupportRoute ||
                            location.pathname === "/vendor/business-profile"
                                ? "bg-accent/10"
                                : ""
                        }`}>
                            <MoreHorizontal size={22} />
                        </span>
                        <span>More</span>
                    </button>
                </div>
            </nav>

            {/* Mobile slide-out navigation */}
            <div
                className={`fixed inset-0 z-60 lg:hidden ${
                    mobileMenuOpen ? "visible" : "invisible"
                }`}
                aria-hidden={!mobileMenuOpen}
            >
                <button
                    type="button"
                    aria-label="Close navigation"
                    onClick={() => setMobileMenuOpen(false)}
                    className={`absolute inset-0 bg-black/40 transition-opacity duration-300 ${
                        mobileMenuOpen ? "opacity-100" : "opacity-0"
                    }`}
                />

                <aside
                    className={`absolute inset-y-0 left-0 flex w-[min(86vw,340px)] flex-col border-r border-line bg-surface shadow-2xl transition-transform duration-300 ease-out ${
                        mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
                    }`}
                >
                    <div className="flex h-19 shrink-0 items-center justify-between border-b border-line px-5">
                        <Link
                            to="/vendor/dashboard"
                            onClick={() => setMobileMenuOpen(false)}
                            aria-label="Insanjo dashboard"
                        >
                            <Logo height={28} className="w-auto" />
                        </Link>

                        <button
                            type="button"
                            onClick={() => setMobileMenuOpen(false)}
                            aria-label="Close menu"
                            className="flex h-10 w-10 items-center justify-center rounded-xl text-muted transition-colors hover:bg-surface-hover hover:text-ink"
                        >
                            <X size={20} />
                        </button>
                    </div>

                    <div className="flex-1 space-y-6 overflow-y-auto px-4 py-5">
                        <section>
                            <p className="mb-3 px-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
                                Workspace
                            </p>
                            <div className="space-y-1">
                                {renderMobileLink(workspaceLinks[0])}
                                {renderMobileLink({
                                    label: "All sales",
                                    path: "/vendor/sales",
                                    icon: Receipt,
                                })}
                                {renderMobileLink({
                                    label: "Inventory",
                                    path: "/vendor/products",
                                    icon: Package,
                                })}
                                {renderMobileLink({
                                    label: "Notifications",
                                    path: "/vendor/notifications",
                                    icon: Bell,
                                })}
                            </div>
                        </section>

                        <section>
                            <p className="mb-3 px-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
                                Sales
                            </p>
                            <div className="space-y-1">
                                {salesLinks.map(renderMobileLink)}
                            </div>
                        </section>

                        <section>
                            <p className="mb-3 px-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
                                Inventory
                            </p>
                            <div className="space-y-1">
                                {inventoryLinks.map(renderMobileLink)}
                            </div>
                        </section>

                        <section>
                            <p className="mb-3 px-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
                                Business
                            </p>
                            <div className="space-y-1">
                                {renderMobileLink({
                                    label: "Business profile",
                                    path: "/vendor/business-profile",
                                    icon: Store,
                                })}
                                {renderMobileLink({
                                    label: "Support",
                                    path: "/vendor/support",
                                    icon: Headset,
                                    end: true,
                                })}
                                {renderMobileLink({
                                    label: "Track support requests",
                                    path: "/vendor/support/track",
                                    icon: FileText,
                                })}
                            </div>
                        </section>

                        <section>
                            <p className="mb-3 px-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
                                Settings
                            </p>
                            <div className="space-y-1">
                                {settingsLinks.map(renderMobileLink)}
                            </div>
                        </section>

                        <section>
                            <p className="mb-3 px-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
                                Preferences
                            </p>
                            <button
                                type="button"
                                onClick={() => {
                                    setMobileMenuOpen(false);
                                    setCurrencyModalOpen(true);
                                }}
                                className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-medium text-muted transition-colors hover:bg-surface-hover hover:text-ink"
                            >
                                <CircleDollarSign size={18} />
                                <span className="flex-1 text-left">Currency</span>
                                <span className="text-xs font-semibold text-accent">
                                    {displayCurrency}
                                </span>
                            </button>
                        </section>
                    </div>

                    <div className="border-t border-line px-5 py-4">
                        <p className="text-xs text-muted">
                            Powered by LechiTech
                        </p>
                    </div>
                </aside>
            </div>

            {/* Currency modal */}
            <CurrencyModal
                visible={currencyModalOpen}
                onClose={() => setCurrencyModalOpen(false)}
                baseCurrency={baseCurrency}
                onCurrencyChange={handleCurrencyChange}
            />
        </div>
    );
}

export default VendorLayout;
