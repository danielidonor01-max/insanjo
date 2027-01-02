
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CircleAlert,
  Receipt,
} from "lucide-react";

import api from "../../services/webApi";
import { useAuthContext } from "../../context/AuthContext";
import useVendorDashboard from "../../hooks/vendor/useVendorDashboard";
import useCurrency from "../../hooks/useCurrency";
import {
  getCurrencyCode,
  formatCurrency,
} from "../../utils/vendor/currency";
import { convertCurrency } from "../../utils/vendor/currencyConversion";
import DashboardHeader from "../../components/vendor/dashboard/DashboardHeader";

function getDate(value) {
  if (!value) return null;

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function getItemName(item) {
  return (
    item?.productName ||
    item?.product_name ||
    item?.name ||
    "Item"
  );
}

function getItemPrice(item) {
  return (
    Number(
      item?.price ??
      item?.sellingPrice ??
      item?.selling_price ??
      0
    ) || 0
  );
}

function getItemDiscount(item) {
  return Number(item?.discount ?? 0) || 0;
}

function getItemQuantity(item) {
  return Number(item?.quantity ?? 1) || 1;
}

function getItemProfit(item) {
  const value =
    item?.profit ??
    item?.totalProfit ??
    item?.total_profit ??
    item?.profitAmount ??
    item?.profit_amount ??
    item?.estimatedProfit ??
    item?.estimated_profit ??
    0;

  const profit = Number(value);

  return Number.isFinite(profit) ? profit : 0;
}

function formatDate(value) {
  const date = getDate(value);

  if (!date) return "Date unavailable";

  return date.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getBusinessName(dashboard) {
  const profile = dashboard?.business?.businessProfile || {};

  return (
    profile.business_name ||
    profile.businessName ||
    dashboard?.business?.businessName ||
    dashboard?.profile?.businessName ||
    dashboard?.profile?.business_name ||
    "Your business"
  );
}

function DetailRow({ label, value, textClassName }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <span className="text-sm text-muted">{label}</span>
      <span className={`text-right text-sm font-semibold ${textClassName || "text-ink"}`}>
        {value}
      </span>
    </div>
  );
}

export default function TransactionDetails({ documentType = "sale" }) {
  const isReturn = documentType === "return";
  const { saleId, returnId } = useParams();
  const transactionId = isReturn ? returnId : saleId;
  const [convertedProfit, setConvertedProfit] = useState(0);
  const navigate = useNavigate();
  const { user } = useAuthContext();

  const userId =
    user?.userId ||
    user?._id ||
    user?.id ||
    user?.user_id ||
    null;

  const { dashboard } = useVendorDashboard(userId);
  const { displayCurrency } = useCurrency();

  const [transaction, setTransaction] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [convertedItems, setConvertedItems] = useState([]);
  const [conversionLoading, setConversionLoading] = useState(false);

  const baseCurrency = getCurrencyCode(
    dashboard?.business?.businessProfile?.base_currency
  );

  const currency = getCurrencyCode(
    displayCurrency || baseCurrency
  );

  useEffect(() => {
    let active = true;

    async function loadTransaction() {
      if (!transactionId) {
        setError("Transaction ID is missing.");
        setLoading(false);
        return;
      }

      setLoading(true);
      setError("");

      try {
        const endpoint = isReturn
          ? `/returnSales/${encodeURIComponent(String(transactionId))}`
          : `/sales/${encodeURIComponent(String(transactionId))}`;

        const response = await api.get(endpoint);
        const payload = response?.data;

        const record = isReturn
          ? payload?.returnDetails ?? payload?.data?.returnDetails
          : payload?.sale ?? payload?.data?.sale;

        if (!record) {
          throw new Error("The transaction could not be found.");
        }

        if (active) {
          setTransaction(record);
        }
      } catch (requestError) {
        if (active) {
          setError(
            requestError?.response?.data?.message ||
            requestError?.message ||
            "Unable to load this transaction."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadTransaction();

    return () => {
      active = false;
    };
  }, [transactionId, isReturn]);
  useEffect(() => {
    let active = true;

    async function convertProfit() {
      const profit = Number(transaction?.profit);

      if (!Number.isFinite(profit)) {
        setConvertedProfit(0);
        return;
      }

      if (currency === baseCurrency) {
        setConvertedProfit(profit);
        return;
      }

      try {
        const converted = await convertCurrency(
          profit,
          baseCurrency,
          currency
        );

        if (active) {
          setConvertedProfit(Number(converted) || 0);
        }
      } catch (error) {
        console.error("Profit currency conversion failed:", error);

        if (active) {
          setConvertedProfit(profit);
        }
      }
    }

    convertProfit();

    return () => {
      active = false;
    };
  }, [transaction?.profit, baseCurrency, currency]);

  const items = useMemo(() => {
    if (!transaction) return [];

    if (isReturn) {
      return [
        {
          name:
            transaction.productName ||
            transaction.product_name ||
            transaction.name ||
            "Returned item",
          quantity: getItemQuantity(transaction),
          price: getItemPrice(transaction),
          discount: getItemDiscount(transaction),
          profit: 0,
          productId:
            transaction.productId ||
            transaction.product_id ||
            "",
        },
      ];
    }

    return (
      Array.isArray(transaction.items)
        ? transaction.items
        : []
    ).map((item) => ({
      name: getItemName(item),
      quantity: getItemQuantity(item),
      price: getItemPrice(item),
      discount: getItemDiscount(item),
      profit: getItemProfit(item),
      productId:
        item?.productId ||
        item?.product_id ||
        "",
    }));
  }, [transaction, isReturn]);

  // Original transaction amounts in the business base currency.
  const receiptItems = useMemo(
    () =>
      items.map((item) => ({
        ...item,
        lineTotal: Math.max(
          0,
          item.price * item.quantity - item.discount
        ),
      })),
    [items]
  );

  const subtotal = receiptItems.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  const discountTotal = receiptItems.reduce(
    (sum, item) => sum + item.discount,
    0
  );

  const total = receiptItems.reduce(
    (sum, item) => sum + item.lineTotal,
    0
  );

  // Total profit in the business base currency.
  const baseProfit = isReturn
    ? 0
    : receiptItems.reduce(
      (sum, item) => sum + item.profit,
      0
    );

  // Convert transaction amounts to the app-wide display currency.
  useEffect(() => {
    let active = true;

    async function convertTransactionAmounts() {
      if (!receiptItems.length) {
        setConvertedItems([]);
        setConversionLoading(false);
        return;
      }

      if (currency === baseCurrency) {
        setConvertedItems(receiptItems);
        setConversionLoading(false);
        return;
      }

      setConversionLoading(true);

      try {
        const converted = await Promise.all(
          receiptItems.map(async (item) => {
            const [
              price,
              discount,
              lineTotal,
              profit,
            ] = await Promise.all([
              convertCurrency(item.price, baseCurrency, currency),
              convertCurrency(item.discount, baseCurrency, currency),
              convertCurrency(item.lineTotal, baseCurrency, currency),
              convertCurrency(item.profit, baseCurrency, currency),
            ]);

            return {
              ...item,
              price: Number(price) || 0,
              discount: Number(discount) || 0,
              lineTotal: Number(lineTotal) || 0,
              profit: Number(profit) || 0,
            };
          })
        );

        if (active) {
          setConvertedItems(converted);
        }
      } catch (conversionError) {
        console.error(
          "Transaction currency conversion failed:",
          conversionError
        );

        if (active) {
          setConvertedItems(receiptItems);
        }
      } finally {
        if (active) {
          setConversionLoading(false);
        }
      }
    }

    convertTransactionAmounts();

    return () => {
      active = false;
    };
  }, [receiptItems, baseCurrency, currency]);

  const displayedSubtotal = convertedItems.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  const displayedDiscountTotal = convertedItems.reduce(
    (sum, item) => sum + item.discount,
    0
  );

  const displayedTotal = convertedItems.reduce(
    (sum, item) => sum + item.lineTotal,
    0
  );

  const displayedProfit = isReturn
    ? 0
    : convertedItems.reduce(
      (sum, item) => sum + item.profit,
      0
    );

  const transactionDate = isReturn
    ? transaction?.returnDate ||
    transaction?.return_date ||
    transaction?.createdAt
    : transaction?.saleDate ||
    transaction?.sale_date ||
    transaction?.date;

  const paymentType =
    transaction?.paymentType ||
    transaction?.payment_type ||
    transaction?.paymentMethod ||
    transaction?.payment_method ||
    "N/A";

  const handleOpenReceipt = () => {
    navigate("/vendor/receipt", {
      state: {
        receiptData: {
          documentType: isReturn ? "return" : "sale",
          transactionId: `${isReturn ? "ID-RET" : "ID-INV"}${String(
            transaction?.receiptNumber ?? ""
          ).padStart(5, "0") || "No items"}`,
          items: receiptItems,
          subtotal,
          discountTotal,
          total,
          paymentType,
          paymentNote:
            transaction?.paymentNote ||
            transaction?.payment_note ||
            "",
          saleDate: transactionDate || null,
          storeName: getBusinessName(dashboard),
          baseCurrency,
        },
      },
    });
  };

  if (loading) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="h-8 w-40 animate-pulse rounded-lg bg-surface" />
        <div className="mt-6 h-80 animate-pulse rounded-2xl bg-surface" />
      </main>
    );
  }

  if (error || !transaction) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        <Link
          to="/vendor/sales"
          className="inline-flex items-center gap-2 text-sm font-medium text-muted hover:text-ink"
        >
          <ArrowLeft size={16} />
          Back to sales
        </Link>

        <div className="mt-8 rounded-2xl border border-line bg-surface px-6 py-14 text-center">
          <CircleAlert className="mx-auto text-muted" size={28} />

          <h2 className="mt-4 font-semibold text-ink">
            Transaction unavailable
          </h2>

          <p className="mt-2 text-sm text-muted">
            {error}
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-dvh min-w-0 bg-canvas">
      <DashboardHeader showBackButton title="Transaction Details" />

      <div className="px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-7 flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            onClick={handleOpenReceipt}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-accent px-4 text-sm font-semibold text-white transition-opacity hover:opacity-90"
          >
            <Receipt size={16} />
            View receipt
          </button>
        </div>

        <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm text-muted">
              {isReturn ? "Return details" : "Sale details"}
            </p>

            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink">
              {isReturn ? "Returned transaction" : "Completed sale"}
            </h1>

            <p className="mt-2 break-all text-xs text-muted">
              {isReturn ? "ID-RET" : "ID-INV"}
              {String(transaction?.receiptNumber ?? "").padStart(5, "0") || "No items"}

              {isReturn && (
                <>
                  <br />
                  This transaction represents a return on Item ID-INV
                  {String(transaction?.receiptNumber ?? "").padStart(5, "0")}
                </>
              )}
            </p>
          </div>

          <span
            className={`rounded-full px-3 py-1.5 text-xs font-semibold ${isReturn
                ? "bg-[#FFE0E0] text-[#EF3D3D]"
                : "bg-[#C7FFE7] text-[#00A861]"
              }`}
          >
            {isReturn ? "Returned" : "Completed"}
          </span>
        </div>

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
          <section className="overflow-hidden rounded-2xl border border-line bg-surface">
            <div className="border-b border-line px-5 py-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-semibold text-ink">
                    Items
                  </h2>

                  <p className="mt-1 text-xs text-muted">
                    Amounts displayed in {currency}.
                  </p>
                </div>

                {currency !== baseCurrency && (
                  <span className="rounded-full bg-accent-soft px-3 py-1 text-xs font-medium text-accent">
                    Converted from {baseCurrency}
                  </span>
                )}
              </div>
            </div>

            <div className="divide-y divide-line">
              {convertedItems.map((item, index) => (
                <div
                  key={`${item.productId}-${index}`}
                  className="flex flex-wrap items-start justify-between gap-4 px-5 py-4"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-ink">
                      {item.name}
                    </p>

                    <p className="mt-1 text-xs text-muted">
                      {item.quantity} ×{" "}
                      {formatCurrency(item.price, currency)}
                    </p>

                    {item.discount > 0 && (
                      <p className="mt-1 text-xs text-muted">
                        Discount:{" "}
                        {formatCurrency(item.discount, currency)}
                      </p>
                    )}
                  </div>

                  <p className="text-sm font-semibold tabular-nums text-ink">
                    {formatCurrency(item.lineTotal, currency)}
                  </p>
                </div>
              ))}

              {conversionLoading && (
                <div className="px-5 py-3 text-xs text-muted">
                  Updating currency conversion...
                </div>
              )}
            </div>

            <div className="space-y-1 border-t border-line px-5 py-4">
              <DetailRow
                label="Subtotal"
                value={formatCurrency(displayedSubtotal, currency)}
              />

              <DetailRow
                label="Discount"
                value={formatCurrency(displayedDiscountTotal, currency)}
              />

              <div className="flex items-center justify-between gap-4 border-t border-line pt-4">
                <span className="font-semibold text-ink">
                  {isReturn ? "Total refunded" : "Total"}
                </span>

                <span className="text-lg font-bold tabular-nums text-ink">
                  {formatCurrency(displayedTotal, currency)}
                </span>
              </div>
            </div>
          </section>

          <aside className="h-fit rounded-2xl border border-line bg-surface p-5">
            <h2 className="font-semibold text-ink">
              Transaction information
            </h2>

            <div className="mt-3 divide-y divide-line">
              <DetailRow
                label="Date"
                value={formatDate(transactionDate)}
              />

              <DetailRow
                label={isReturn ? "Refund method" : "Payment method"}
                value={paymentType}
              />

              <DetailRow
                label="Items"
                value={String(items.length)}
              />

              <DetailRow
                label="Quantity"
                value={String(
                  items.reduce(
                    (sum, item) => sum + item.quantity,
                    0
                  )
                )}
              />

              <DetailRow
                label="Base currency"
                value={baseCurrency}
              />

              <DetailRow
                label="Display currency"
                value={currency}
              />

              {!isReturn && (
                <DetailRow
                  label="Profit / Loss"
                  value={formatCurrency(convertedProfit, currency)}
                  textClassName={convertedProfit < 0 ? "text-[#EF3D3D] font-bold" : "text-[#00A861] font-bold"}
                />
              )}


            </div>

            {(transaction?.paymentNote || transaction?.payment_note) && (
              <div className="mt-4 border-t border-line pt-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                  Payment note
                </p>

                <p className="mt-2 text-sm text-ink">
                  {transaction.paymentNote || transaction.payment_note}
                </p>
              </div>
            )}
          </aside>
        </div>
      </div>
    </main>
  );
}
