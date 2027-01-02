
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useNavigate } from "react-router-dom";
import {
  Activity as ActivityIcon,
  AlertCircle,
  ArrowRight,
  CalendarDays,
  Check,
  Clock3,
  Eye,
  Package,
  PackagePlus,
  Pencil,
  RefreshCw,
  Search,
  ShoppingBag,
  Store,
  Trash2,
  X,
} from "lucide-react";

import DashboardHeader from "../../components/vendor/dashboard/DashboardHeader";
import {
  clearVendorHistory,
  fetchVendorHistory,
  removeVendorHistoryEntry,
} from "../../services/vendorHistory";

const PAGE_SIZE = 20;

const ACTIVITY_CONFIG = {
  sale: {
    label: "Sale recorded",
    icon: ShoppingBag,
    color: "text-emerald-600 dark:text-emerald-400",
    background: "bg-emerald-500/10",
  },
  sales: {
    label: "Sale recorded",
    icon: ShoppingBag,
    color: "text-emerald-600 dark:text-emerald-400",
    background: "bg-emerald-500/10",
  },
  low_stock: {
    label: "Low stock",
    icon: AlertCircle,
    color: "text-amber-600 dark:text-amber-400",
    background: "bg-amber-500/10",
  },
  out_of_stock: {
    label: "Out of stock",
    icon: AlertCircle,
    color: "text-red-600 dark:text-red-400",
    background: "bg-red-500/10",
  },
  product_added: {
    label: "Product added",
    icon: PackagePlus,
    color: "text-blue-600 dark:text-blue-400",
    background: "bg-blue-500/10",
  },
  product_updated: {
    label: "Product updated",
    icon: Pencil,
    color: "text-violet-600 dark:text-violet-400",
    background: "bg-violet-500/10",
  },
  product_deleted: {
    label: "Product deleted",
    icon: Trash2,
    color: "text-red-600 dark:text-red-400",
    background: "bg-red-500/10",
  },
  product_view: {
    label: "Product viewed",
    icon: Eye,
    color: "text-blue-600 dark:text-blue-400",
    background: "bg-blue-500/10",
  },
  store_view: {
    label: "Store viewed",
    icon: Store,
    color: "text-cyan-600 dark:text-cyan-400",
    background: "bg-cyan-500/10",
  },
};

const getActivityConfig = (type) => {
  const normalized = String(type || "").toLowerCase();

  return (
    ACTIVITY_CONFIG[normalized] || {
      label: normalized
        ? normalized.replace(/[_-]/g, " ")
        : "Activity",
      icon: ActivityIcon,
      color: "text-accent",
      background: "bg-accent-soft",
    }
  );
};

const getDateKey = (date) => {
  const value = new Date(date);

  if (Number.isNaN(value.getTime())) return "";

  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, "0");
  const day = String(value.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const getDateLabel = (date) => {
  const dateKey = getDateKey(date);
  const today = getDateKey(new Date());

  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);

  if (dateKey === today) return "Today";
  if (dateKey === getDateKey(yesterdayDate)) return "Yesterday";

  return new Date(date).toLocaleDateString("en-NG", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
};

const formatTime = (date) =>
  new Date(date).toLocaleTimeString("en-NG", {
    hour: "numeric",
    minute: "2-digit",
  });

const formatFullDate = (date) =>
  new Date(date).toLocaleDateString("en-NG", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

const getRelativeTime = (date) => {
  const seconds = Math.max(
    0,
    Math.floor((Date.now() - new Date(date).getTime()) / 1000),
  );

  if (seconds < 60) return "Just now";

  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;

  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;

  return formatFullDate(date);
};

const getActivityDestination = (activity) => {
  if (!activity?.itemPublicId) return null;

  if (activity.itemType === "product") {
    return `/vendor/products/${encodeURIComponent(
      activity.itemPublicId,
    )}`;
  }

  if (activity.itemType === "store") {
    return "/vendor/business-profile";
  }

  return null;
};

const getMetadataEntries = (metadata) => {
  if (
    !metadata ||
    typeof metadata !== "object" ||
    Array.isArray(metadata)
  ) {
    return [];
  }

  return Object.entries(metadata).filter(
    ([, value]) =>
      value !== null &&
      value !== undefined &&
      typeof value !== "object",
  );
};

function ActivitySkeleton() {
  return (
    <div className="space-y-4">
      {[1, 2, 3].map((group) => (
        <div
          key={group}
          className="overflow-hidden rounded-2xl border border-line bg-surface"
        >
          <div className="h-12 animate-pulse border-b border-line bg-surface-hover" />

          <div className="space-y-5 p-4 sm:p-5">
            {[1, 2, 3].map((item) => (
              <div key={item} className="flex gap-3">
                <div className="h-11 w-11 shrink-0 animate-pulse rounded-xl bg-surface-hover" />

                <div className="min-w-0 flex-1 space-y-2 py-1">
                  <div className="h-3.5 w-2/3 animate-pulse rounded bg-surface-hover" />
                  <div className="h-3 w-1/2 animate-pulse rounded bg-surface-hover" />
                </div>

                <div className="h-3 w-12 animate-pulse rounded bg-surface-hover" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function ConfirmModal({
  title,
  description,
  confirmLabel,
  loading,
  onConfirm,
  onClose,
  danger = true,
}) {
  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !loading) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="activity-confirm-title"
        className="w-full max-w-sm rounded-2xl border border-line bg-surface p-5 shadow-xl"
      >
        <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-red-500/10 text-red-500">
          <Trash2 size={20} />
        </div>

        <h2
          id="activity-confirm-title"
          className="text-base font-semibold text-ink"
        >
          {title}
        </h2>

        <p className="mt-2 text-sm leading-6 text-muted">
          {description}
        </p>

        <div className="mt-6 flex gap-3">
          <button
            type="button"
            disabled={loading}
            onClick={onClose}
            className="flex-1 rounded-xl border border-line px-4 py-2.5 text-sm font-medium text-ink transition hover:bg-surface-hover disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className={`flex-1 rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition disabled:opacity-60 ${
              danger
                ? "bg-red-500 hover:bg-red-600"
                : "bg-accent hover:opacity-90"
            }`}
          >
            {loading ? "Please wait..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

function ActivityDetailsModal({
  activity,
  onClose,
  onDelete,
  deleting,
  onNavigate,
}) {
  if (!activity) return null;

  const config = getActivityConfig(activity.type);
  const Icon = config.icon;
  const destination = getActivityDestination(activity);
  const metadata = getMetadataEntries(activity.metadata);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="activity-details-title"
        className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-2xl border border-line bg-surface shadow-xl"
      >
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2
            id="activity-details-title"
            className="font-semibold text-ink"
          >
            Activity details
          </h2>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close details"
            className="rounded-lg p-2 text-muted transition hover:bg-surface-hover hover:text-ink"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-5">
          <div className="flex items-start gap-4">
            {activity.image ? (
              <img
                src={activity.image}
                alt={activity.name || "Activity"}
                className="h-14 w-14 shrink-0 rounded-xl border border-line object-cover"
              />
            ) : (
              <div
                className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-xl ${config.background} ${config.color}`}
              >
                <Icon size={23} />
              </div>
            )}

            <div className="min-w-0 flex-1">
              <span
                className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium capitalize ${config.background} ${config.color}`}
              >
                {config.label}
              </span>

              <h3 className="mt-2 break-words text-base font-semibold text-ink">
                {activity.name || config.label}
              </h3>

              {activity.description && (
                <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-muted">
                  {activity.description}
                </p>
              )}
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-canvas p-3">
              <div className="flex items-center gap-2 text-muted">
                <CalendarDays size={14} />
                <span className="text-xs">Date</span>
              </div>

              <p className="mt-1.5 text-sm font-medium text-ink">
                {formatFullDate(activity.createdAt)}
              </p>
            </div>

            <div className="rounded-xl bg-canvas p-3">
              <div className="flex items-center gap-2 text-muted">
                <Clock3 size={14} />
                <span className="text-xs">Time</span>
              </div>

              <p className="mt-1.5 text-sm font-medium text-ink">
                {formatTime(activity.createdAt)}
              </p>
            </div>
          </div>

          {activity.itemType && (
            <div className="mt-4 flex items-center justify-between border-b border-line pb-4">
              <span className="text-sm text-muted">Item type</span>
              <span className="text-sm font-medium capitalize text-ink">
                {activity.itemType}
              </span>
            </div>
          )}

          {metadata.length > 0 && (
            <div className="mt-5">
              <h4 className="mb-3 text-sm font-semibold text-ink">
                Additional information
              </h4>

              <div className="space-y-3">
                {metadata.map(([key, value]) => (
                  <div
                    key={key}
                    className="flex items-start justify-between gap-4"
                  >
                    <span className="text-sm capitalize text-muted">
                      {key.replace(/[_-]/g, " ")}
                    </span>

                    <span className="max-w-[60%] break-words text-right text-sm font-medium text-ink">
                      {String(value)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="mt-6 flex flex-col gap-3">
            {destination && (
              <button
                type="button"
                onClick={() => onNavigate(destination)}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-3 text-sm font-semibold text-white transition hover:opacity-90"
              >
                {activity.itemType === "product"
                  ? "View product"
                  : "View business profile"}
                <ArrowRight size={16} />
              </button>
            )}

            <button
              type="button"
              disabled={deleting}
              onClick={() => onDelete(activity)}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-line px-4 py-3 text-sm font-medium text-red-500 transition hover:bg-red-500/5 disabled:opacity-50"
            >
              <Trash2 size={16} />
              Remove activity
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

const Activity = () => {
  const navigate = useNavigate();

  const [activities, setActivities] = useState([]);
  const [nextCursor, setNextCursor] = useState(null);

  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [selectedDate, setSelectedDate] = useState("");

  const [selectedActivity, setSelectedActivity] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  const observerRef = useRef(null);
  const loadingMoreRef = useRef(false);

  const loadActivities = useCallback(
    async ({ reset = false, refresh = false } = {}) => {
      if (!reset && (loadingMoreRef.current || nextCursor == null)) {
        return;
      }

      if (reset) {
        setError("");
        if (refresh) setRefreshing(true);
        else setLoading(true);
      } else {
        loadingMoreRef.current = true;
        setLoadingMore(true);
      }

      try {
        const result = await fetchVendorHistory({
          limit: PAGE_SIZE,
          cursor: reset ? undefined : nextCursor,
        });

        if (!result.success) {
          setError(result.message || "Unable to load activity.");
          return;
        }

        const response = result.data || {};
        const incoming = Array.isArray(response.items)
          ? response.items
          : [];

        setActivities((previous) => {
          if (reset) return incoming;

          const existingIds = new Set(
            previous.map((item) => item.id),
          );

          return [
            ...previous,
            ...incoming.filter((item) => !existingIds.has(item.id)),
          ];
        });

        setNextCursor(response.nextCursor ?? null);
        setError("");
      } catch {
        setError("Something went wrong while loading activity.");
      } finally {
        setLoading(false);
        setRefreshing(false);
        setLoadingMore(false);
        loadingMoreRef.current = false;
      }
    },
    [nextCursor],
  );

  useEffect(() => {
    loadActivities({ reset: true });
    // Initial request only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const lastActivityRef = useCallback(
    (node) => {
      if (loading || loadingMore) return;

      if (observerRef.current) {
        observerRef.current.disconnect();
      }

      observerRef.current = new IntersectionObserver(
        (entries) => {
          if (entries[0]?.isIntersecting && nextCursor != null) {
            loadActivities();
          }
        },
        { rootMargin: "160px" },
      );

      if (node) observerRef.current.observe(node);
    },
    [loading, loadingMore, nextCursor, loadActivities],
  );

  useEffect(
    () => () => {
      observerRef.current?.disconnect();
    },
    [],
  );

  const filteredActivities = useMemo(() => {
    const query = search.trim().toLowerCase();

    return activities.filter((activity) => {
      const matchesSearch =
        !query ||
        [activity.name, activity.description, activity.type]
          .filter(Boolean)
          .some((value) =>
            String(value).toLowerCase().includes(query),
          );

      const matchesDate =
        !selectedDate ||
        getDateKey(activity.createdAt) === selectedDate;

      return matchesSearch && matchesDate;
    });
  }, [activities, search, selectedDate]);

  const groupedActivities = useMemo(() => {
    const groups = new Map();

    filteredActivities.forEach((activity) => {
      const key = getDateKey(activity.createdAt);

      if (!groups.has(key)) {
        groups.set(key, {
          label: getDateLabel(activity.createdAt),
          items: [],
        });
      }

      groups.get(key).items.push(activity);
    });

    return Array.from(groups.entries()).map(([key, group]) => ({
      key,
      ...group,
    }));
  }, [filteredActivities]);

  const handleDelete = async (activity) => {
    setActionLoading(true);

    const result = await removeVendorHistoryEntry(activity.id);

    if (!result.success) {
      setError(result.message || "Failed to remove activity.");
      setActionLoading(false);
      setConfirmAction(null);
      return;
    }

    setActivities((previous) =>
      previous.filter((item) => item.id !== activity.id),
    );

    setSelectedActivity(null);
    setConfirmAction(null);
    setActionLoading(false);
    setError("");
  };

  const handleClearAll = async () => {
    setActionLoading(true);

    const result = await clearVendorHistory();

    if (!result.success) {
      setError(result.message || "Failed to clear activity.");
      setActionLoading(false);
      setConfirmAction(null);
      return;
    }

    setActivities([]);
    setNextCursor(null);
    setSelectedActivity(null);
    setConfirmAction(null);
    setActionLoading(false);
    setError("");
  };

  const clearFilters = () => {
    setSearch("");
    setSelectedDate("");
  };

  const hasFilters = Boolean(search || selectedDate);

  return (
    <div className="min-h-dvh bg-surface">
      <DashboardHeader title="Activity" showBackButton />

      <main className="mx-auto w-full max-w-7xl px-4 pb-12 pt-7 sm:px-6 lg:px-8 lg:pt-9">
        <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
    

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => loadActivities({ reset: true, refresh: true })}
              disabled={loading || refreshing}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm font-medium text-ink transition hover:bg-surface-hover disabled:opacity-50"
            >
              <RefreshCw
                size={15}
                className={refreshing ? "animate-spin" : ""}
              />
              Refresh
            </button>

            {activities.length > 0 && (
              <button
                type="button"
                onClick={() => setConfirmAction({ type: "clear" })}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-line px-3.5 py-2.5 text-sm font-medium text-red-500 transition hover:bg-red-500/5"
              >
                <Trash2 size={15} />
                <span className="hidden sm:inline">Clear all</span>
              </button>
            )}
          </div>
        </div>

        {error && (
          <div className="mb-5 flex items-start gap-3 rounded-xl bg-red-500/5 px-4 py-3.5">
            <AlertCircle
              size={18}
              className="mt-0.5 shrink-0 text-red-500"
            />

            <div className="min-w-0 flex-1">
              <p className="text-sm text-ink">{error}</p>

              <button
                type="button"
                onClick={() =>
                  loadActivities({
                    reset: true,
                    refresh: true,
                  })
                }
                className="mt-1 text-xs font-semibold text-red-500 hover:underline"
              >
                Try again
              </button>
            </div>

            <button
              type="button"
              onClick={() => setError("")}
              aria-label="Dismiss error"
              className="text-muted hover:text-ink"
            >
              <X size={16} />
            </button>
          </div>
        )}

        <div className="mb-6 grid gap-3 sm:grid-cols-[minmax(0,1fr)_220px_auto]">
          <div className="relative">
            <Search
              size={17}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
            />

            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search your activity..."
              className="h-11 w-full rounded-xl border border-line bg-surface pl-10 pr-4 text-sm text-ink outline-none transition placeholder:text-faint focus:border-accent"
            />
          </div>

          <div className="relative">
            <CalendarDays
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
            />

            <input
              type="date"
              value={selectedDate}
              onChange={(event) => setSelectedDate(event.target.value)}
              aria-label="Filter activity by date"
              className="h-11 w-full rounded-xl border border-line bg-surface pl-10 pr-3 text-sm text-ink outline-none transition focus:border-accent"
            />
          </div>

          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-line px-4 text-sm font-medium text-muted transition hover:bg-surface-hover hover:text-ink"
            >
              <X size={15} />
              Clear filters
            </button>
          )}
        </div>

        {loading ? (
          <ActivitySkeleton />
        ) : activities.length === 0 ? (
          <div className="flex min-h-[340px] flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-surface px-5 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-accent-soft text-accent">
              <ActivityIcon size={25} />
            </div>

            <h2 className="mt-5 text-base font-semibold text-ink">
              No activity yet
            </h2>

            <p className="mt-2 max-w-sm text-sm leading-6 text-muted">
              Your business activity will appear here as you use Insanjo.
            </p>
          </div>
        ) : filteredActivities.length === 0 ? (
          <div className="flex min-h-[280px] flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-surface px-5 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-surface-hover text-muted">
              <Search size={21} />
            </div>

            <h2 className="mt-4 text-base font-semibold text-ink">
              No matching activity
            </h2>

            <p className="mt-2 text-sm text-muted">
              Try a different search term or date.
            </p>

            <button
              type="button"
              onClick={clearFilters}
              className="mt-4 text-sm font-semibold text-accent  hover:underline"
            >
              Clear filters
            </button>
          </div>
        ) : (
          <div className="space-y-5">
            {groupedActivities.map((group, groupIndex) => (
              <section
                key={group.key}
                className="overflow-hidden rounded-2xl border border-line bg-surface"
              >
                <div className="flex items-center justify-between border-b border-line bg-canvas px-4 py-3.5 sm:px-5">
                  <h2 className="text-sm font-semibold text-ink">
                    {group.label}
                  </h2>

                  <span className="rounded-full bg-surface px-2.5 py-1 text-xs font-medium text-muted">
                    {group.items.length}{" "}
                    {group.items.length === 1 ? "activity" : "activities"}
                  </span>
                </div>

                <div className="divide-y divide-line">
                  {group.items.map((activity, itemIndex) => {
                    const config = getActivityConfig(activity.type);
                    const Icon = config.icon;

                    const isLast =
                      groupIndex === groupedActivities.length - 1 &&
                      itemIndex === group.items.length - 1;

                    return (
                      <button
                        key={activity.id}
                        ref={isLast ? lastActivityRef : undefined}
                        type="button"
                        onClick={() => setSelectedActivity(activity)}
                        className="group flex w-full items-start gap-3 px-4 py-4 text-left transition hover:bg-surface-hover sm:gap-4 sm:px-5"
                      >
                        {activity.image ? (
                          <img
                            src={activity.image}
                            alt=""
                            loading="lazy"
                            className="h-11 w-11 shrink-0 rounded-xl border border-line object-cover"
                          />
                        ) : (
                          <div
                            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${config.background} ${config.color}`}
                          >
                            <Icon size={19} />
                          </div>
                        )}

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                            <p className="text-sm font-semibold text-ink">
                              {activity.name || config.label}
                            </p>

                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${config.background} ${config.color}`}
                            >
                              {config.label}
                            </span>
                          </div>

                          {activity.description && (
                            <p className="mt-1 line-clamp-2 text-sm leading-5 text-muted">
                              {activity.description}
                            </p>
                          )}

                          <div className="mt-2 flex items-center gap-1.5 text-xs text-faint">
                            <Clock3 size={12} />
                            <span>{formatTime(activity.createdAt)}</span>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2 pt-1">
                          <span className="hidden text-xs text-faint sm:inline">
                            {getRelativeTime(activity.createdAt)}
                          </span>

                          <ArrowRight
                            size={16}
                            className="text-faint transition group-hover:translate-x-0.5 group-hover:text-accent"
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            ))}

            {loadingMore && (
              <div className="flex justify-center py-5">
                <RefreshCw
                  size={19}
                  className="animate-spin text-accent"
                />
              </div>
            )}

            {nextCursor == null && activities.length > 0 && (
              <p className="py-4 text-center text-xs text-faint">
                You've reached the end of your activity.
              </p>
            )}
          </div>
        )}
      </main>

      {selectedActivity && (
        <ActivityDetailsModal
          activity={selectedActivity}
          onClose={() => setSelectedActivity(null)}
          deleting={actionLoading}
          onNavigate={(destination) => navigate(destination)}
          onDelete={(activity) =>
            setConfirmAction({
              type: "delete",
              activity,
            })
          }
        />
      )}

      {confirmAction && (
        <ConfirmModal
          title={
            confirmAction.type === "clear"
              ? "Clear all activity?"
              : "Remove this activity?"
          }
          description={
            confirmAction.type === "clear"
              ? "This will permanently remove your entire activity history. This action cannot be undone."
              : "This activity will be permanently removed from your history."
          }
          confirmLabel={
            confirmAction.type === "clear"
              ? "Clear all"
              : "Remove activity"
          }
          loading={actionLoading}
          onClose={() => setConfirmAction(null)}
          onConfirm={() =>
            confirmAction.type === "clear"
              ? handleClearAll()
              : handleDelete(confirmAction.activity)
          }
        />
      )}
    </div>
  );
};

export default Activity;
