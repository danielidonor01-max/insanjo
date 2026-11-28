
import { useCallback, useRef, useState } from "react";
import {
    Activity,
    ChevronLeft,
    ChevronRight,
    Eye,
    EyeOff,
    TrendingDown,
    TrendingUp,
} from "lucide-react";

import { formatCurrency } from "../../../utils/vendor/currency";

const METRICS = [
    {
        key: "daily",
        title: "Daily sales",
        background: "#044395",
    }, {
        key: "weekly",
        title: "Weekly sales",
        background: "#558FD3",
    },

    {
        key: "monthly",
        title: "Monthly sales",
        background: "#3CC88D",
    },
];

function SalesMetricCard({
    metric,
    currency,
    hidden,
    onToggleHidden,
}) {
    const isPositive = metric.change >= 0;
    const TrendIcon = isPositive ? TrendingUp : TrendingDown;

    return (
        <div
            className="relative flex min-h-47.5 w-full flex-col justify-between overflow-hidden rounded-2xl p-5 text-white sm:min-h-52.5 sm:p-6"
            style={{ backgroundColor: metric.background }}
        >
            <div className="pointer-events-none absolute -right-10 -top-16 h-44 w-44 rounded-full border border-white/10" />
            <div className="pointer-events-none absolute -right-2 -top-8 h-28 w-28 rounded-full border border-white/10" />

            <div className="relative flex items-center justify-between gap-3">
                <div>
                    <p className="text-sm font-medium text-white/85">
                        {metric.title}
                    </p>

                    <p className="mt-1 text-xs text-white/65">
                        Business revenue
                    </p>
                </div>

                <button
                    type="button"
                    onClick={onToggleHidden}
                    aria-label={hidden ? "Show sales amounts" : "Hide sales amounts"}
                    title={hidden ? "Show amounts" : "Hide amounts"}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/20 bg-white/10 transition-colors hover:bg-white/20"
                >
                    {hidden ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
            </div>

            <div className="relative">
                <p className="wrap-break-word text-2xl font-semibold tracking-tight sm:text-3xl">
                    {hidden ? "••••••••" : formatCurrency(metric.total, currency)}
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-xs font-semibold">
                        <TrendIcon size={13} />
                        {hidden ? "••••" : `${Math.abs(metric.change).toFixed(2)}%`}
                    </span>

                    <span className="text-xs text-white/75">
                        {isPositive ? "Increase" : "Decrease"} from previous period
                    </span>
                </div>
            </div>
        </div>
    );
}

export default function SalesMetricsCarousel({
    analytics,
    currency,
}) {
    const carouselRef = useRef(null);
    const [activeMetric, setActiveMetric] = useState(0);
    const [metricsHidden, setMetricsHidden] = useState(false);

    const metrics = METRICS.map((item) => ({
        ...item,
        total: analytics?.[`${item.key}Total`] ?? 0,
        change: analytics?.[`${item.key}Change`] ?? 0,
    }));

    const handleScroll = useCallback(() => {
        const element = carouselRef.current;

        if (!element) return;

        const index = Math.round(
            element.scrollLeft / element.clientWidth
        );

        setActiveMetric(
            Math.max(0, Math.min(index, metrics.length - 1))
        );
    }, [metrics.length]);

    const goToMetric = useCallback(
        (index) => {
            const element = carouselRef.current;

            if (!element) return;

            const nextIndex = Math.max(
                0,
                Math.min(index, metrics.length - 1)
            );

            element.scrollTo({
                left: element.clientWidth * nextIndex,
                behavior: "smooth",
            });

            setActiveMetric(nextIndex);
        },
        [metrics.length]
    );

    const toggleHidden = useCallback(() => {
        setMetricsHidden((previous) => !previous);
    }, []);

    return (
        <section className="mb-9">
            {/* <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-ink">
            Business overview
          </h2>

          <p className="mt-1 text-sm text-muted">
            Keep track of your business performance.
          </p>
        </div>

        <span className="hidden items-center gap-1.5 text-xs text-muted sm:inline-flex">
          <Activity size={14} />
          Sales performance
        </span>
      </div> */}

            {/* Mobile carousel */}
            <div
                ref={carouselRef}
                onScroll={handleScroll}
                className="flex snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain scroll-smooth pb-2 scrollbar-none [&::-webkit-scrollbar]:hidden lg:hidden"
            >
                {metrics.map((metric) => (
                    <div
                        key={metric.key}
                        className="w-full min-w-full snap-center"
                    >
                        <SalesMetricCard
                            metric={metric}
                            currency={currency}
                            hidden={metricsHidden}
                            onToggleHidden={toggleHidden}
                        />
                    </div>
                ))}
            </div>

            {/* Desktop cards */}
            <div className="hidden grid-cols-3 gap-4 lg:grid">
                {metrics.map((metric) => (
                    <SalesMetricCard
                        key={metric.key}
                        metric={metric}
                        currency={currency}
                        hidden={metricsHidden}
                        onToggleHidden={toggleHidden}
                    />
                ))}
            </div>

            {/* Mobile navigation */}
            <div className="mt-3 lg:hidden">
                <div className="flex items-center justify-between">
                    <button
                        type="button"
                        onClick={() => goToMetric(activeMetric - 1)}
                        disabled={activeMetric === 0}
                        aria-label="Previous sales metric"
                        className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-surface text-muted transition-colors hover:text-ink disabled:cursor-not-allowed disabled:opacity-30"
                    >
                        <ChevronLeft size={18} />
                    </button>

                    <div className="flex items-center gap-2">
                        {metrics.map((metric, index) => (
                            <button
                                key={metric.key}
                                type="button"
                                onClick={() => goToMetric(index)}
                                aria-label={`Show ${metric.title}`}
                                className={`h-2 rounded-full transition-all duration-300 ${activeMetric === index
                                        ? "w-6 bg-accent"
                                        : "w-2 bg-line-strong"
                                    }`}
                            />
                        ))}
                    </div>

                    <button
                        type="button"
                        onClick={() => goToMetric(activeMetric + 1)}
                        disabled={activeMetric === metrics.length - 1}
                        aria-label="Next sales metric"
                        className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-surface text-muted transition-colors hover:text-ink disabled:cursor-not-allowed disabled:opacity-30"
                    >
                        <ChevronRight size={18} />
                    </button>
                </div>


            </div>
        </section>
    );
}
