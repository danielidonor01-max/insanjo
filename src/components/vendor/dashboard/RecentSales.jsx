
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowDownRight,
  ArrowRight,
  CheckCircle2,
  Wallet,
} from "lucide-react";

import {
  getSaleAmount,
  getSaleDate,
  getSaleId,
  getSaleItemCount,
  getSalePaymentMethod,
  getSaleTitle,
  isReturnSale,
} from "../../../utils/vendor/salesHelpers";

import { formatCurrency } from "../../../utils/vendor/currency";
import { convertCurrency } from "../../../utils/vendor/currencyConversion";
import { Title } from "@radix-ui/react-dialog";

function formatSaleDate(date) {
  if (!date) return "Date unavailable";

  const saleDate = new Date(date);

  if (Number.isNaN(saleDate.getTime())) {
    return "Date unavailable";
  }

  const now = new Date();

  const today = new Date(now);
  today.setHours(0, 0, 0, 0);

  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  const saleDay = new Date(saleDate);
  saleDay.setHours(0, 0, 0, 0);

  let prefix;

  if (saleDay.getTime() === today.getTime()) {
    prefix = "Today";
  } else if (saleDay.getTime() === yesterday.getTime()) {
    prefix = "Yesterday";
  } else {
    prefix = saleDate.toLocaleDateString("en-US", {
      month: "short",
      day: "2-digit",
    });
  }

  const time = saleDate.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });

  return `${prefix}, ${time}`;
}

function RecentSaleItem({ sale, currency, baseCurrency }) {
  const isReturn = isReturnSale(sale);

  const date = getSaleDate(sale);
  const itemCount = getSaleItemCount(sale);
  const amount = Math.abs(Number(getSaleAmount(sale)) || 0);
  const paymentMethod = getSalePaymentMethod(sale);
  const title = getSaleTitle(sale);
  const transactionId = getSaleId(sale);

  const detailPath = isReturn
    ? `/vendor/returns/${encodeURIComponent(String(transactionId))}`
    : `/vendor/sales/${encodeURIComponent(String(transactionId))}`;

  const originalCurrency = String(
    baseCurrency || "NGN"
  ).trim().toUpperCase();

  const displayCurrency = String(currency || "NGN")
    .trim()
    .toUpperCase();

  const [convertedAmount, setConvertedAmount] = useState(null);

  useEffect(() => {
    let active = true;

    const performConversion = async () => {
      if (!Number.isFinite(amount)) {
        if (active) setConvertedAmount(0);
        return;
      }

      if (originalCurrency === displayCurrency) {

        setConvertedAmount(amount);
        return;
      }

      setConvertedAmount(null);



      try {
        const result = await convertCurrency(
          amount,
          originalCurrency,
          displayCurrency
        );

        if (active) {
          setConvertedAmount(
            typeof result === "number" && Number.isFinite(result)
              ? result
              : amount
          );
        }
      } catch (error) {
        console.error("Sales currency conversion failed:", error);

        if (active) {
          setConvertedAmount(amount);
        }
      }
    };

    performConversion();

    return () => {
      active = false;
    };
  }, [amount, originalCurrency, displayCurrency]);

  return (
    <Link to={detailPath} className=" border-b border-line bg-surface px-4 py-4 transition-colors hover:bg-canvas sm:px-5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="truncate text-sm font-semibold text-ink">
            {isReturn ? "ID-RET" : "ID-INV"}{String(sale?.receiptNumber).padStart(5, "0") || "No items"}  <span className="text-muted font-light  text-xs">• {paymentMethod || (isReturn ? "Return" : "Unknown")}</span>
          </h3>

          <p className=" text-sm text-muted">
            {title ?? "No Title"}


          </p>
        </div>

        <span
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[11px] font-semibold ${isReturn
            ? "bg-[#FFE0E0] text-[#EF3D3D]"
            : "bg-[#C7FFE7] text-[#00A861]"
            }`}
        >
          {isReturn ? (
            <ArrowDownRight size={13} />
          ) : (
            <CheckCircle2 size={13} />
          )}

          {isReturn ? "Returned" : "Completed"}
        </span>
      </div>

      <div className="mt-2 flex items-end justify-between gap-3">
        <p className="text-xs text-muted">
          {formatSaleDate(date)}
        </p>

        <p
          className={`shrink-0 text-sm font-semibold tabular-nums ${isReturn ? "text-[#EF3D3D]" : "text-[#00A861]"
            }`}
        >
          {isReturn ? "-" : "+"}
          {convertedAmount === null
            ? "Converting..."
            : formatCurrency(convertedAmount, displayCurrency)}
        </p>
      </div>
    </Link>
  );
}

export default function RecentSales({
  sales = [],
  currency = "NGN",
  baseCurrency = "NGN",
}) {
  const recentSales = useMemo(() => {
    return [...sales]
      .sort((a, b) => {
        const dateA = getSaleDate(a)?.getTime() || 0;
        const dateB = getSaleDate(b)?.getTime() || 0;

        return dateB - dateA;
      })
      .slice(0, 10);
  }, [sales]);

  return (
    <section id="recent-sales" className="mb-8">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h2 className=" font-semibold tracking-tight text-ink">
            Recent Sales
          </h2>

          <p className="mt-1 text-sm text-muted">
            Your latest sales and returns.
          </p>
        </div>

        <Link
          to="/vendor/sales"
          className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-accent transition-colors hover:text-ink"
        >
          View all
          <ArrowRight size={15} />
        </Link>
      </div>

      {recentSales.length === 0 ? (
        <div className="flex min-h-60 flex-col items-center justify-center rounded-2xl border border-line bg-surface px-5 py-12 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-accent-soft text-accent">
            <Wallet size={24} strokeWidth={1.8} />
          </div>

          <h3 className="mt-4 font-semibold text-ink">
            No sales yet
          </h3>

          <p className="mt-2 max-w-sm text-sm leading-6 text-muted">
            Your sales history will appear here once you start recording
            transactions.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1  ">
          {recentSales.map((sale, index) => (
            <RecentSaleItem
              key={getSaleId(sale, index)}
              sale={sale}
              currency={currency}
              baseCurrency={baseCurrency}
            />
          ))}
        </div>
      )}
    </section>
  );
}
