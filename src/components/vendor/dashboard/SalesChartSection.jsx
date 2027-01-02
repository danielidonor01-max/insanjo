
import { useEffect, useId, useMemo, useState } from "react";
import {
    ArrowDownRight,
    ArrowUpRight,
    ChevronLeft,
    ChevronRight,
    Eye,
    EyeOff,
    TrendingUp,
} from "lucide-react";
import {
    Bar,
    BarChart,
    CartesianGrid,
    Legend,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";

import api from "../../../services/webApi";
import useCurrency from "../../../hooks/useCurrency";
import { getSalesPeriodData } from "../../../utils/vendor/saleChartData";

const PERIODS = [
    { key: "daily", label: "Daily", description: "Today" },
    { key: "weekly", label: "Weekly", description: "This week" },
    { key: "monthly", label: "Monthly", description: "This month" },
];

function startOfDay(date) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function startOfWeek(date) {
    const result = startOfDay(date);
    result.setDate(result.getDate() - ((result.getDay() + 6) % 7));
    return result;
}

function startOfMonth(date) {
    return new Date(date.getFullYear(), date.getMonth(), 1);
}

function getBucketDate(date, period) {
    if (period === "daily") return startOfDay(date);
    if (period === "weekly") return startOfWeek(date);
    return startOfMonth(date);
}

function getDateKey(date) {
    return [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, "0"),
        String(date.getDate()).padStart(2, "0"),
    ].join("-");
}

function parseTransactionDate(record) {
    const value = isReturn(record)
        ? record?.returnDate ?? record?.date
        : record?.saleDate ?? record?.date;

    if (!value) return null;

    const date = value instanceof Date ? value : new Date(value);
    return Number.isFinite(date.getTime()) ? date : null;
}

function isReturn(record) {
    return (
        record?.type === "return" ||
        record?.paymentType === "return" ||
        record?.returnId != null
    );
}

function isSale(record) {
    return record?.type === "sale" || record?.saleId != null;
}

/**
 * Adds transaction-level profit to the existing chart buckets.
 * Sale profit is authoritative. Returns only affect profit
 * when the return record itself contains a profit value.
 */
function addProfitToBuckets(chartData, records, period) {
    const profitByDate = new Map();

    for (const record of records) {
        if (!record || typeof record !== "object") continue;

        const sale = isSale(record);
        const returned = isReturn(record);

        if (!sale && !returned) continue;

        const date = parseTransactionDate(record);
        const profit = Number(record.profit);

        if (!date || !Number.isFinite(profit)) continue;

        const key = getDateKey(getBucketDate(date, period));
        const signedProfit = returned ? -Math.abs(profit) : profit;

        profitByDate.set(
            key,
            (profitByDate.get(key) ?? 0) + signedProfit
        );
    }

    return chartData.map((item) => {
        const date = item.date instanceof Date
            ? item.date
            : new Date(item.date);

        return {
            ...item,
            sales: Number(item.value) || 0,
            profit: profitByDate.get(getDateKey(date)) ?? 0,
        };
    });
}

function formatCompact(value, currency) {
    try {
        return new Intl.NumberFormat("en", {
            style: "currency",
            currency,
            notation: "compact",
            maximumFractionDigits: 1,
        }).format(value);
    } catch {
        return Number(value || 0).toLocaleString();
    }
}

function TrendIndicator({ value }) {
    if (value === null || value === undefined) {
        return (
            <span className="text-xs text-muted">
                No previous-period comparison
            </span>
        );
    }

    const positive = Number(value) >= 0;

    return (
        <span
            className={`inline-flex items-center gap-1 text-xs font-semibold ${
                positive ? "text-emerald-600" : "text-red-500"
            }`}
        >
            {positive ? (
                <ArrowUpRight size={14} />
            ) : (
                <ArrowDownRight size={14} />
            )}

            {Math.abs(Number(value)).toFixed(2)}%

            <span className="font-normal text-muted">
                vs previous period
            </span>
        </span>
    );
}

function MetricCard({
    label,
    amount,
    description,
    icon: Icon,
    accent,
    trend,
    hidden,
    loading,
}) {
    const isSales = accent === "sales";

    return (
        <div
            className={`relative min-w-0 overflow-hidden rounded-2xl p-5 sm:p-6 ${
                isSales
                    ? "bg-[#EEF4FF] dark:bg-[#132747]"
                    : "bg-[#EAF8F1] dark:bg-[#102D25]"
            }`}
        >
            <div
                className={`pointer-events-none absolute -right-10 -top-12 h-36 w-36 rounded-full blur-3xl ${
                    isSales ? "bg-blue-400/20" : "bg-emerald-400/20"
                }`}
            />

            <div className="relative">
                <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                        <span
                            className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                                isSales
                                    ? "bg-blue-500/10 text-blue-600 dark:text-blue-400"
                                    : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                            }`}
                        >
                            <Icon size={18} strokeWidth={2.1} />
                        </span>

                        <span className="text-sm font-medium text-slate-600 dark:text-slate-300">
                            {label}
                        </span>
                    </div>

                    <span
                        className={`h-2 w-2 rounded-full ${
                            isSales ? "bg-blue-500" : "bg-emerald-500"
                        }`}
                    />
                </div>

                <p className="mt-6 min-h-[42px] break-words text-[clamp(1.55rem,3vw,2.15rem)] font-semibold tracking-tight text-slate-900 dark:text-white">
                    {loading ? (
                        <span className="text-base font-medium text-slate-400">
                            Updating...
                        </span>
                    ) : hidden ? (
                        "••••••••"
                    ) : (
                        amount
                    )}
                </p>

                <div className="mt-3 flex min-h-5 flex-wrap items-center justify-between gap-2">
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                        {description}
                    </span>

                    {trend !== undefined && (
                        <TrendIndicator value={trend} />
                    )}
                </div>
            </div>
        </div>
    );
}

function ChartTooltip({ active, payload, label, currency, formatCurrency }) {
    if (!active || !payload?.length) return null;

    const sales =
        payload.find((item) => item.dataKey === "sales")?.value ?? 0;

    const profit =
        payload.find((item) => item.dataKey === "profit")?.value ?? 0;

    return (
        <div className="min-w-[190px] rounded-xl bg-slate-950 px-4 py-3 text-white shadow-2xl">
            <p className="mb-3 text-xs font-medium text-slate-400">
                {label}
            </p>

            <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-5">
                    <span className="flex items-center gap-2 text-xs text-slate-300">
                        <span className="h-2 w-2 rounded-full bg-blue-400" />
                        Sales
                    </span>

                    <span className="text-sm font-semibold tabular-nums">
                        {formatCurrency(sales, currency)}
                    </span>
                </div>

                <div className="flex items-center justify-between gap-5">
                    <span className="flex items-center gap-2 text-xs text-slate-300">
                        <span className="h-2 w-2 rounded-full bg-emerald-400" />
                        Profit
                    </span>

                    <span className="text-sm font-semibold tabular-nums">
                        {formatCurrency(profit, currency)}
                    </span>
                </div>
            </div>
        </div>
    );
}

function SalesChart({
    data,
    currency,
    formatCurrency,
    loading,
    chartId,
}) {
    if (loading) {
        return (
            <div className="flex h-[280px] items-center justify-center">
                <div className="flex items-center gap-2 text-xs text-muted">
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-accent/20 border-t-accent" />
                    Updating chart...
                </div>
            </div>
        );
    }

    if (!data.length) {
        return (
            <div className="flex h-[280px] flex-col items-center justify-center text-center">
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-canvas">
                    <TrendingUp size={21} className="text-muted" />
                </div>

                <p className="text-sm font-semibold text-ink">
                    No performance data yet
                </p>

                <p className="mt-1 max-w-[230px] text-xs leading-relaxed text-muted">
                    Your sales and profit activity will appear here as
                    transactions are recorded.
                </p>
            </div>
        );
    }

    return (
        <div className="h-[280px] w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
                <BarChart
                    data={data}
                    margin={{ top: 12, right: 4, left: 0, bottom: 0 }}
                    barGap={5}
                    barCategoryGap="25%"
                >
                    <defs>
                        <linearGradient
                            id={`${chartId}-sales`}
                            x1="0"
                            y1="0"
                            x2="0"
                            y2="1"
                        >
                            <stop offset="0%" stopColor="#5794F5" />
                            <stop offset="100%" stopColor="#2865CF" />
                        </linearGradient>

                        <linearGradient
                            id={`${chartId}-profit`}
                            x1="0"
                            y1="0"
                            x2="0"
                            y2="1"
                        >
                            <stop offset="0%" stopColor="#42D49A" />
                            <stop offset="100%" stopColor="#129B68" />
                        </linearGradient>
                    </defs>

                    <CartesianGrid
                        vertical={false}
                        stroke="var(--color-line)"
                        strokeDasharray="3 7"
                    />

                    <XAxis
                        dataKey="label"
                        axisLine={false}
                        tickLine={false}
                        tick={{
                            fill: "var(--color-muted)",
                            fontSize: 10,
                        }}
                        tickMargin={12}
                        minTickGap={18}
                    />

                    <YAxis
                        axisLine={false}
                        tickLine={false}
                        width={58}
                        tick={{
                            fill: "var(--color-muted)",
                            fontSize: 10,
                        }}
                        tickFormatter={(value) =>
                            formatCompact(value, currency)
                        }
                    />

                    <Tooltip
                        cursor={{ fill: "var(--color-line)", opacity: 0.3 }}
                        content={
                            <ChartTooltip
                                currency={currency}
                                formatCurrency={formatCurrency}
                            />
                        }
                    />

                    <Legend
                        verticalAlign="top"
                        align="right"
                        height={35}
                        iconType="circle"
                        iconSize={8}
                        formatter={(value) => (
                            <span className="ml-1 text-xs font-medium text-muted">
                                {value}
                            </span>
                        )}
                    />

                    <Bar
                        dataKey="sales"
                        name="Sales"
                        fill={`url(#${chartId}-sales)`}
                        radius={[5, 5, 0, 0]}
                        maxBarSize={19}
                        isAnimationActive
                        animationDuration={650}
                    />

                    <Bar
                        dataKey="profit"
                        name="Profit"
                        fill={`url(#${chartId}-profit)`}
                        radius={[5, 5, 0, 0]}
                        maxBarSize={19}
                        isAnimationActive
                        animationDuration={650}
                    />
                </BarChart>
            </ResponsiveContainer>
        </div>
    );
}

export default function SalesChartSection({
    sales,
    currency = "NGN",
    baseCurrency = "NGN",
}) {
    const [activePeriod, setActivePeriod] = useState("daily");
    const [amountHidden, setAmountHidden] = useState(false);

    const [summary, setSummary] = useState(null);
    const [summaryLoading, setSummaryLoading] = useState(true);
    const [summaryError, setSummaryError] = useState(false);

    const [convertedData, setConvertedData] = useState([]);
    const [convertedMetrics, setConvertedMetrics] = useState({
        revenue: null,
        profit: null,
    });
    const [conversionLoading, setConversionLoading] = useState(false);

    const chartId = useId().replace(/:/g, "");

    const { convertAmount, formatCurrency } = useCurrency(baseCurrency);

    const sourceCurrency = baseCurrency?.toUpperCase() || "NGN";
    const targetCurrency = currency?.toUpperCase() || sourceCurrency;

    const records = useMemo(
        () => (Array.isArray(sales) ? sales : []),
        [sales]
    );

    /*
     * Fetch the summary once.
     * The endpoint returns daily, weekly and monthly summaries together.
     */
    useEffect(() => {
        let active = true;

        async function fetchSummary() {
            setSummaryLoading(true);
            setSummaryError(false);

            try {
                const response = await api.get("/sales/summary");

                // Supports either a direct response or a wrapped API response.
                const payload =
                    response?.data?.data ??
                    response?.data?.summary ??
                    response?.data;

                if (active) {
                    setSummary(payload);
                }
            } catch (error) {
                console.error("Failed to fetch sales summary:", error);

                if (active) {
                    setSummary(null);
                    setSummaryError(true);
                }
            } finally {
                if (active) {
                    setSummaryLoading(false);
                }
            }
        }

        fetchSummary();

        return () => {
            active = false;
        };
    }, []);

    /*
     * Chart data remains independent of the summary endpoint.
     */
    const periodData = useMemo(
        () => getSalesPeriodData(records, activePeriod),
        [records, activePeriod]
    );

    const chartData = useMemo(
        () =>
            addProfitToBuckets(
                periodData.chart.data,
                records,
                activePeriod
            ),
        [periodData.chart.data, records, activePeriod]
    );

    /*
     * Read the selected period from the API summary.
     */
    const periodSummary = summary?.[activePeriod] ?? {};

    const revenue = Number(periodSummary.totalSales ?? 0);
    const profit = Number(
        periodSummary.estimatedProfit ?? periodSummary.profit ?? 0
    );

    const changePercent = periodSummary.changePercent;
    const numberOfSales = Number(periodSummary.numberOfSales ?? 0);

    /*
     * Convert chart values and API summary values into the
     * currently selected display currency.
     */
    useEffect(() => {
        let active = true;

        async function convertValues() {
            setConversionLoading(true);

            try {
                if (sourceCurrency === targetCurrency) {
                    if (active) {
                        setConvertedData(chartData);
                        setConvertedMetrics({ revenue, profit });
                    }
                    return;
                }

                const [convertedChart, convertedRevenue, convertedProfit] =
                    await Promise.all([
                        Promise.all(
                            chartData.map(async (item) => {
                                const [salesValue, profitValue] =
                                    await Promise.all([
                                        convertAmount(
                                            item.sales,
                                            sourceCurrency,
                                            targetCurrency
                                        ),
                                        convertAmount(
                                            item.profit,
                                            sourceCurrency,
                                            targetCurrency
                                        ),
                                    ]);

                                return {
                                    ...item,
                                    sales: Number(salesValue) || 0,
                                    profit: Number(profitValue) || 0,
                                };
                            })
                        ),

                        convertAmount(
                            revenue,
                            sourceCurrency,
                            targetCurrency
                        ),

                        convertAmount(
                            profit,
                            sourceCurrency,
                            targetCurrency
                        ),
                    ]);

                if (active) {
                    setConvertedData(convertedChart);
                    setConvertedMetrics({
                        revenue: Number(convertedRevenue) || 0,
                        profit: Number(convertedProfit) || 0,
                    });
                }
            } catch (error) {
                console.error(
                    "Failed to convert sales performance:",
                    error
                );

                if (active) {
                    setConvertedData([]);
                    setConvertedMetrics({
                        revenue: null,
                        profit: null,
                    });
                }
            } finally {
                if (active) {
                    setConversionLoading(false);
                }
            }
        }

        convertValues();

        return () => {
            active = false;
        };
    }, [
        chartData,
        revenue,
        profit,
        sourceCurrency,
        targetCurrency,
        convertAmount,
    ]);

    const activeIndex = PERIODS.findIndex(
        (period) => period.key === activePeriod
    );

    const activePeriodConfig = PERIODS[activeIndex];

    const navigatePeriod = (direction) => {
        const nextIndex = Math.max(
            0,
            Math.min(activeIndex + direction, PERIODS.length - 1)
        );

        setActivePeriod(PERIODS[nextIndex].key);
    };

    const formatAmount = (value) => {
        if (value === null || value === undefined) return "—";
        return formatCurrency(value, targetCurrency);
    };

    const metricsLoading = summaryLoading || conversionLoading;

    return (
        <section className="mb-8 min-w-0">
            <div className="flex flex-col gap-6">
                {/* Section heading */}
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <div className="flex items-center gap-2">
                            <h2 className="text-base font-semibold tracking-tight text-ink">
                                Sales performance
                            </h2>

                            <span className="rounded-full bg-accent/10 px-2 py-0.5 text-[10px] font-semibold text-accent">
                                Analytics
                            </span>
                        </div>

                        <p className="mt-1 text-xs text-muted">
                            A clearer view of your revenue and profitability.
                        </p>
                    </div>

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() =>
                                setAmountHidden((value) => !value)
                            }
                            aria-label={
                                amountHidden ? "Show amounts" : "Hide amounts"
                            }
                            className="flex h-9 w-9 items-center justify-center rounded-xl bg-canvas text-muted transition hover:text-ink"
                        >
                            {amountHidden ? (
                                <Eye size={16} />
                            ) : (
                                <EyeOff size={16} />
                            )}
                        </button>

                        <div className="hidden items-center gap-1 rounded-xl bg-canvas p-1 sm:flex">
                            {PERIODS.map((period) => (
                                <button
                                    key={period.key}
                                    type="button"
                                    onClick={() =>
                                        setActivePeriod(period.key)
                                    }
                                    aria-pressed={
                                        activePeriod === period.key
                                    }
                                    className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-all ${
                                        activePeriod === period.key
                                            ? "bg-surface text-ink shadow-sm"
                                            : "text-muted hover:text-ink"
                                    }`}
                                >
                                    {period.label}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Performance metrics */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <MetricCard
                        label="Total revenue"
                        amount={formatAmount(convertedMetrics.revenue)}
                        description={`${activePeriodConfig.description} · Net of returns`}
                        icon={TrendingUp}
                        accent="sales"
                        trend={changePercent}
                        hidden={amountHidden}
                        loading={metricsLoading}
                    />

                    <MetricCard
                        label="Estimated profit"
                        amount={formatAmount(convertedMetrics.profit)}
                        description={`Profit generated ${activePeriodConfig.description.toLowerCase()}`}
                        icon={TrendingUp}
                        accent="profit"
                        hidden={amountHidden}
                        loading={metricsLoading}
                    />
                </div>

                {summaryError && (
                    <p className="text-xs text-red-500">
                        Unable to load the latest performance summary.
                    </p>
                )}

                {/* Chart panel */}
                <div className="min-w-0 rounded-2xl bg-surface p-4 sm:p-6">
                    <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
                        <div>
                            <h3 className="text-sm font-semibold text-ink">
                                Revenue vs profit
                            </h3>

                            <p className="mt-1 text-xs text-muted">
                                Compare your sales and profit across each interval.
                            </p>
                        </div>

                        <div className="text-right">
                            <p className="text-[10px] font-medium uppercase tracking-wider text-muted">
                                Transactions
                            </p>

                            <p className="mt-1 text-lg font-semibold tabular-nums text-ink">
                                {summaryLoading
                                    ? "—"
                                    : numberOfSales.toLocaleString("en-NG")}
                            </p>
                        </div>
                    </div>

                    <div className="mb-4 flex items-center gap-2 sm:hidden">
                        {PERIODS.map((period) => (
                            <button
                                key={period.key}
                                type="button"
                                onClick={() =>
                                    setActivePeriod(period.key)
                                }
                                aria-pressed={
                                    activePeriod === period.key
                                }
                                className={`rounded-lg px-3 py-2 text-xs font-medium transition ${
                                    activePeriod === period.key
                                        ? "bg-accent text-white"
                                        : "bg-canvas text-muted"
                                }`}
                            >
                                {period.label}
                            </button>
                        ))}
                    </div>

                    <SalesChart
                        data={convertedData}
                        currency={targetCurrency}
                        formatCurrency={formatCurrency}
                        loading={conversionLoading}
                        chartId={chartId}
                    />

                    <div className="mt-4 flex items-center justify-between gap-3 sm:hidden">
                        <button
                            type="button"
                            onClick={() => navigatePeriod(-1)}
                            disabled={activeIndex === 0}
                            aria-label="Previous period"
                            className="flex h-9 w-9 items-center justify-center rounded-xl bg-canvas text-muted disabled:opacity-30"
                        >
                            <ChevronLeft size={17} />
                        </button>

                        <span className="text-xs font-medium text-muted">
                            {activePeriodConfig.description}
                        </span>

                        <button
                            type="button"
                            onClick={() => navigatePeriod(1)}
                            disabled={activeIndex === PERIODS.length - 1}
                            aria-label="Next period"
                            className="flex h-9 w-9 items-center justify-center rounded-xl bg-canvas text-muted disabled:opacity-30"
                        >
                            <ChevronRight size={17} />
                        </button>
                    </div>
                </div>
            </div>
        </section>
    );
}
