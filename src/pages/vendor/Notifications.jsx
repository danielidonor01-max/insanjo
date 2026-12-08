
import React, {
    useCallback,
    useEffect,
    useMemo,
    useState,
} from "react";

import {
    Bell,
    CheckCheck,
    ChevronRight,
    CircleAlert,
    Clock3,
    Package,
    RefreshCw,
    ShoppingBag,
    Store,
    Trash2,
    X,
} from "lucide-react";

import api from "../../services/webApi";
import { useAuthContext } from "../../context/AuthContext";
import DashboardHeader from "../../components/vendor/dashboard/DashboardHeader";

const CURRENCY_SYMBOLS = {
    NGN: "₦",
    USD: "$",
    EUR: "€",
    GBP: "£",
};

const FILTERS = [
    { label: "All notifications", value: "all" },
    { label: "Unread", value: "unread" },
];

const getNotificationId = (item) =>
    String(item?.id ?? item?._id ?? item?.notificationId ?? "");

const getNotificationDate = (item) =>
    item?.createdAt || item?.created_at || item?.date || null;

const getIsRead = (item) => {
    const value = item?.isRead ?? item?.is_read ?? item?.read ?? false;

    return value === true || value === 1 || value === "true";
};

const getMessage = (item) =>
    item?.message ||
    item?.body ||
    item?.description ||
    "You have a new notification.";

const getTitle = (item) => {
    if (item?.title) return item.title;

    const type = String(item?.type || "notification").replace(/[_-]/g, " ");

    return type.charAt(0).toUpperCase() + type.slice(1);
};

const getDateKey = (value) => {
    if (!value) return "unknown";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "unknown";

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
};

const getDateLabel = (key) => {
    if (key === "unknown") return "Earlier";

    const today = new Date();
    const yesterday = new Date();

    yesterday.setDate(today.getDate() - 1);

    if (key === getDateKey(today)) return "Today";
    if (key === getDateKey(yesterday)) return "Yesterday";

    const [year, month, day] = key.split("-").map(Number);

    return new Date(year, month - 1, day).toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: year !== today.getFullYear() ? "numeric" : undefined,
    });
};

const formatTime = (value) => {
    if (!value) return "";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "";

    return date.toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
    });
};

const formatAmount = (amount, currency) => {
    const symbol = CURRENCY_SYMBOLS[currency] || `${currency || ""} `;

    return `${symbol}${Number(amount).toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;
};

const getNotificationIcon = (type) => {
    const value = String(type || "").toLowerCase();

    if (value.includes("sale")) return ShoppingBag;
    if (value.includes("product")) return Package;
    if (value.includes("store") || value.includes("business")) return Store;

    return Bell;
};

const getNotificationPayload = (response) => {
    const payload = response?.data ?? response;

    if (Array.isArray(payload)) return payload;
    if (Array.isArray(payload?.notifications)) return payload.notifications;
    if (Array.isArray(payload?.data)) return payload.data;

    return [];
};

const extractProfile = (response) => {
    const payload = response?.data ?? response;

    return (
        payload?.user ||
        payload?.data?.user ||
        payload?.data?.profile ||
        payload?.profile ||
        payload?.data ||
        payload ||
        null
    );
};

const getProfileUserId = (profile) =>
    profile?._id ||
    profile?.id ||
    profile?.userId ||
    profile?.user_id ||
    profile?.user?._id ||
    profile?.user?.id ||
    null;

function NotificationSkeleton() {
    return (
        <div className="animate-pulse rounded-2xl px-3 py-5 sm:px-4">
            <div className="flex gap-4">
                <div className="h-11 w-11 shrink-0 rounded-full bg-surface-hover" />

                <div className="min-w-0 flex-1 space-y-3">
                    <div className="h-3 w-1/3 rounded bg-surface-hover" />
                    <div className="h-3 w-4/5 rounded bg-surface-hover" />
                    <div className="h-3 w-1/4 rounded bg-surface-hover" />
                </div>
            </div>
        </div>
    );
}

function NotificationModal({ notification, onClose, onDelete }) {
    if (!notification) return null;

    const Icon = getNotificationIcon(notification.type);
    const date = getNotificationDate(notification);

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) onClose();
            }}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="notification-modal-title"
                className="w-full max-w-lg overflow-hidden rounded-2xl border border-line bg-surface"
            >
                <div className="flex items-center justify-between border-b border-line px-6 py-5">
                    <div>
                        <p className="text-xs font-medium uppercase tracking-wider text-muted">
                            Notification details
                        </p>

                        <h2
                            id="notification-modal-title"
                            className="mt-1 text-lg font-semibold text-ink"
                        >
                            {getTitle(notification)}
                        </h2>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close notification"
                        className="rounded-lg p-2 text-muted transition hover:bg-surface-hover hover:text-ink"
                    >
                        <X size={19} />
                    </button>
                </div>

                <div className="p-6">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-accent-soft text-accent">
                        <Icon size={22} />
                    </div>

                    <p className="mt-5 whitespace-pre-wrap text-sm leading-7 text-ink">
                        {getMessage(notification)}
                    </p>

                    {notification.data?.amount != null && (
                        <div className="mt-5 rounded-xl border border-line bg-canvas p-4">
                            <p className="text-xs text-muted">
                                Transaction amount
                            </p>

                            <p className="mt-1 text-lg font-semibold text-ink">
                                {formatAmount(
                                    notification.data.amount,
                                    notification.data.base_currency
                                )}
                            </p>

                            {notification.data.payment_type && (
                                <p className="mt-1 text-xs capitalize text-muted">
                                    {notification.data.payment_type}
                                </p>
                            )}
                        </div>
                    )}

                    {date && !Number.isNaN(new Date(date).getTime()) && (
                        <div className="mt-5 flex items-center gap-2 text-xs text-muted">
                            <Clock3 size={14} />
                            {new Date(date).toLocaleString()}
                        </div>
                    )}
                </div>

                <div className="flex justify-between border-t border-line px-6 py-4">
                    <button
                        type="button"
                        onClick={() => onDelete(notification)}
                        className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-red-500 transition hover:bg-red-500/10"
                    >
                        <Trash2 size={15} />
                        Delete
                    </button>

                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white transition hover:opacity-90"
                    >
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
}

export default function Notifications() {
    const { user } = useAuthContext();

    // Resolve the user ID from the authentication context when available.
    const contextUserId =
        user?._id ??
        user?.id ??
        user?.userId ??
        user?.user_id ??
        user?.user?._id ??
        user?.user?.id ??
        null;

    const [profile, setProfile] = useState(null);
    const [profileResolved, setProfileResolved] = useState(false);

    const userId = contextUserId || getProfileUserId(profile);

    const userCurrency =
        user?.currency ||
        user?.user?.currency ||
        profile?.currency ||
        profile?.user?.currency ||
        null;

    const [notifications, setNotifications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [filter, setFilter] = useState("all");
    const [selectedNotification, setSelectedNotification] = useState(null);
    const [error, setError] = useState("");
    const [actionId, setActionId] = useState(null);
    const [markingAll, setMarkingAll] = useState(false);
    const [convertedAmounts, setConvertedAmounts] = useState({});

    // Fetch the authenticated user's profile if the context has no user ID.
    useEffect(() => {
        let active = true;

        const fetchProfile = async () => {
            if (contextUserId) {
                setProfileResolved(true);
                return;
            }

            setProfileResolved(false);

            try {
                const response = await api.get("/pages/profile");
                const result = extractProfile(response);

                if (active && result) {
                    setProfile(result);
                }
            } catch (requestError) {
                console.error("Failed to fetch profile:", requestError);
            } finally {
                if (active) {
                    setProfileResolved(true);
                }
            }
        };

        fetchProfile();

        return () => {
            active = false;
        };
    }, [contextUserId]);

    const unreadCount = useMemo(
        () => notifications.filter((item) => !getIsRead(item)).length,
        [notifications]
    );

    const visibleNotifications = useMemo(() => {
        if (filter === "unread") {
            return notifications.filter((item) => !getIsRead(item));
        }

        return notifications;
    }, [notifications, filter]);

    const sections = useMemo(() => {
        const grouped = new Map();

        visibleNotifications.forEach((item) => {
            const key = getDateKey(getNotificationDate(item));

            if (!grouped.has(key)) grouped.set(key, []);
            grouped.get(key).push(item);
        });

        return Array.from(grouped.entries())
            .sort(([a], [b]) => {
                if (a === "unknown") return 1;
                if (b === "unknown") return -1;

                return b.localeCompare(a);
            })
            .map(([key, items]) => ({
                key,
                title: getDateLabel(key),
                items,
            }));
    }, [visibleNotifications]);

    const fetchNotifications = useCallback(
        async (showLoader = false) => {
            if (!userId) {
                setNotifications([]);
                setLoading(false);
                setRefreshing(false);
                return;
            }

            if (showLoader) setLoading(true);

            setError("");

            try {
                const response = await api.get(
                    `/notifications/${encodeURIComponent(String(userId))}`
                );

                setNotifications(getNotificationPayload(response));
            } catch (requestError) {
                console.error("Failed to fetch notifications:", requestError);

                setError(
                    requestError?.response?.data?.message ||
                    requestError?.message ||
                    "Unable to load notifications. Please try again."
                );
            } finally {
                setLoading(false);
                setRefreshing(false);
            }
        },
        [userId]
    );

    useEffect(() => {
        if (userId) {
            fetchNotifications(true);
        }
    }, [fetchNotifications, userId]);

    const handleRefresh = async () => {
        setRefreshing(true);
        await fetchNotifications();
    };

    const handleMarkAsRead = async (notification) => {
        const id = getNotificationId(notification);

        if (!id || getIsRead(notification)) return;

        setNotifications((previous) =>
            previous.map((item) =>
                getNotificationId(item) === id
                    ? { ...item, isRead: true, is_read: true }
                    : item
            )
        );

        setSelectedNotification((previous) =>
            previous && getNotificationId(previous) === id
                ? { ...previous, isRead: true, is_read: true }
                : previous
        );

        try {
            await api.patch(
                `/notifications/read/${encodeURIComponent(id)}`
            );
        } catch (requestError) {
            console.error("Failed to mark notification as read:", requestError);
            fetchNotifications();
        }
    };

    const handleOpenNotification = async (notification) => {
        setSelectedNotification(notification);

        if (!getIsRead(notification)) {
            await handleMarkAsRead(notification);
        }
    };

    const handleDelete = async (notification) => {
        const id = getNotificationId(notification);

        if (!id) return;

        setActionId(id);

        const previous = notifications;

        setNotifications((current) =>
            current.filter((item) => getNotificationId(item) !== id)
        );

        setSelectedNotification(null);

        try {
            await api.delete(
                `/notifications/single/${encodeURIComponent(id)}`
            );
        } catch (requestError) {
            console.error("Failed to delete notification:", requestError);

            setNotifications(previous);

            setError(
                requestError?.response?.data?.message ||
                "Unable to delete this notification. Please try again."
            );
        } finally {
            setActionId(null);
        }
    };

    const handleMarkAllAsRead = async () => {
        if (!userId || unreadCount === 0 || markingAll) return;

        setMarkingAll(true);

        const previous = notifications;

        setNotifications((current) =>
            current.map((item) => ({
                ...item,
                isRead: true,
                is_read: true,
            }))
        );

        try {
            await api.patch(
                `/notifications/mark-read/${encodeURIComponent(String(userId))}`
            );

            setSelectedNotification((current) =>
                current
                    ? { ...current, isRead: true, is_read: true }
                    : current
            );
        } catch (requestError) {
            console.error(
                "Failed to mark all notifications as read:",
                requestError
            );

            setNotifications(previous);

            setError(
                requestError?.response?.data?.message ||
                "Unable to mark all notifications as read."
            );
        } finally {
            setMarkingAll(false);
        }
    };

    const handleConvertAmount = useCallback(
        async (notification) => {
            const amount = notification?.data?.amount;
            const baseCurrency = notification?.data?.base_currency;

            if (amount == null || !baseCurrency || !userCurrency) return null;
            if (baseCurrency === userCurrency) return null;

            try {
                const response = await api.get("/pages/convert", {
                    params: {
                        from: baseCurrency,
                        to: userCurrency,
                        amount,
                    },
                });

                if (!response?.data?.success) return null;

                return response.data.convertedAmount;
            } catch (requestError) {
                console.error("Failed to convert sale amount:", requestError);
                return null;
            }
        },
        [userCurrency]
    );

    // Convert sale amounts into the currency configured on the user's profile.
    useEffect(() => {
        let active = true;

        const convertSales = async () => {
            if (!userCurrency) return;

            const sales = notifications.filter(
                (item) =>
                    String(item?.type || "").toLowerCase() === "sales" &&
                    item?.data?.event === "sale" &&
                    item?.data?.amount != null &&
                    item?.data?.base_currency &&
                    item.data.base_currency !== userCurrency
            );

            for (const item of sales) {
                const id = getNotificationId(item);

                if (!id || Object.prototype.hasOwnProperty.call(convertedAmounts, id)) {
                    continue;
                }

                const converted = await handleConvertAmount(item);

                if (!active) return;

                setConvertedAmounts((previous) => ({
                    ...previous,
                    [id]: converted,
                }));
            }
        };

        convertSales();

        return () => {
            active = false;
        };
    }, [
        notifications,
        userCurrency,
        convertedAmounts,
        handleConvertAmount,
    ]);

    const firstName =
        user?.firstName ||
        user?.first_name ||
        user?.name?.split?.(" ")?.[0] ||
        profile?.firstName ||
        profile?.first_name ||
        profile?.name?.split?.(" ")?.[0] ||
        "";

    if (!userId && !profileResolved) {
        return (
            <div className="min-h-screen bg-canvas">
                 <DashboardHeader title="Notifications" showBackButton />
                <main className="mx-auto w-full max-w-7xl px-4 py-7 sm:px-6 lg:px-8">
                    <div className="mb-8 space-y-2">
                        <div className="h-7 w-44 animate-pulse rounded-lg bg-surface-hover" />
                        <div className="h-4 w-72 max-w-full animate-pulse rounded bg-surface-hover" />
                    </div>
                    <div className="max-w-4xl space-y-5">
                        {Array.from({ length: 5 }).map((_, index) => (
                            <NotificationSkeleton key={index} />
                        ))}
                    </div>
                </main>
            </div>
        );
    }

    if (!userId) {
        return (
            <div className="min-h-screen bg-canvas">
                <DashboardHeader title="Notifications" showBackButton />
                <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
                    <div className="mx-auto max-w-md py-16 text-center">
                        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-surface text-muted">
                            <CircleAlert size={25} />
                        </div>
                        <h2 className="mt-5 text-lg font-semibold tracking-tight text-ink">
                            Unable to load notifications
                        </h2>
                        <p className="mt-2 text-sm leading-6 text-muted">
                            Please sign in again to view your notifications.
                        </p>
                    </div>
                </main>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-surface">
           <DashboardHeader title="Notifications" showBackButton />

            <main className="mx-auto w-full max-w-7xl px-4 pb-12 pt-7 sm:px-6 lg:px-8 lg:pt-9">
                <section className="mb-8 flex flex-col justify-end gap-5 sm:flex-row sm:items-end">
                  
                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={handleRefresh}
                            disabled={refreshing || loading}
                            className="inline-flex h-10 items-center gap-2 rounded-xl px-3.5 text-sm font-medium text-muted transition hover:bg-surface hover:text-ink disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            <RefreshCw size={15} className={refreshing ? "animate-spin" : ""} />
                            Refresh
                        </button>
                        <button
                            type="button"
                            onClick={handleMarkAllAsRead}
                            disabled={unreadCount === 0 || markingAll || loading}
                            className="inline-flex h-10 items-center gap-2 rounded-xl bg-accent px-4 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            <CheckCheck size={15} />
                            {markingAll ? "Updating..." : "Mark all as read"}
                        </button>
                    </div>
                </section>

                <div className="grid items-start gap-9 lg:grid-cols-[minmax(0,1fr)_260px] lg:gap-12">
                    <section className="min-w-0">
                        <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                            <div>
                                <h2 className="text-sm font-semibold text-ink">Recent activity</h2>
                                <p className="mt-1 text-xs text-muted">
                                    {notifications.length} {notifications.length === 1 ? "notification" : "notifications"} in your inbox
                                </p>
                            </div>

                            <div className="flex w-fit items-center gap-1 rounded-xl bg-surface p-1">
                                {FILTERS.map((item) => (
                                    <button
                                        key={item.value}
                                        type="button"
                                        onClick={() => setFilter(item.value)}
                                        className={`rounded-lg px-3.5 py-2 text-xs font-medium transition ${
                                            filter === item.value
                                                ? "bg-canvas text-ink shadow-sm"
                                                : "text-muted hover:text-ink"
                                        }`}
                                    >
                                        {item.label}
                                        {item.value === "unread" && unreadCount > 0 && (
                                            <span className="ml-1.5 text-accent">{unreadCount}</span>
                                        )}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {error && (
                            <div className="mb-5 flex items-start gap-3 rounded-xl bg-red-500/5 px-4 py-3.5">
                                <CircleAlert size={17} className="mt-0.5 shrink-0 text-red-500" />
                                <p className="min-w-0 flex-1 text-sm text-red-500">{error}</p>
                                <button
                                    type="button"
                                    onClick={() => fetchNotifications(true)}
                                    className="shrink-0 text-xs font-semibold text-red-500 hover:underline"
                                >
                                    Try again
                                </button>
                            </div>
                        )}

                        {loading ? (
                            <div className="space-y-1">
                                {Array.from({ length: 6 }).map((_, index) => (
                                    <NotificationSkeleton key={index} />
                                ))}
                            </div>
                        ) : sections.length === 0 ? (
                            <div className="flex min-h-80 flex-col items-center justify-center px-6 py-14 text-center">
                                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-surface text-muted">
                                    <Bell size={23} />
                                </div>
                                <h3 className="mt-5 text-base font-semibold text-ink">
                                    {filter === "unread" ? "You're all caught up" : "No notifications yet"}
                                </h3>
                                <p className="mt-2 max-w-sm text-sm leading-6 text-muted">
                                    {filter === "unread"
                                        ? "You don't have any unread notifications at the moment."
                                        : "When there's activity on your business, updates will appear here."}
                                </p>
                                {filter === "unread" && notifications.length > 0 && (
                                    <button
                                        type="button"
                                        onClick={() => setFilter("all")}
                                        className="mt-5 text-sm font-semibold text-accent hover:underline"
                                    >
                                        View all notifications
                                    </button>
                                )}
                            </div>
                        ) : (
                            <div className="space-y-8">
                                {sections.map((section) => (
                                    <section key={section.key}>
                                        <div className="mb-2 flex items-center gap-3">
                                            <h3 className="text-xs font-semibold text-muted">{section.title}</h3>
                                            <div className="h-px flex-1 bg-line/60" />
                                            <span className="text-[11px] tabular-nums text-faint">{section.items.length}</span>
                                        </div>

                                        <div className="space-y-1">
                                            {section.items.map((notification) => {
                                                const id = getNotificationId(notification);
                                                const isRead = getIsRead(notification);
                                                const Icon = getNotificationIcon(notification.type);
                                                const date = getNotificationDate(notification);
                                                const amount = notification?.data?.amount;
                                                const baseCurrency = notification?.data?.base_currency;
                                                const isSale =
                                                    String(notification?.type || "").toLowerCase() === "sales" &&
                                                    notification?.data?.event === "sale";
                                                const convertedAmount = convertedAmounts[id];

                                                return (
                                                    <div
                                                        key={id || `${date}-${getTitle(notification)}`}
                                                        className={`group flex items-start gap-3 rounded-2xl px-3 py-4 transition sm:gap-4 sm:px-4 ${
                                                            !isRead ? "bg-accent-soft/35" : "hover:bg-surface/70"
                                                        }`}
                                                    >
                                                        <button
                                                            type="button"
                                                            onClick={() => handleOpenNotification(notification)}
                                                            className="flex min-w-0 flex-1 items-start gap-3 text-left sm:gap-4"
                                                        >
                                                            <div className={`relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                                                                isRead ? "bg-surface text-muted" : "bg-accent-soft text-accent"
                                                            }`}>
                                                                <Icon size={18} />
                                                                {!isRead && (
                                                                    <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-canvas bg-accent" />
                                                                )}
                                                            </div>

                                                            <div className="min-w-0 flex-1">
                                                                <div className="flex flex-wrap items-center gap-2">
                                                                    <p className={`text-sm text-ink ${isRead ? "font-medium" : "font-semibold"}`}>
                                                                        {getTitle(notification)}
                                                                    </p>
                                                                    {!isRead && (
                                                                        <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[10px] font-semibold text-accent">
                                                                            New
                                                                        </span>
                                                                    )}
                                                                </div>
                                                                <p className="mt-1 line-clamp-2 text-[13px] leading-5 text-muted">
                                                                    {getMessage(notification)}
                                                                </p>
                                                                {isSale && amount != null && (
                                                                    <div className="mt-2 flex flex-wrap items-center gap-2">
                                                                        <span className="text-sm font-semibold text-ink">
                                                                            {convertedAmount != null
                                                                                ? formatAmount(convertedAmount, userCurrency)
                                                                                : formatAmount(amount, baseCurrency)}
                                                                        </span>
                                                                        {convertedAmount != null && (
                                                                            <span className="text-[11px] text-muted">Converted from {baseCurrency}</span>
                                                                        )}
                                                                    </div>
                                                                )}
                                                                <div className="mt-2 flex items-center gap-1.5 text-[11px] text-faint">
                                                                    <Clock3 size={12} />
                                                                    <span>{formatTime(date)}</span>
                                                                </div>
                                                            </div>
                                                            <ChevronRight size={16} className="mt-2 shrink-0 text-faint transition group-hover:translate-x-0.5 group-hover:text-muted" />
                                                        </button>

                                                        <button
                                                            type="button"
                                                            onClick={() => handleDelete(notification)}
                                                            disabled={actionId === id}
                                                            aria-label="Delete notification"
                                                            title="Delete notification"
                                                            className="mt-1 rounded-lg p-2 text-faint transition hover:bg-red-500/10 hover:text-red-500 disabled:opacity-40 sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100"
                                                        >
                                                            {actionId === id ? (
                                                                <RefreshCw size={15} className="animate-spin" />
                                                            ) : (
                                                                <Trash2 size={15} />
                                                            )}
                                                        </button>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </section>
                                ))}
                            </div>
                        )}
                    </section>

                    <aside className="space-y-6 lg:sticky lg:top-24">
                        <div className="rounded-2xl bg-surface p-5">
                            <p className="text-xs font-semibold text-muted">INBOX OVERVIEW</p>
                            <div className="mt-5 grid grid-cols-2 gap-4">
                                <div>
                                    <p className="text-2xl font-semibold tracking-tight text-ink tabular-nums">
                                        {notifications.length.toLocaleString()}
                                    </p>
                                    <p className="mt-1 text-xs text-muted">Total received</p>
                                </div>
                                <div>
                                    <p className="text-2xl font-semibold tracking-tight text-accent tabular-nums">
                                        {unreadCount.toLocaleString()}
                                    </p>
                                    <p className="mt-1 text-xs text-muted">Unread</p>
                                </div>
                            </div>
                            <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-canvas">
                                <div
                                    className="h-full rounded-full bg-accent transition-all"
                                    style={{
                                        width: `${notifications.length ? ((notifications.length - unreadCount) / notifications.length) * 100 : 0}%`,
                                    }}
                                />
                            </div>
                            <p className="mt-2 text-[11px] text-muted">
                                {notifications.length - unreadCount} of {notifications.length} read
                            </p>
                        </div>

                        <div className="px-1">
                            <div className="flex items-center gap-2 text-ink">
                                <Bell size={16} className="text-muted" />
                                <h3 className="text-sm font-semibold">Stay informed</h3>
                            </div>
                            <p className="mt-2 text-xs leading-5 text-muted">
                                Notifications keep you updated on important business activity, including sales, products and store events.
                            </p>
                            {unreadCount > 0 && (
                                <button
                                    type="button"
                                    onClick={handleMarkAllAsRead}
                                    disabled={markingAll || loading}
                                    className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-accent hover:underline disabled:opacity-50"
                                >
                                    <CheckCheck size={14} />
                                    Mark everything as read
                                </button>
                            )}
                        </div>
                    </aside>
                </div>
            </main>

            <NotificationModal
                notification={selectedNotification}
                onClose={() => setSelectedNotification(null)}
                onDelete={handleDelete}
            />
        </div>
    );
}
