
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
    Search,
    RefreshCw,
    MessageCircle,
    MessageSquareWarning,
    Clock3,
    CheckCircle2,
    CircleDot,
    AlertCircle,
    X,
    ChevronRight,
    Inbox,
    LoaderCircle,
} from "lucide-react";

import api from "../../services/webApi";
import DashboardHeader from "../../components/vendor/dashboard/DashboardHeader";

const STATUS_FILTERS = ["all", "pending", "open", "resolved"];

const extractSupportItems = (response) => {
    const payload = response?.data ?? response;

    if (payload?.success === false) {
        throw new Error(
            payload?.message ||
            payload?.data?.message ||
            "Unable to fetch support requests."
        );
    }

    const candidates = [
        payload,
        payload?.data,
        payload?.data?.data,
        payload?.supportMessages,
        payload?.messages,
    ];

    return candidates.find(Array.isArray) || [];
};

const formatRelativeTime = (dateValue) => {
    if (!dateValue) return "Date unavailable";

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) return "Date unavailable";

    const seconds = Math.floor((Date.now() - date.getTime()) / 1000);

    if (seconds < 0) {
        return date.toLocaleDateString(undefined, {
            day: "numeric",
            month: "short",
            year: "numeric",
        });
    }

    if (seconds < 60) return "Just now";

    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;

    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;

    const days = Math.floor(hours / 24);
    if (days < 7) return `${days}d ago`;

    if (days < 30) return `${Math.floor(days / 7)}w ago`;

    return date.toLocaleDateString(undefined, {
        day: "numeric",
        month: "short",
        year: "numeric",
    });
};

const formatFullDate = (dateValue) => {
    if (!dateValue) return "Date unavailable";

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) return "Date unavailable";

    return date.toLocaleString(undefined, {
        day: "numeric",
        month: "long",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
    });
};

const getStatusStyle = (status) => {
    switch (String(status || "").toLowerCase()) {
        case "pending":
            return {
                label: "Pending",
                className: "bg-amber-500/10 text-amber-600",
                icon: Clock3,
            };

        case "open":
            return {
                label: "Open",
                className: "bg-blue-500/10 text-blue-500",
                icon: CircleDot,
            };

        case "resolved":
            return {
                label: "Resolved",
                className: "bg-emerald-500/10 text-emerald-600",
                icon: CheckCircle2,
            };

        default:
            return {
                label: status || "Unknown",
                className: "bg-surface-hover text-muted",
                icon: CircleDot,
            };
    }
};

const getTypeLabel = (type) =>
    String(type).toLowerCase() === "complaint" ? "Complaint" : "Enquiry";

function StatusBadge({ status }) {
    const config = getStatusStyle(status);
    const Icon = config.icon;

    return (
        <span
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium capitalize ${config.className}`}
        >
            <Icon size={12} />
            {config.label}
        </span>
    );
}

function EmptyState({ search, statusFilter }) {
    const hasFilters = search.trim() || statusFilter !== "all";

    return (
        <div className="flex min-h-75 flex-col items-center justify-center px-5 py-12 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-accent-soft text-accent">
                <Inbox size={25} />
            </div>

            <h3 className="mt-4 text-sm font-semibold text-ink">
                {hasFilters
                    ? "No matching support requests"
                    : "No support requests yet"}
            </h3>

            <p className="mt-2 max-w-sm text-sm leading-6 text-muted">
                {hasFilters
                    ? "Try changing your search or status filter to find what you're looking for."
                    : "All your support requests will appear here once you submit an enquiry or complaint."}
            </p>
        </div>
    );
}

function SupportDetailsModal({ item, onClose }) {
    if (!item) return null;

    const isComplaint = item.type === "complaint";
    const hasReply = Boolean(item.admin_reply?.trim());

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) onClose();
            }}
            onKeyDown={(event) => {
                if (event.key === "Escape") onClose();
            }}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="support-detail-title"
                className="my-auto w-full max-w-xl overflow-hidden rounded-2xl border border-line bg-surface"
            >
                <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-5 sm:px-6">
                    <div className="min-w-0">
                        <div className="mb-2 flex flex-wrap items-center gap-2">
                            <span
                                className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                                    isComplaint
                                        ? "bg-red-500/10 text-red-500"
                                        : "bg-accent-soft text-accent"
                                }`}
                            >
                                {getTypeLabel(item.type)}
                            </span>

                            <StatusBadge status={item.status} />
                        </div>

                        <h2
                            id="support-detail-title"
                            className="wrap-break-word text-lg font-semibold text-ink"
                        >
                            {item.subject}
                        </h2>

                        <p className="mt-1 text-xs text-muted">
                            Submitted {formatFullDate(item.created_at)}
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close details"
                        className="shrink-0 rounded-lg p-2 text-muted transition hover:bg-surface-hover hover:text-ink"
                    >
                        <X size={19} />
                    </button>
                </div>

                <div className="space-y-5 p-5 sm:p-6">
                    <section>
                        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">
                            Your message
                        </h3>

                        <div className="rounded-xl border border-line bg-canvas p-4">
                            <p className="whitespace-pre-wrap wrap-break-word text-sm leading-7 text-ink">
                                {item.message}
                            </p>
                        </div>
                    </section>

                    <section>
                        <div className="mb-2 flex items-center gap-2">
                            <MessageCircle
                                size={15}
                                className="text-accent"
                            />
                            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">
                                Admin response
                            </h3>
                        </div>

                        <div className="rounded-xl border border-line bg-canvas p-4">
                            {hasReply ? (
                                <p className="whitespace-pre-wrap wrap-break-word text-sm leading-7 text-ink">
                                    {item.admin_reply}
                                </p>
                            ) : (
                                <div className="flex items-start gap-3">
                                    <Clock3
                                        size={17}
                                        className="mt-0.5 shrink-0 text-muted"
                                    />

                                    <p className="text-sm leading-6 text-muted">
                                        No reply yet. Our support team will
                                        respond as soon as possible.
                                    </p>
                                </div>
                            )}
                        </div>
                    </section>
                </div>

                <div className="border-t border-line px-5 py-4 sm:px-6">
                    <button
                        type="button"
                        onClick={onClose}
                        className="w-full rounded-lg border border-line px-4 py-3 text-sm font-semibold text-ink transition hover:bg-surface-hover"
                    >
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
}

export default function TrackSupport() {
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");

    const [supportItems, setSupportItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");

    const [selectedItem, setSelectedItem] = useState(null);

    const fetchSupportItems = useCallback(async (isRefresh = false) => {
        if (isRefresh) {
            setRefreshing(true);
        } else {
            setLoading(true);
        }

        setError("");

        try {
            const response = await api.get("/pages/support");
            const items = extractSupportItems(response);

            setSupportItems(items);
        } catch (requestError) {
            setError(
                requestError?.response?.data?.message ||
                requestError?.message ||
                "Unable to load your support requests. Please try again."
            );
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        fetchSupportItems();
    }, [fetchSupportItems]);

    const filteredData = useMemo(() => {
        const query = search.trim().toLowerCase();

        return supportItems.filter((item) => {
            const matchesSearch =
                !query ||
                item.subject?.toLowerCase().includes(query) ||
                item.message?.toLowerCase().includes(query) ||
                item.admin_reply?.toLowerCase().includes(query) ||
                item.ticketId?.toLowerCase().includes(query);

            const matchesStatus =
                statusFilter === "all" ||
                String(item.status).toLowerCase() === statusFilter;

            return matchesSearch && matchesStatus;
        });
    }, [search, statusFilter, supportItems]);

    const statusCounts = useMemo(() => {
        return supportItems.reduce(
            (counts, item) => {
                const status = String(item.status || "").toLowerCase();

                counts.all += 1;

                if (Object.hasOwn(counts, status)) {
                    counts[status] += 1;
                }

                return counts;
            },
            {
                all: 0,
                pending: 0,
                open: 0,
                resolved: 0,
            }
        );
    }, [supportItems]);

    return (
        <div className="min-h-screen bg-surface">
            <DashboardHeader title="Track Support" subtitle="View and manage your support requests."  showBackButton/>
            <div className="min-w-0 px-4 py-6 sm:px-6 lg:px-8">
                <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                    <div>
                        <div className="flex items-center gap-2 text-sm text-muted">
                            <span>Help & Support</span>
                            <span>/</span>
                            <span className="text-ink">Track Support</span>
                        </div>
                        <h1 className="mt-3 text-2xl font-semibold tracking-tight text-ink">
                            Track Support
                        </h1>
                        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
                            View your enquiries and complaints, check their
                            progress, and read responses from our support team.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => fetchSupportItems(true)}
                        disabled={refreshing || loading}
                        className="inline-flex items-center justify-center gap-2 self-start rounded-lg border border-line bg-surface px-4 py-2.5 text-sm font-medium text-ink transition hover:bg-surface-hover disabled:cursor-not-allowed disabled:opacity-50 sm:self-auto"
                    >
                        <RefreshCw
                            size={15}
                            className={refreshing ? "animate-spin" : ""}
                        />
                        Refresh
                    </button>
                </div>
                <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {STATUS_FILTERS.map((status) => {
                        const active = statusFilter === status;
                        return (
                            <button
                                key={status}
                                type="button"
                                onClick={() => setStatusFilter(status)}
                                className={`rounded-xl border p-4 text-left transition ${
                                    active
                                        ? "border-accent bg-accent-soft"
                                        : "border-line bg-surface hover:bg-surface-hover"
                                }`}
                            >
                                <p className="text-xs font-medium capitalize text-muted">
                                    {status === "all" ? "All requests" : status}
                                </p>
                                <p className="mt-2 text-xl font-semibold tabular-nums text-ink">
                                    {statusCounts[status]}
                                </p>
                            </button>
                        );
                    })}
                </div>
                <div className="overflow-hidden rounded-xl border border-line bg-surface">
                    <div className="border-b border-line p-4 sm:p-5">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                            <div>
                                <h2 className="text-sm font-semibold text-ink">
                                    Your support requests
                                </h2>
                                <p className="mt-1 text-xs text-muted">
                                    {filteredData.length}{" "}
                                    {filteredData.length === 1
                                        ? "request"
                                        : "requests"}{" "}
                                    found
                                </p>
                            </div>
                            <div className="relative w-full sm:max-w-xs">
                                <Search
                                    size={17}
                                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
                                />
                                <input
                                    type="search"
                                    value={search}
                                    onChange={(event) =>
                                        setSearch(event.target.value)
                                    }
                                    placeholder="Search support..."
                                    className="w-full rounded-lg border border-line bg-canvas py-2.5 pl-10 pr-4 text-sm text-ink outline-none transition placeholder:text-muted focus:border-accent focus:ring-2 focus:ring-accent/15"
                                />
                            </div>
                        </div>
                        <div className="mt-4 flex flex-wrap gap-2">
                            {STATUS_FILTERS.map((status) => {
                                const active = statusFilter === status;
                                return (
                                    <button
                                        key={status}
                                        type="button"
                                        onClick={() => setStatusFilter(status)}
                                        className={`rounded-full px-3.5 py-1.5 text-xs font-medium capitalize transition ${
                                            active
                                                ? "bg-accent text-white"
                                                : "bg-canvas text-muted hover:bg-surface-hover hover:text-ink"
                                        }`}
                                    >
                                        {status === "all"
                                            ? "All"
                                            : status}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                    {loading ? (
                        <div className="flex min-h-75 items-center justify-center">
                            <LoaderCircle
                                size={26}
                                className="animate-spin text-accent"
                            />
                        </div>
                    ) : error ? (
                        <div className="flex min-h-75 flex-col items-center justify-center px-5 text-center">
                            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-500/10 text-red-500">
                                <AlertCircle size={22} />
                            </div>
                            <h3 className="mt-4 text-sm font-semibold text-ink">
                                Couldn't load support requests
                            </h3>
                            <p className="mt-2 max-w-sm text-sm leading-6 text-muted">
                                {error}
                            </p>
                            <button
                                type="button"
                                onClick={() => fetchSupportItems()}
                                className="mt-5 rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
                            >
                                Try again
                            </button>
                        </div>
                    ) : filteredData.length === 0 ? (
                        <EmptyState
                            search={search}
                            statusFilter={statusFilter}
                        />
                    ) : (
                        <div className="divide-y divide-line">
                            {filteredData.map((item, index) => {
                                const isComplaint = item.type === "complaint";
                                const hasReply = Boolean(
                                    item.admin_reply?.trim()
                                );
                                return (
                                    <button
                                        key={
                                            item.ticketId ||
                                            item._id ||
                                            item.id ||
                                            `${item.created_at}-${index}`
                                        }
                                        type="button"
                                        onClick={() => setSelectedItem(item)}
                                        className="group flex w-full flex-col gap-3 px-4 py-5 text-left transition hover:bg-surface-hover sm:px-5"
                                    >
                                        <div className="flex items-start gap-3">
                                            <div
                                                className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
                                                    isComplaint
                                                        ? "bg-red-500/10 text-red-500"
                                                        : "bg-accent-soft text-accent"
                                                }`}
                                            >
                                                {isComplaint ? (
                                                    <MessageSquareWarning size={19} />
                                                ) : (
                                                    <MessageCircle size={19} />
                                                )}
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                                                    <h3 className="truncate text-sm font-semibold text-ink">
                                                        {item.subject || "Untitled request"}
                                                    </h3>
                                                    <StatusBadge
                                                        status={item.status}
                                                    />
                                                </div>
                                                <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
                                                    <span>
                                                        {getTypeLabel(item.type)}
                                                    </span>
                                                    {item.ticketId && (
                                                        <>
                                                            <span>·</span>
                                                            <span>
                                                                Ticket #{item.ticketId}
                                                            </span>
                                                        </>
                                                    )}
                                                    <span>·</span>
                                                    <span>
                                                        {formatRelativeTime(
                                                            item.created_at
                                                        )}
                                                    </span>
                                                </div>
                                            </div>
                                            <ChevronRight
                                                size={17}
                                                className="mt-1 shrink-0 text-muted transition group-hover:translate-x-1 group-hover:text-ink"
                                            />
                                        </div>
                                        <p className="line-clamp-2 pl-13 text-sm leading-6 text-muted">
                                            {item.message}
                                        </p>
                                        {hasReply && (
                                            <div className="ml-13 flex items-start gap-2 rounded-lg bg-accent-soft px-3 py-2.5">
                                                <MessageCircle
                                                    size={14}
                                                    className="mt-0.5 shrink-0 text-accent"
                                                />
                                                <div className="min-w-0">
                                                    <p className="text-xs font-semibold text-accent">
                                                        Admin response
                                                    </p>
                                                    <p className="mt-1 line-clamp-1 text-xs leading-5 text-muted">
                                                        {item.admin_reply}
                                                    </p>
                                                </div>
                                            </div>
                                        )}
                                    </button>
                                );
                            })}
                        </div>
                    )}
                </div>
                {selectedItem && (
                    <SupportDetailsModal
                        item={selectedItem}
                        onClose={() => setSelectedItem(null)}
                    />
                )}
            </div>
        </div>
    );
}
