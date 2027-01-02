
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpDown,
  CalendarDays,
  CheckCircle2,
  CircleAlert,
  Download,
  Plus,
  RefreshCw,
  Search,
  Wallet,
  X,
} from "lucide-react";

import { useAuthContext } from "../../context/AuthContext";
import useVendorDashboard from "../../hooks/vendor/useVendorDashboard";
import useCurrency from "../../hooks/useCurrency";

import SalesMetricsCarousel from "../../components/vendor/dashboard/SalesMetricsCarousel";

import { calculateSalesAnalytics } from "../../utils/vendor/salesAnalytics";
import {
  getSaleAmount,
  getSaleDate,
  getSaleId,
  getSaleItemCount,
  getSalePaymentMethod,
  getSaleTitle,
  isReturnSale,
} from "../../utils/vendor/salesHelpers";
import { getCurrencyCode, formatCurrency } from "../../utils/vendor/currency";
import { convertCurrency } from "../../utils/vendor/currencyConversion";
import DashboardHeader from "../../components/vendor/dashboard/DashboardHeader";

function getUserName(...sources) {
  for (const user of sources) {
    const name =
      user?.firstName ||
      user?.first_name ||
      user?.firstname ||
      user?.name?.split(" ")?.[0] ||
      user?.fullName?.split(" ")?.[0] ||
      user?.full_name?.split(" ")?.[0];

    if (name) return name;
  }

  return "there";
}

function formatDate(date) {
  if (!date) return "Date unavailable";

  return date.toLocaleDateString("en-US", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatTime(date) {
  if (!date) return "";

  return date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

function getLocalDateKey(date) {
  if (!date) return "";

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function escapeCSV(value) {
  const text = String(value ?? "");
  return `"${text.replace(/"/g, '""')}"`;
}

function downloadSalesCSV(sales, convertedAmounts, currency) {
  const headers = [
    "Transaction ID",
    "Date",
    "Time",
    "Type",
    "Items",
    "Quantity",
    "Payment Method",
    "Amount",
    "Currency",
  ];

  const rows = sales.map((sale, index) => {
    const date = getSaleDate(sale);
    const isReturn = isReturnSale(sale);
    const amount = convertedAmounts[index];

    return [
      getSaleId(sale, index),
      date ? formatDate(date) : "",
      date ? formatTime(date) : "",
      isReturn ? "Return" : "Sale",
      getSaleTitle(sale),
      getSaleItemCount(sale),
      getSalePaymentMethod(sale),
      amount === undefined ? getSaleAmount(sale) : amount,
      currency,
    ];
  });

  const csv = [headers, ...rows]
    .map((row) => row.map(escapeCSV).join(","))
    .join("\r\n");

  const blob = new Blob(["\uFEFF", csv], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = `insanjo-sales-${getLocalDateKey(new Date())}.csv`;

  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  URL.revokeObjectURL(url);
}



function SaleRow({ sale, index, currency, convertedAmount }) {
  const isReturn = isReturnSale(sale);
  const date = getSaleDate(sale);

  const amount = Math.abs(
    Number(convertedAmount ?? getSaleAmount(sale)) || 0
  );

  const transactionId = getSaleId(sale, index);

  const detailPath = isReturn
    ? `/vendor/returns/${encodeURIComponent(String(transactionId))}`
    : `/vendor/sales/${encodeURIComponent(String(transactionId))}`;

  const statusClass = isReturn
    ? "bg-[#FFE0E0] text-[#EF3D3D]"
    : "bg-[#C7FFE7] text-[#00A861]";

  const amountClass = isReturn ? "text-[#EF3D3D]" : "text-[#00A861]";

  return (
    <Link
      to={detailPath}
      className="group grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-3 border-b border-line/70 px-4 py-4 transition-colors last:border-b-0 hover:bg-canvas/60 focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent sm:px-5 lg:grid-cols-[minmax(0,1.7fr)_minmax(130px,0.8fr)_minmax(110px,0.65fr)_minmax(140px,0.8fr)_36px] lg:items-center lg:gap-5 lg:py-5"
    >
      {/* Transaction details */}
      <div className="flex min-w-0 items-center gap-3">
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${statusClass}`}
        >
          {isReturn ? (
            <ArrowDownRight size={19} />
          ) : (
            <CheckCircle2 size={19} />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <h3 className="truncate text-sm font-semibold text-ink">
            {isReturn ? "ID-RET" : "ID-INV"}{String(sale?.receiptNumber).padStart(5, "0") || "No items"}
            <span className="text-muted font-light  text-xs"> • {getSalePaymentMethod(sale)}</span>
          </h3>


          <p className="mt-1 truncate text-sm text-muted">
            {getSaleTitle(sale) || "No items"}
          </p>
        </div>
      </div>

      {/* Date */}
      <div className="hidden lg:block">
        <p className="text-sm font-medium text-ink">
          {formatDate(date)}
        </p>
        <p className="mt-1 text-xs text-muted">
          {formatTime(date)}
        </p>
      </div>

      {/* Status */}
      <div className="hidden lg:block">
        <span
          className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold ${statusClass}`}
        >
          {isReturn ? "Returned" : "Completed"}
        </span>
      </div>

      {/* Amount */}
      <div className="hidden lg:block lg:text-right">
        <p className={`text-sm font-semibold tabular-nums ${amountClass}`}>
          {isReturn ? "−" : "+"}
          {formatCurrency(amount, currency)}
        </p>
      </div>

      {/* Desktop navigation */}
      <div className="hidden items-center justify-end lg:flex">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition-all group-hover:translate-x-0.5 group-hover:bg-surface group-hover:text-accent">
          <ArrowRight size={17} />
        </span>
      </div>

      {/* Mobile layout */}
      <div className="col-span-1 flex min-w-0 flex-col items-end justify-center gap-1.5 lg:hidden">
        <p className={`whitespace-nowrap text-sm font-semibold tabular-nums ${amountClass}`}>
          {isReturn ? "−" : "+"}
          {formatCurrency(amount, currency)}
        </p>

        <span
          className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold ${statusClass}`}
        >
          {isReturn ? "Returned" : "Completed"}
        </span>
      </div>

      {/* Mobile date */}
      <div className="col-span-2 -mt-2 flex items-center gap-1.5 pl-13 text-[11px] text-muted lg:hidden">
        <span>{formatDate(date)}</span>
        <span className="text-faint">·</span>
        <span>{formatTime(date)}</span>
      </div>
    </Link>
  );
}



function EmptySales({ filtered }) {
  return (
    <div className="flex min-h-64 flex-col items-center justify-center px-5 py-12 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-accent-soft text-accent">
        {filtered ? (
          <Search size={24} strokeWidth={1.8} />
        ) : (
          <Wallet size={24} strokeWidth={1.8} />
        )}
      </div>

      <h3 className="mt-4 font-semibold text-ink">
        {filtered ? "No matching transactions" : "No sales yet"}
      </h3>

      <p className="mt-2 max-w-sm text-sm leading-6 text-muted">
        {filtered
          ? "Try changing your search or date filter to find the transaction you're looking for."
          : "Your sales and returns will appear here once you start recording transactions."}
      </p>
    </div>
  );
}

function SalesError({ message, onRetry }) {
  if (!message) return null;

  return (
    <div className="mb-6 flex items-start gap-3 rounded-xl border border-line bg-surface p-4">
      <CircleAlert size={18} className="mt-0.5 shrink-0 text-muted" />

      <p className="min-w-0 flex-1 text-sm text-ink">{message}</p>

      <button
        type="button"
        onClick={onRetry}
        className="shrink-0 text-sm font-medium text-accent hover:underline"
      >
        Retry
      </button>
    </div>
  );
}

export default function Sales() {
  const { user } = useAuthContext();

  const userId =
    user?._id ??
    user?.id ??
    user?.userId ??
    user?.user_id ??
    null;

  const {
    dashboard,
    loading,
    refreshing,
    error,
    refresh,
  } = useVendorDashboard(userId);

  const [searchText, setSearchText] = useState("");
  const [selectedDate, setSelectedDate] = useState("");
  const [convertedAmounts, setConvertedAmounts] = useState({});
  const [conversionLoading, setConversionLoading] = useState(false);
  const dateInputRef = useRef(null);

  const baseCurrency = getCurrencyCode(
    dashboard.business?.businessProfile?.base_currency
  );

  const {
    displayCurrency,
  } = useCurrency(baseCurrency);

  const currency = displayCurrency || baseCurrency || "NGN";

  const sales = useMemo(
    () => dashboard.sales || [],
    [dashboard.sales]
  );

  const analytics = useMemo(
    () => calculateSalesAnalytics(sales),
    [sales]
  );

  useEffect(() => {
    let active = true;

    const convertSales = async () => {
      const source = String(baseCurrency || "NGN").toUpperCase();
      const target = String(currency || "NGN").toUpperCase();

      setConversionLoading(true);

      if (source === target) {
        const amounts = {};

        sales.forEach((sale, index) => {
          amounts[index] = getSaleAmount(sale);
        });

        if (active) {
          setConvertedAmounts(amounts);
          setConversionLoading(false);
        }

        return;
      }

      try {
        const results = await Promise.all(
          sales.map(async (sale, index) => {
            const amount = getSaleAmount(sale);

            const converted = await convertCurrency(
              amount,
              source,
              target
            );

            return [index, converted];
          })
        );

        if (active) {
          setConvertedAmounts(Object.fromEntries(results));
        }
      } catch (conversionError) {
        console.error("Sales currency conversion failed:", conversionError);

        if (active) {
          const fallback = {};

          sales.forEach((sale, index) => {
            fallback[index] = getSaleAmount(sale);
          });

          setConvertedAmounts(fallback);
        }
      } finally {
        if (active) {
          setConversionLoading(false);
        }
      }
    };

    convertSales();

    return () => {
      active = false;
    };
  }, [sales, baseCurrency, currency]);

  const filteredSales = useMemo(() => {
    const query = searchText.trim().toLowerCase();

    return sales
      .map((sale, index) => ({ sale, index }))
      .filter(({ sale }) => {
        if (!query) return true;

        const isReturn = isReturnSale(sale);

        const items = Array.isArray(sale?.items) ? sale.items : [];

        const itemNames = items
          .map(
            (item) =>
              item?.productName ??
              item?.product_name ??
              item?.name ??
              ""
          )
          .join(" ")
          .toLowerCase();

        const transactionId = String(getSaleId(sale)).toLowerCase();
        const receiptNumber = String(sale?.receiptNumber).toLowerCase();
        const receiptId = isReturn
          ? `ID-RET${String(sale?.receiptNumber).padStart(5, "0")}`
          : `ID-INV${String(sale?.receiptNumber).padStart(5, "0")}`;
        const paymentMethod = String(
          getSalePaymentMethod(sale)
        ).toLowerCase();



        return (
          itemNames.includes(query) ||
          transactionId.includes(query) ||
          receiptNumber.includes(query) ||
          receiptId.toLowerCase().includes(query.toLowerCase()) ||
          paymentMethod.includes(query)
        );
      })
      .filter(({ sale }) => {
        if (!selectedDate) return true;

        return getLocalDateKey(getSaleDate(sale)) === selectedDate;
      })
      .sort((a, b) => {
        const dateA = getSaleDate(a.sale)?.getTime() || 0;
        const dateB = getSaleDate(b.sale)?.getTime() || 0;

        return dateB - dateA;
      });
  }, [sales, searchText, selectedDate]);

  const handleRefresh = useCallback(() => {
    refresh();
  }, [refresh]);

  const handleExport = useCallback(() => {
    const exportSales = filteredSales.map(({ sale }) => sale);
    const exportAmounts = {};

    filteredSales.forEach(({ index }, exportIndex) => {
      exportAmounts[exportIndex] = convertedAmounts[index];
    });

    downloadSalesCSV(
      exportSales,
      exportAmounts,
      currency
    );
  }, [filteredSales, convertedAmounts, currency]);

  const clearFilters = useCallback(() => {
    setSearchText("");
    setSelectedDate("");
  }, []);

  const hasFilters = Boolean(searchText || selectedDate);

  return (
    <div className="min-h-dvh bg-surface">
      <DashboardHeader title="Sales"
        subtitle="Track your business performance" />
      <main className="mx-auto max-w-360 px-4 py-7 sm:px-6 lg:px-6 lg:py-5">

        <div className="mb-7 flex justify-end ">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing || loading}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-line bg-surface px-4 text-sm font-medium text-ink transition-colors hover:bg-canvas disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw
                size={16}
                className={refreshing ? "animate-spin" : ""}
              />
              Refresh
            </button>

            <button
              type="button"
              onClick={handleExport}
              disabled={!filteredSales.length || conversionLoading}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-accent px-4 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Download size={16} />
              Export CSV
            </button>
          </div>
        </div>

        <SalesError message={error} onRetry={handleRefresh} />

        {loading ? (
          <div className="space-y-4">
            <div className="h-52 animate-pulse rounded-2xl bg-surface" />
            <div className="h-24 animate-pulse rounded-2xl bg-surface" />
            <div className="h-80 animate-pulse rounded-2xl bg-surface" />
          </div>
        ) : (
          <>
            <SalesMetricsCarousel
              analytics={analytics}
              currency={currency}
              baseCurrency={baseCurrency}
            />

            <div className="mb-5 flex lg:hidden items-center  justify-center gap-3">
              <Link to="/vendor/sales/new" className="inline-flex flex-1 h-10 max-w-2xs items-center justify-center gap-2 rounded-lg bg-blue px-4 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50">
                <Plus size={16} />
                Add Sale
              </Link>

              <Link to="/vendor/returns" className="inline-flex flex-1 h-10 max-w-2xs items-center justify-center gap-2 rounded-lg bg-blue px-4 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50">
                <ArrowUpDown size={16} />
                Return Sale
              </Link>

            </div>

            <section className="mb-8">
              <div className="mb-4">
                <h2 className="text-base font-semibold tracking-tight text-ink">
                  All transactions
                </h2>

                <p className="mt-1 text-sm text-muted">
                  Search and review your sales and returns.
                </p>
              </div>

              <div className="rounded-2xl border border-line bg-canvas p-2.5 sm:p-2">
                {/* Search */}
                <div className="relative">
                  <Search
                    size={17}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
                  />

                  <input
                    type="search"
                    value={searchText}
                    onChange={(event) => setSearchText(event.target.value)}
                    placeholder="Search transactions..."
                    aria-label="Search transactions"
                    className="h-11 w-full rounded-xl border border-transparent bg-transparent pl-10 pr-4 text-sm text-ink outline-none transition-colors placeholder:text-muted focus:border-accent/50 focus:bg-canvas"
                  />
                </div>

                {/* Filters */}
                <div className="mt-2 flex items-center gap-2 sm:mt-0 sm:justify-end">
                  {/* Date filter */}
                  <div className="relative min-w-0 flex-1 sm:w-52 sm:flex-none">
                    <CalendarDays
                      size={16}
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
                    />

                    <button
                      type="button"
                      onClick={() => dateInputRef.current?.showPicker?.()}
                      className="flex h-10 w-full items-center rounded-xl border border-line bg-canvas pl-10 pr-3 text-left text-sm font-medium text-ink transition-colors hover:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/20"
                      aria-label={`Filter by date: ${selectedDate
                        ? new Date(`${selectedDate}T00:00:00`).toLocaleDateString("en-GB")
                        : "Select date"
                        }`}
                    >
                      <span className="truncate">
                        {selectedDate
                          ? new Date(`${selectedDate}T00:00:00`).toLocaleDateString(
                            "en-GB",
                            {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                            }
                          )
                          : "Select date"}
                      </span>
                    </button>

                    <input
                      ref={dateInputRef}
                      type="date"
                      value={selectedDate}
                      onChange={(event) => setSelectedDate(event.target.value)}
                      tabIndex={-1}
                      aria-hidden="true"
                      className="pointer-events-none absolute h-0 w-0 overflow-hidden opacity-0"
                    />
                  </div>

                  {/* Clear filters */}
                  {hasFilters && (
                    <button
                      type="button"
                      onClick={clearFilters}
                      className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-line px-3 text-sm font-medium text-muted transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/20"
                    >
                      <X size={15} />
                      <span>Clear</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between gap-3">
                <p className="text-sm text-muted">
                  {filteredSales.length} transaction
                  {filteredSales.length === 1 ? "" : "s"} found
                </p>

                {conversionLoading && (
                  <p className="text-xs text-muted">
                    Updating currency...
                  </p>
                )}
              </div>

              <div className="mt-3 overflow-hidden border-t border-line bg-surface">
                {filteredSales.length === 0 ? (
                  <EmptySales filtered={hasFilters} />
                ) : (
                  <>
                    <div className="hidden grid-cols-[minmax(0,1.7fr)_minmax(115px,0.8fr)_minmax(110px,0.7fr)_minmax(120px,0.8fr)] gap-4 border-b border-line bg-canvas px-5 py-3 text-[11px] font-semibold  text-muted lg:grid">
                      <span>Transaction</span>
                      <span>Date</span>
                      <span>Status</span>
                      <span className="text-right">Amount</span>
                    </div>

                    <div className="divide-y divide-line">
                      {filteredSales.map(({ sale, index }) => (
                        <SaleRow
                          key={getSaleId(sale, index)}
                          sale={sale}
                          index={index}
                          currency={currency}
                          convertedAmount={convertedAmounts[index]}
                        />
                      ))}
                    </div>
                  </>
                )}
              </div>
            </section>

            <footer className="flex flex-col justify-between gap-2 border-t border-line pt-5 text-xs text-muted sm:flex-row">
              <span>Insanjo Vendor Workspace</span>
              <span>Manage your business in one place.</span>
            </footer>
          </>
        )}
      </main>
    </div>
  );
}
