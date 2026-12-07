
import { useEffect, useId, useMemo, useState } from "react";
import {
    ArrowDownCircle,
    ArrowUpCircle,
    ChevronLeft,
    ChevronRight,
    Eye,
    EyeOff,
    TrendingDown,
    TrendingUp,
} from "lucide-react";
import {
    Area,
    AreaChart,
    CartesianGrid,
    ResponsiveContainer,
    Tooltip,
    XAxis,
} from "recharts";

import useCurrency from "../../../hooks/useCurrency";
import {
    buildSalesChartData,
    getCurrentPeriodSales,
} from "../../../utils/vendor/saleChartData";

const PERIODS = [
    { key: "daily", label: "Daily", salesLabel: "Today's " },
    { key: "weekly", label: "Weekly", salesLabel: "This week's " },
    { key: "monthly", label: "Monthly", salesLabel: "This month's" },
];

function SalesTooltip({ active, payload, label, currency, formatCurrency }) {
    if (!active || !payload?.length) return null;

    return (
        <div className="rounded-xl border border-line bg-surface px-3 py-2.5 shadow-lg">
            <p className="mb-1 text-xs text-muted">{label}</p>
            <p className="text-sm font-semibold text-ink">
                {formatCurrency(payload[0].value, currency)}
            </p>
        </div>
    );
}

function SalesChart({
    data,
    currency,
    formatCurrency,
    gradientId,
    loading,
}) {
    if (loading) {
        return (
            <div className="flex h-64 items-center justify-center rounded-xl bg-canvas/60 px-5 text-center lg:h-72">
                <p className="text-xs text-muted">
                    Updating chart currency...
                </p>
            </div>
        );
    }
    if (!data.length) {
        return (
            <div className="flex h-64 items-center justify-center rounded-xl bg-canvas/60 px-5 text-center lg:h-72">
                <div>
                    <p className="text-sm font-medium text-ink">
                        No chart data available
                    </p>
                    <p className="mt-1 text-xs text-muted">
                        Sales activity will appear here when data is available.
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="h-64 w-full min-w-0 lg:h-72">
            <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                    data={data}
                    margin={{ top: 12, right: 4, left: 4, bottom: 0 }}
                >
                    <defs>
                        <linearGradient
                            id={gradientId}
                            x1="0"
                            y1="0"
                            x2="0"
                            y2="1"
                        >
                            <stop
                                offset="0%"
                                stopColor="var(--color-accent)"
                                stopOpacity={0.3}
                            />
                            <stop
                                offset="95%"
                                stopColor="var(--color-accent)"
                                stopOpacity={0.015}
                            />
                        </linearGradient>
                    </defs>

                    <CartesianGrid
                        vertical={false}
                        stroke="var(--color-line)"
                        strokeDasharray="4 6"
                    />

                    <XAxis
                        dataKey="label"
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: "var(--color-muted)", fontSize: 11 }}
                        tickMargin={12}
                        minTickGap={24}
                    />

                    <Tooltip
                        content={
                            <SalesTooltip
                                currency={currency}
                                formatCurrency={formatCurrency}
                            />
                        }
                        cursor={{
                            stroke: "var(--color-accent)",
                            strokeOpacity: 0.2,
                            strokeDasharray: "4 4",
                        }}
                    />

                    <Area
                        type="monotone"
                        dataKey="value"
                        stroke="var(--color-accent)"
                        strokeWidth={2.5}
                        fill={`url(#${gradientId})`}
                        activeDot={{
                            r: 5,
                            fill: "var(--color-accent)",
                            stroke: "var(--color-surface)",
                            strokeWidth: 3,
                        }}
                        dot={false}
                        connectNulls
                        isAnimationActive
                        animationDuration={650}
                    />
                </AreaChart>
            </ResponsiveContainer>
        </div>
    );
}

export default function SalesChartSection({
    sales,
    analytics,
    currency = "NGN",
    baseCurrency = "NGN",
}) {
    const [convertedChartData, setConvertedChartData] = useState([]);
    const [chartConversionLoading, setChartConversionLoading] = useState(false);
    const [activePeriod, setActivePeriod] = useState("daily");
    const [amountHidden, setAmountHidden] = useState(false);
    const [convertedAmount, setConvertedAmount] = useState(null);
    const [conversionLoading, setConversionLoading] = useState(false);

    const gradientId = useId().replace(/:/g, "");

    const { convertAmount, formatCurrency } = useCurrency(baseCurrency);

    const sourceCurrency = baseCurrency?.toUpperCase() || "NGN";
    const targetCurrency = currency?.toUpperCase() || sourceCurrency;

    const records = useMemo(() => {
        if (Array.isArray(sales)) return sales;
        if (Array.isArray(analytics?.sales)) return analytics.sales;
        return [];
    }, [sales, analytics?.sales]);

    const chartMetric = useMemo(
        () => buildSalesChartData(records, activePeriod),
        [records, activePeriod]
    );

    useEffect(() => {
        let active = true;

        const convertChartData = async () => {
            setChartConversionLoading(true);
            setConvertedChartData([]);

            try {
                if (sourceCurrency === targetCurrency) {
                    if (active) {
                        setConvertedChartData(chartMetric.data);
                    }
                    return;
                }

                const converted = await Promise.all(
                    chartMetric.data.map(async (item) => {
                        const value = await convertAmount(
                            item.value,
                            sourceCurrency,
                            targetCurrency
                        );

                        return {
                            ...item,
                            value: Number(value),
                        };
                    })
                );

                if (active) {
                    setConvertedChartData(converted);
                }
            } catch (error) {
                console.error("Failed to convert sales chart data:", error);

                if (active) {
                    setConvertedChartData([]);
                }
            } finally {
                if (active) {
                    setChartConversionLoading(false);
                }
            }
        };

        convertChartData();

        return () => {
            active = false;
        };
    }, [
        chartMetric.data,
        sourceCurrency,
        targetCurrency,
        convertAmount,
    ]);

    const headlineMetric = useMemo(
        () => getCurrentPeriodSales(records, activePeriod),
        [records, activePeriod]
    );

    useEffect(() => {
        let active = true;

        const convert = async () => {
            setConvertedAmount(null);

            if (sourceCurrency === targetCurrency) {
                setConvertedAmount(headlineMetric.total);
                setConversionLoading(false);
                return;
            }

            setConversionLoading(true);

            try {
                const result = await convertAmount(
                    headlineMetric.total,
                    sourceCurrency,
                    targetCurrency
                );

                if (active) {
                    setConvertedAmount(Number(result));
                }
            } catch (error) {
                console.error("Failed to convert sales amount:", error);

                if (active) {
                    setConvertedAmount(null);
                }
            } finally {
                if (active) {
                    setConversionLoading(false);
                }
            }
        };

        convert();

        return () => {
            active = false;
        };
    }, [
        headlineMetric.total,
        sourceCurrency,
        targetCurrency,
        convertAmount,
    ]);

    const activeIndex = PERIODS.findIndex(
        (period) => period.key === activePeriod
    );

    const activePeriodConfig = PERIODS[activeIndex];

    const hasComparison = headlineMetric.change !== null;
    const isPositive = hasComparison && headlineMetric.change >= 0;
    const TrendIcon = isPositive ? TrendingUp : TrendingDown;

    const amount =
        conversionLoading || convertedAmount === null
            ? "—"
            : formatCurrency(convertedAmount, targetCurrency);

    const selectPeriod = (key) => {
        setActivePeriod(key);
    };

    const navigatePeriod = (direction) => {
        const nextIndex = Math.max(
            0,
            Math.min(activeIndex + direction, PERIODS.length - 1)
        );

        setActivePeriod(PERIODS[nextIndex].key);
    };

    return (
        <section className="mb-8">
            <div className="overflow-hidden ">
                <div className="flex flex-col gap-5  ">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                        <div>
                            <h2 className="text-base font-semibold tracking-tight text-ink">
                                Sales performance
                            </h2>
                            <p className="mt-1 text-xs text-muted">
                                Track your business revenue over time
                            </p>
                        </div>

                        <div className="hidden md:flex items-center gap-1 bg-canvas rounded-full  p-1">
                            {PERIODS.map((period) => (
                                <button
                                    key={period.key}
                                    type="button"
                                    onClick={() => selectPeriod(period.key)}
                                    aria-pressed={activePeriod === period.key}
                                    className={`rounded-xl px-3 py-2 text-xs font-medium transition-colors ${activePeriod === period.key
                                        ? "bg-accent text-white "
                                        : "text-muted hover:text-ink"
                                        }`}
                                >
                                    {period.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="grid min-w-0 grid-cols-1 bg-canvas p-4 rounded-xl md:bg-transparent md:p-0 md:rounded-none items-start gap-7 lg:grid-cols-[minmax(220px,0.75fr)_minmax(0,1.6fr)] lg:gap-10">
                        <div className="min-w-0 flex flex-col justify-between h-full">
                            <div >

                                <span className="text-sm mt-5 font-medium text-muted">
                                    {activePeriodConfig.salesLabel} Revenue
                                </span>




                                <p className="mt-3 wrap-break-word text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
                                    {amountHidden ? "••••••••" : amount}
                                </p>

                                <div className="mt-4 flex flex-wrap items-center gap-2">
                                    {hasComparison ? (
                                        <>
                                            <span
                                                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${isPositive
                                                    ? " text-green-500"
                                                    : " text-red-500"
                                                    }`}
                                            >
                                                {isPositive ? <ArrowUpCircle size={13} /> : <ArrowDownCircle size={13} />}
                                                {amountHidden
                                                    ? "••••"
                                                    : `${Math.abs(headlineMetric.change).toFixed(2)}%`}
                                            </span>

                                            <span className="text-xs text-muted">
                                                {isPositive ? "Increase" : "Decrease"} from previous{" "}
                                                {activePeriod === "daily"
                                                    ? "day"
                                                    : activePeriod === "weekly"
                                                        ? "week"
                                                        : "month"}
                                            </span>
                                        </>
                                    ) : (
                                        <span className="text-xs text-muted">
                                            No previous-period data to compare
                                        </span>
                                    )}
                                </div>
                            </div>

                            <div>
                                <div className="flex w-max mt-2 items-center gap-1 bg-canvas rounded-full  p-1">
                                    {PERIODS.map((period) => (
                                        <button
                                            key={period.key}
                                            type="button"
                                            onClick={() => selectPeriod(period.key)}
                                            aria-pressed={activePeriod === period.key}
                                            className={`rounded-xl px-3 py-2 text-xs font-medium transition-colors ${activePeriod === period.key
                                                ? "bg-accent text-white "
                                                : "text-muted hover:text-ink"
                                                }`}
                                        >
                                            {period.label}
                                        </button>
                                    ))}
                                </div>

                                <p className="mt-5 text-[9px] leading-relaxed text-muted">
                                    Note: Net sales recorded for {activePeriod === "daily"
                                        ? "today"
                                        : activePeriod === "weekly"
                                            ? "this week"
                                            : "this month"}
                                    , after deducting returns.
                                </p>
                            </div>
                        </div>

                        <div className="min-w-0">
                            <SalesChart
                                data={convertedChartData}
                                currency={targetCurrency}
                                formatCurrency={formatCurrency}
                                gradientId={gradientId}
                                loading={chartConversionLoading}
                            />
                        </div>
                    </div>

                    <div className="flex items-center justify-between border-t border-line pt-4 lg:hidden">
                        <button
                            type="button"
                            onClick={() => navigatePeriod(-1)}
                            disabled={activeIndex === 0}
                            aria-label="Previous period"
                            className="flex h-9 w-9 items-center justify-center rounded-full border border-line text-muted transition-colors hover:bg-surface-hover disabled:cursor-not-allowed disabled:opacity-30"
                        >
                            <ChevronLeft size={18} />
                        </button>

                        <div className="flex items-center gap-2">
                            {PERIODS.map((period) => (
                                <button
                                    key={period.key}
                                    type="button"
                                    onClick={() => selectPeriod(period.key)}
                                    aria-label={`Show ${period.label} sales`}
                                    aria-pressed={activePeriod === period.key}
                                    className={`h-2 rounded-full transition-all ${activePeriod === period.key
                                        ? "w-6 bg-accent"
                                        : "w-2 bg-line-strong"
                                        }`}
                                />
                            ))}
                        </div>

                        <button
                            type="button"
                            onClick={() => navigatePeriod(1)}
                            disabled={activeIndex === PERIODS.length - 1}
                            aria-label="Next period"
                            className="flex h-9 w-9 items-center justify-center rounded-full border border-line text-muted transition-colors hover:bg-surface-hover disabled:cursor-not-allowed disabled:opacity-30"
                        >
                            <ChevronRight size={18} />
                        </button>
                    </div>
                </div>
            </div>
        </section>
    );
}
