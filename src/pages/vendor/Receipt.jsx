import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowLeft, Download, FileText, Image as ImageIcon } from "lucide-react";
import { toPng } from "html-to-image";

import Logo from "../../components/Logo";
import { useAuthContext } from "../../context/AuthContext";
import useVendorDashboard from "../../hooks/vendor/useVendorDashboard";
import { convertCurrency } from "../../utils/vendor/currencyConversion";
import { getCurrencyCode, formatCurrency } from "../../utils/vendor/currency";
import DashboardHeader from "../../components/vendor/dashboard/DashboardHeader";

export const currencyOverrides = {
  // — Africa / existing ones —
  NGN: { name: "Nigerian Naira", symbol: "₦" },
  GHS: { name: "Ghanaian Cedi", symbol: "₵" },
  ZAR: { name: "South African Rand", symbol: "R" },
  KES: { name: "Kenyan Shilling", symbol: "Sh" },
  UGX: { name: "Ugandan Shilling", symbol: "USh" },
  TZS: { name: "Tanzanian Shilling", symbol: "TSh" },
  EGP: { name: "Egyptian Pound", symbol: "£" },
  DZD: { name: "Algerian Dinar", symbol: "د.ج" },
  MAD: { name: "Moroccan Dirham", symbol: "د.م." },
  SDG: { name: "Sudanese Pound", symbol: "£" },
  ETB: { name: "Ethiopian Birr", symbol: "Br" },
  XOF: { name: "West African CFA Franc", symbol: "CFA Fr" },
  XAF: { name: "Central African CFA Franc", symbol: "CFA Fr" },
  BWP: { name: "Botswana Pula", symbol: "P" },
  MZN: { name: "Mozambican Metical", symbol: "MT" },
  ZMW: { name: "Zambian Kwacha", symbol: "ZK" },
  LRD: { name: "Liberian Dollar", symbol: "$" },
  SLL: { name: "Sierra Leonean Leone", symbol: "Le" },
  GMD: { name: "Gambian Dalasi", symbol: "D" },
  RWF: { name: "Rwandan Franc", symbol: "FRw" },
  MWK: { name: "Malawian Kwacha", symbol: "MK" },
  SCR: { name: "Seychellois Rupee", symbol: "₨" },
  MUR: { name: "Mauritian Rupee", symbol: "₨" },
  NAD: { name: "Namibian Dollar", symbol: "$" },
  SOS: { name: "Somali Shilling", symbol: "Sh" },
  LSL: { name: "Lesotho Loti", symbol: "L" },
  SZL: { name: "Eswatini Lilangeni", symbol: "E" },
  DJF: { name: "Djiboutian Franc", symbol: "Fdj" },

  // — Common Global / Major Currencies —
  USD: { name: "United States Dollar", symbol: "$" },
  EUR: { name: "Euro", symbol: "€" },
  GBP: { name: "British Pound", symbol: "£" },
  JPY: { name: "Japanese Yen", symbol: "¥" },
  CNY: { name: "Chinese Yuan", symbol: "¥" },
  INR: { name: "Indian Rupee", symbol: "₹" },
  CAD: { name: "Canadian Dollar", symbol: "$" },
  AUD: { name: "Australian Dollar", symbol: "$" },
  NZD: { name: "New Zealand Dollar", symbol: "$" },
  CHF: { name: "Swiss Franc", symbol: "Fr" },
  SEK: { name: "Swedish Krona", symbol: "kr" },
  NOK: { name: "Norwegian Krone", symbol: "kr" },
  DKK: { name: "Danish Krone", symbol: "kr" },
  SGD: { name: "Singapore Dollar", symbol: "$" },
  HKD: { name: "Hong Kong Dollar", symbol: "$" },
  KRW: { name: "South Korean Won", symbol: "₩" },
  MXN: { name: "Mexican Peso", symbol: "$" },
  BRL: { name: "Brazilian Real", symbol: "R$" },
  ARS: { name: "Argentine Peso", symbol: "$" },
  TRY: { name: "Turkish Lira", symbol: "₺" },
  RUB: { name: "Russian Ruble", symbol: "₽" },
  AED: { name: "United Arab Emirates Dirham", symbol: "د.إ" },
  SAR: { name: "Saudi Riyal", symbol: "ر.س" },
  THB: { name: "Thai Baht", symbol: "฿" },
  IDR: { name: "Indonesian Rupiah", symbol: "Rp" },
  MYR: { name: "Malaysian Ringgit", symbol: "RM" },
  PHP: { name: "Philippine Peso", symbol: "₱" },
  VND: { name: "Vietnamese Dong", symbol: "₫" },
  PKR: { name: "Pakistani Rupee", symbol: "₨" },
  BDT: { name: "Bangladeshi Taka", symbol: "৳" },
  LKR: { name: "Sri Lankan Rupee", symbol: "Rs" },
  NPR: { name: "Nepalese Rupee", symbol: "₨" },
  // ensure duplicate key removed earlier

  // You can continue adding more as you need...
};

const CURRENCIES = [
  "NGN", "USD", "GBP", "EUR", "CAD", "AUD", "GHS", "KES",
  "ZAR", "UGX", "TZS", "XOF", "XAF", "INR", "JPY", "CNY",
  "AED", "SAR", "CHF", "NZD", "SGD",
];

function formatDate(value) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function ReceiptLine({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <span className="text-sm text-muted">{label}</span>
      <span className="text-right text-sm font-medium text-ink">{value}</span>
    </div>
  );
}

export default function Receipt() {
  const location = useLocation();
  const receiptRef = useRef(null);

  const receiptData = location.state?.receiptData;

  const { user } = useAuthContext();

  const userId =
    user?._id || user?.id || user?.userId || user?.user_id || null;

  const { dashboard } = useVendorDashboard(userId);

  const baseCurrency = getCurrencyCode(
    receiptData?.baseCurrency ||
    dashboard.business?.businessProfile?.base_currency
  );

  const [selectedCurrency, setSelectedCurrency] = useState(baseCurrency);
  const [convertedItems, setConvertedItems] = useState([]);
  const [convertedTotals, setConvertedTotals] = useState({
    subtotal: 0,
    discountTotal: 0,
    total: 0,
  });
  const [converting, setConverting] = useState(false);
  const [exportingImage, setExportingImage] = useState(false);

  const isReturn = receiptData?.documentType === "return";

  useEffect(() => {
    setSelectedCurrency(baseCurrency);
  }, [baseCurrency]);

  useEffect(() => {
    if (!receiptData) return;

    let active = true;

    async function convertReceipt() {
      const source = String(baseCurrency || "NGN").toUpperCase();
      const target = String(selectedCurrency || source).toUpperCase();

      setConverting(true);

      try {
        const items = await Promise.all(
          (receiptData.items || []).map(async (item) => {
            const price = await convertCurrency(item.price, source, target);
            const discount = await convertCurrency(
              item.discount || 0,
              source,
              target
            );
            const lineTotal = await convertCurrency(
              item.lineTotal ?? item.price * item.quantity - (item.discount || 0),
              source,
              target
            );

            return {
              ...item,
              price,
              discount,
              lineTotal,
            };
          })
        );

        const [subtotal, discountTotal, total] = await Promise.all([
          convertCurrency(receiptData.subtotal || 0, source, target),
          convertCurrency(receiptData.discountTotal || 0, source, target),
          convertCurrency(receiptData.total || 0, source, target),
        ]);

        if (active) {
          setConvertedItems(items);
          setConvertedTotals({ subtotal, discountTotal, total });
        }
      } catch (error) {
        console.error("Receipt currency conversion failed:", error);

        if (active) {
          setConvertedItems(receiptData.items || []);
          setConvertedTotals({
            subtotal: receiptData.subtotal || 0,
            discountTotal: receiptData.discountTotal || 0,
            total: receiptData.total || 0,
          });
        }
      } finally {
        if (active) setConverting(false);
      }
    }

    convertReceipt();

    return () => {
      active = false;
    };
  }, [receiptData, baseCurrency, selectedCurrency]);

  const businessProfile = dashboard.business?.businessProfile || {};

  const businessName = useMemo(
    () =>
      receiptData?.storeName ||
      businessProfile.business_name ||
      businessProfile.businessName ||
      dashboard.business?.businessName ||
      "Your business",
    [receiptData, businessProfile, dashboard.business]
  );




  const handleShareImage = async () => {
    const element = receiptRef.current;

    if (!element || !convertedItems.length || converting || exportingImage) {
      return;
    }

    setExportingImage(true);

    try {
      // Wait for fonts and layout to finish rendering
      if (document.fonts?.ready) {
        await document.fonts.ready;
      }

      await new Promise((resolve) =>
        requestAnimationFrame(() =>
          requestAnimationFrame(resolve)
        )
      );

      // Measure the complete receipt, not just its visible portion
      const rect = element.getBoundingClientRect();

      const width = Math.ceil(rect.width);
      const height = Math.ceil(
        Math.max(
          element.scrollHeight,
          element.offsetHeight,
          rect.height
        )
      );

      if (!width || !height) {
        throw new Error("Receipt dimensions could not be determined.");
      }

      const dataUrl = await toPng(element, {
        cacheBust: true,
        pixelRatio: 2,
        // backgroundColor: "#ffffff",
        width,
        height,

        // Apply these styles to the export clone only.
        style: {
          width: `${width}px`,
          height: `${height}px`,
          maxHeight: "none",
          overflow: "visible",
          transform: "none",
          margin: "0",
        },
      });

      const link = document.createElement("a");

      link.download = `insanjo-receipt-${Date.now()}.png`;
      link.href = dataUrl;

      document.body.appendChild(link);
      link.click();
      link.remove();

    } catch (error) {
      console.error("Receipt image export failed:", error);

      window.alert(
        "Unable to generate the receipt image. Please try again."
      );
    } finally {
      setExportingImage(false);
    }
  };



  const handleSharePDF = () => {
    if (converting || !convertedItems.length) return;
    window.print();
  };

  if (!receiptData) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-12 text-center">
        <div className="rounded-2xl border border-line bg-surface px-6 py-12">
          <FileText size={28} className="mx-auto text-muted" />
          <h1 className="mt-4 text-lg font-semibold text-ink">
            Receipt unavailable
          </h1>
          <p className="mt-2 text-sm text-muted">
            The receipt data could not be loaded. Open a transaction and try again.
          </p>
          <Link
            to="/vendor/sales"
            className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-accent"
          >
            <ArrowLeft size={16} />
            Back to sales
          </Link>
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-dvh bg-surface min-w-0">
      <DashboardHeader showBackButton title="Receipt" />
      <main className=" px-4 py-7 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-wrap items-center  gap-3 print:hidden">

          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="receipt-currency" className="text-sm text-muted">
              Receipt currency
            </label>
            <select
              id="receipt-currency"
              value={selectedCurrency}
              onChange={(event) => setSelectedCurrency(event.target.value)}
              className="h-10 rounded-lg pr-6 border border-line bg-surface px-3 text-sm font-medium text-ink outline-none focus:border-accent"
            >
              {!CURRENCIES.includes(baseCurrency) && (
                <option value={baseCurrency}>{baseCurrency}</option>
              )}
              {CURRENCIES.map((currency) => (
                <option key={currency} value={currency}>
                  {currency}
                  {currency === baseCurrency ? " (Base)" : ""}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="mb-3 flex items-center justify-between gap-3 print:hidden">
          <p className="text-xs text-muted">
            Original transaction currency: <strong>{baseCurrency}</strong>
          </p>
          {converting && (
            <p className="text-xs text-muted">Converting receipt...</p>
          )}
        </div>
        <section
          ref={receiptRef}
          className="mx-auto box-border max-w-xl rounded-2xl border border-line bg-surface p-6 text-ink sm:p-9"
        >
          <div className="flex items-center justify-between gap-4">
            <Logo height={32} className="w-auto" />
            <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
              Powered by Insanjo
            </span>
          </div>
          <div className="mt-8 flex flex-wrap items-start justify-between gap-4 border-b border-dashed border-line pb-5">
            <div>
              <p className="text-sm font-semibold ">
                {businessName}
              </p>
              <h1 className="mt-1 text-lg font-bold ">
                {isReturn ? "Returns Receipt" : "Sales Receipt"}
              </h1>
            </div>
            <div className="text-right">
              <p className="text-xs text-muted">
                {formatDate(receiptData.saleDate)}
              </p>
              {receiptData.transactionId && (
                <p className="mt-1 break-all text-[10px]">
                  ID: {receiptData.transactionId}
                </p>
              )}
            </div>
          </div>
          <div className="mt-6">
            <h2 className="mb-2 text-[11px] font-bold  text-muted">
              Items
            </h2>
            {convertedItems.map((item, index) => (
              <div
                key={`${item.productId || item.name}-${index}`}
                className="flex items-start justify-between gap-4 border-b border-line py-4 last:border-0"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold ">
                    {item.name || "Item"}
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    {item.quantity} ×{" "}
                    {formatCurrency(item.price, selectedCurrency)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold tabular-nums ">
                    {formatCurrency(
                      item.price * item.quantity,
                      selectedCurrency
                    )}
                  </p>
                  {Number(item.discount) > 0 && (
                    <p className="mt-1 text-xs tabular-nums text-red-600">
                      -{formatCurrency(item.discount, selectedCurrency)}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
          <div className="mt-5 border-t border-dashed border-line pt-4">
            <ReceiptLine
              label={isReturn ? "Refund method" : "Payment method"}
              value={receiptData.paymentType || "N/A"}
            />
            {receiptData.paymentNote && (
              <ReceiptLine label="Note" value={receiptData.paymentNote} />
            )}
            <div className="mt-2 flex items-center justify-between gap-4 border-t border-line pt-5">
              <span className="text-sm font-bold ">
                {isReturn ? "Total refunded" : "Total"}
              </span>
              <span className="text-xl font-extrabold tabular-nums ">
                {formatCurrency(convertedTotals.total, selectedCurrency)}
              </span>
            </div>
          </div>
          {selectedCurrency !== baseCurrency && (
            <p className="mt-5 rounded-lg bg-slate-50 px-3 py-2 text-[10px] leading-5 text-muted">
              Displayed in {selectedCurrency}. Original transaction recorded in{" "}
              {baseCurrency}. Converted figures are for reference only.
            </p>
          )}
          <div className="mt-8 border-t border-dashed border-line pt-5 text-center">
            <p className="text-xs text-muted">
              Thank you for your business.
            </p>
            <p className="mt-2 text-[10px] text-slate-400">
              Powered by Insanjo
            </p>
          </div>
        </section>
        <div className="mx-auto mt-6 flex max-w-xl flex-col gap-3 sm:flex-row print:hidden">
          <button
            type="button"
            onClick={handleShareImage}
            disabled={converting || exportingImage || !convertedItems.length}
            className="inline-flex h-11 py-4  flex-1 items-center justify-center gap-2 rounded-xl bg-accent px-4 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <ImageIcon size={17} />
            {exportingImage ? "Generating image..." : "Share as Image"}
          </button>
          <button
            type="button"
            onClick={handleSharePDF}
            disabled={converting || !convertedItems.length}
            className="inline-flex h-12 py-4 flex-1 items-center justify-center gap-2 rounded-xl border border-line bg-surface px-4 text-sm font-semibold text-ink transition-colors hover:bg-canvas disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download size={17} />
            Save as PDF
          </button>
        </div>
        <style>{`
          @media print {
            @page { size: auto; margin: 12mm; }
            body { background: #fff !important; }
            body * { visibility: hidden; }
            section, section * { visibility: visible; }
            section {
              position: absolute !important;
              left: 0 !important;
              top: 0 !important;
              width: 100% !important;
              max-width: 100% !important;
              border: 0 !important;
              box-shadow: none !important;
            }
          }
        `}</style>
      </main>
    </div>
  );
}