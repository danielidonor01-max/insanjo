
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  Info,
  Loader2,
  Package,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import api from "../../services/webApi";

const RETURN_TYPES = [
  { label: "Restocked", value: "restocked" },
  { label: "Damaged", value: "damaged" },
  { label: "Expired", value: "expired" },
  { label: "Customer Kept Item", value: "customer_kept" },
  { label: "Supplier Return", value: "supplier_return" },
];

const getSaleId = (sale) =>
  sale?.saleId || sale?._id || sale?.id || sale?.sale?.id || "";

const getProductId = (item) =>
  item?.productId ||
  item?.product?._id ||
  item?.product?.id ||
  item?._id ||
  item?.id ||
  "";

const getItemName = (item) =>
  item?.name ||
  item?.productName ||
  item?.product_name ||
  item?.product?.name ||
  "Unknown product";

const getItemPrice = (item) =>
  Number(item?.price ?? item?.sellingPrice ?? item?.unitPrice ?? 0);

const getItemQuantity = (item) =>
  Number(item?.quantity ?? item?.soldQuantity ?? 0);

const getRemainingQuantity = (item) =>
  Number(item?.remainingQuantity ?? item?.quantity ?? 0);

const getItemDiscount = (item) => Number(item?.discount || 0);

const formatCurrency = (amount, currency = "NGN") => {
  try {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: currency || "NGN",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(Number(amount) || 0);
  } catch {
    return `₦${(Number(amount) || 0).toLocaleString("en-NG", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }
};

const formatDate = (date) => {
  if (!date) return "";
  return new Date(date).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
};

const getDateQuery = (dateString) => {
  const [year, month, day] = dateString.split("-");
  return `${month}/${day}/${year}`;
};

function ReturnSales() {
  const [date, setDate] = useState("");
  const [soldItems, setSoldItems] = useState([]);
  const [selectedItem, setSelectedItem] = useState(null);
  const [quantity, setQuantity] = useState("");
  const [returnType, setReturnType] = useState("restocked");
  const [note, setNote] = useState("");

  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [search, setSearch] = useState("");
  const [showPreview, setShowPreview] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [error, setError] = useState("");

  const [businessCurrency, setBusinessCurrency] = useState("NGN");

  useEffect(() => {
    let active = true;

    const loadCurrency = async () => {
      try {
        const response = await api.get("/pages/business-profile");
        const profile =
          response.data?.business ||
          response.data?.data ||
          response.data;

        const currency =
          profile?.currency ||
          profile?.baseCurrency ||
          profile?.base_currency;

        if (active && currency) {
          setBusinessCurrency(currency);
        }
      } catch {
        // Keep the default currency when the profile is unavailable.
      }
    };

    loadCurrency();

    return () => {
      active = false;
    };
  }, []);

  const resetSelectedItem = () => {
    setSelectedItem(null);
    setQuantity("");
    setReturnType("restocked");
    setNote("");
    setShowPreview(false);
  };

  const fetchSalesByDate = useCallback(async (selectedDate) => {
    if (!selectedDate) return;

    setFetching(true);
    setError("");
    setSoldItems([]);
    resetSelectedItem();

    try {
      const dateQuery = getDateQuery(selectedDate);
      console.log("Dates", selectedDate, dateQuery);


      const response = await api.get(
       `/sales?date=${encodeURIComponent(dateQuery)}`,
        // `/sales?date=${encodeURIComponent("12/5/2026")}`,

      );

      const sales = response.data?.sales;

      if (!Array.isArray(sales)) {
        setSoldItems([]);
        return;
      }

      const items = sales.flatMap((sale) =>
        (Array.isArray(sale?.items) ? sale.items : []).map((item) => ({
          ...item,
          saleId: item?.saleId || getSaleId(sale),
          saleDate:
            item?.saleDate ||
            item?.date ||
            sale?.date ||
            sale?.createdAt ||
            sale?.created_at,
          customerName:
            item?.customerName ||
            sale?.customerName ||
            sale?.customer?.name ||
            sale?.customer ||
            "Walk-in customer",
        })),
      );

      setSoldItems(items);
    } catch (err) {
      setError(
        err?.response?.data?.message ||
        err?.message ||
        "Failed to fetch sales. Please try again.",
      );
      setSoldItems([]);
    } finally {
      setFetching(false);
    }
  }, []);

  useEffect(() => {
    if (date) {
      fetchSalesByDate(date);
    } else {
      setSoldItems([]);
      resetSelectedItem();
    }
  }, [date, fetchSalesByDate]);

  const filteredItems = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return soldItems;

    return soldItems.filter((item) => {
      const searchable = [
        getItemName(item),
        item?.customerName,
        item?.saleId,
        item?.productId,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return searchable.includes(term);
    });
  }, [soldItems, search]);

  const originalQuantity = selectedItem
    ? getItemQuantity(selectedItem)
    : 0;

  const remainingQuantity = selectedItem
    ? getRemainingQuantity(selectedItem)
    : 0;

  const originalPrice = selectedItem
    ? getItemPrice(selectedItem)
    : 0;

  const originalDiscount = selectedItem
    ? getItemDiscount(selectedItem)
    : 0;

  const perUnitDiscount =
    originalQuantity > 0
      ? originalDiscount / originalQuantity
      : 0;

  const effectiveUnitPrice = Math.max(
    0,
    originalPrice - perUnitDiscount,
  );

  const returnQuantity = Number(quantity || 0);
  const refundAmount = effectiveUnitPrice * returnQuantity;

  const isFormValid =
    Boolean(date) &&
    Boolean(selectedItem) &&
    Boolean(getProductId(selectedItem)) &&
    Boolean(getSaleId(selectedItem)) &&
    returnQuantity > 0 &&
    returnQuantity <= remainingQuantity &&
    remainingQuantity > 0;

  const handleItemSelect = (item) => {
    setSelectedItem(item);
    setQuantity("");
    setReturnType("restocked");
    setNote("");
    setShowPreview(false);
  };

  const handleQuantityChange = (value) => {
    const cleanValue = value.replace(/[^\d]/g, "");

    if (!cleanValue) {
      setQuantity("");
      return;
    }

    setQuantity(
      String(Math.min(Number(cleanValue), remainingQuantity)),
    );
  };

  const handlePreview = () => {
    if (!isFormValid) return;
    setShowPreview(true);
  };

  const handleConfirmReturn = async () => {
    if (!isFormValid || submitting) return;

    setSubmitting(true);
    setError("");

    const payload = {
      productId: getProductId(selectedItem),
      saleId: getSaleId(selectedItem),
      returnQuantity,
      returnType,
      note: note.trim(),
    };

    try {
      const response = await api.post("/returnSales", payload, {
        timeout: 90000,
      });

      if (response.data?.success === false) {
        throw new Error(
          response.data?.message || "Unable to process this return.",
        );
      }

      setShowPreview(false);
      setShowSuccess(true);
      setSelectedItem(null);
      setQuantity("");
      setNote("");
      setReturnType("restocked");

      await fetchSalesByDate(date);
    } catch (err) {
      setError(
        err?.response?.data?.message ||
        err?.message ||
        "An error occurred while processing the return.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setDate("");
    setSoldItems([]);
    setSelectedItem(null);
    setQuantity("");
    setReturnType("restocked");
    setNote("");
    setSearch("");
    setError("");
    setShowPreview(false);
  };

  return (
    <div className="min-h-screen bg-canvas px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm text-muted">
              <span>Sales</span>
              <span>/</span>
              <span className="text-ink">Return sales</span>
            </div>

            <h1 className="text-2xl font-semibold tracking-tight text-ink">
              Return Sales
            </h1>

            <p className="mt-1 text-sm text-muted">
              Select the original sale date to find an item for return.
            </p>
          </div>

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center justify-center gap-2 self-start rounded-lg border border-line bg-surface px-4 py-2.5 text-sm font-medium text-ink transition hover:bg-surface-hover"
          >
            <RotateCcw size={16} />
            Reset
          </button>
        </div>

        {error && (
          <div className="mb-5 flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/5 p-4 text-sm text-red-600">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <p>{error}</p>
            <button
              type="button"
              onClick={() => setError("")}
              className="ml-auto shrink-0"
              aria-label="Dismiss error"
            >
              <X size={17} />
            </button>
          </div>
        )}

        <section className="rounded-xl border border-line bg-surface p-5 sm:p-6">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent-soft text-accent">
              <CalendarDays size={19} />
            </div>

            <div>
              <h2 className="font-semibold text-ink">Date of Sale</h2>
              <p className="text-sm text-muted">
                Choose the date the original transaction took place.
              </p>
            </div>
          </div>

          <div className="max-w-md">
            <label
              htmlFor="return-sale-date"
              className="mb-2 block text-sm font-medium text-ink"
            >
              Select sale date <span className="text-red-500">*</span>
            </label>

            <div className="relative">
              <input
                id="return-sale-date"
                type="date"
                value={date}
                onChange={(event) => {
                  setDate(event.target.value);
                  setSearch("");
                }}
                max={new Date().toLocaleDateString("en-CA")}
                className="w-full rounded-lg border border-line bg-canvas px-4 py-3 text-sm text-ink outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/10"
              />
            </div>
          </div>

          {date && (
            <div className="mt-4 flex items-center gap-2 text-sm text-muted">
              <CheckCircle2 size={16} className="text-accent" />
              Showing sales for {formatDate(getDateQuery(date))}
            </div>
          )}
        </section>

        {date && (
          <section className="mt-5 rounded-xl border border-line bg-surface p-5 sm:p-6">
            <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-semibold text-ink">Sold Items</h2>
                <p className="mt-1 text-sm text-muted">
                  Select the product from the original sale.
                </p>
              </div>

              {!fetching && (
                <span className="text-sm text-muted">
                  {soldItems.length} {soldItems.length === 1 ? "item" : "items"} found
                </span>
              )}
            </div>

            {fetching ? (
              <div className="flex flex-col items-center justify-center py-12 text-muted">
                <Loader2 size={25} className="animate-spin text-accent" />
                <p className="mt-3 text-sm">Loading sold items...</p>
              </div>
            ) : soldItems.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-accent-soft text-accent">
                  <Package size={25} />
                </div>
                <h3 className="mt-4 font-semibold text-ink">
                  No Sales Found
                </h3>
                <p className="mt-1 max-w-sm text-sm text-muted">
                  No items were sold on {formatDate(getDateQuery(date))}.
                  Try selecting a different date.
                </p>
              </div>
            ) : (
              <>
                <div className="relative mb-4">
                  <Search
                    size={17}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-muted"
                  />
                  <input
                    type="text"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search product, customer or sale..."
                    className="w-full rounded-lg border border-line bg-canvas py-3 pl-10 pr-4 text-sm text-ink outline-none transition placeholder:text-faint focus:border-accent"
                  />
                </div>

                {filteredItems.length === 0 ? (
                  <p className="py-8 text-center text-sm text-muted">
                    No matching items found.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {filteredItems.map((item, index) => {
                      const isSelected =
                        selectedItem === item ||
                        (selectedItem &&
                          getSaleId(selectedItem) === getSaleId(item) &&
                          getProductId(selectedItem) === getProductId(item));

                      const available = getRemainingQuantity(item);

                      return (
                        <button
                          type="button"
                          key={`${getSaleId(item)}-${getProductId(item)}-${index}`}
                          onClick={() => handleItemSelect(item)}
                          disabled={available <= 0}
                          className={`flex w-full items-center justify-between gap-4 rounded-lg border p-4 text-left transition ${isSelected
                              ? "border-accent bg-accent-soft"
                              : "border-line bg-canvas hover:border-accent/50"
                            } disabled:cursor-not-allowed disabled:opacity-50`}
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-surface text-muted">
                              <Package size={19} />
                            </div>

                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium text-ink">
                                {getItemName(item)}
                              </p>
                              <p className="mt-1 text-xs text-muted">
                                {item?.customerName || "Walk-in customer"}
                                {" · "}
                                Sold: {getItemQuantity(item)}
                              </p>
                            </div>
                          </div>

                          <div className="shrink-0 text-right">
                            <p className="text-sm font-semibold text-ink">
                              {formatCurrency(getItemPrice(item), businessCurrency)}
                            </p>
                            <p className="mt-1 text-xs text-muted">
                              {available > 0
                                ? `${available} available`
                                : "Fully returned"}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </section>
        )}

        {selectedItem && (
          <section className="mt-5 rounded-xl border border-line bg-surface p-5 sm:p-6">
            <div className="mb-5 flex items-center justify-between gap-3">
              <div>
                <h2 className="font-semibold text-ink">Return Details</h2>
                <p className="mt-1 text-sm text-muted">
                  Review the item and provide the return information.
                </p>
              </div>

              <button
                type="button"
                onClick={resetSelectedItem}
                className="text-sm font-medium text-muted transition hover:text-ink"
              >
                Change item
              </button>
            </div>

            <div className="mb-5 rounded-lg border border-line bg-canvas p-4">
              <p className="text-xs text-muted">Selected item</p>
              <p className="mt-1 font-semibold text-ink">
                {getItemName(selectedItem)}
              </p>
              <p className="mt-1 text-xs text-muted">
                Original quantity: {originalQuantity}
                {" · "}
                Remaining: {remainingQuantity}
              </p>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="return-quantity"
                  className="mb-2 block text-sm font-medium text-ink"
                >
                  Quantity to Return <span className="text-red-500">*</span>
                </label>

                <input
                  id="return-quantity"
                  type="number"
                  min="1"
                  max={remainingQuantity}
                  value={quantity}
                  onChange={(event) =>
                    handleQuantityChange(event.target.value)
                  }
                  placeholder="Enter quantity"
                  className="w-full rounded-lg border border-line bg-canvas px-4 py-3 text-sm text-ink outline-none transition focus:border-accent"
                />

                <p className="mt-1.5 text-xs text-muted">
                  Maximum returnable quantity: {remainingQuantity}
                </p>
              </div>

              <div>
                <label
                  htmlFor="return-type"
                  className="mb-2 block text-sm font-medium text-ink"
                >
                  Return Type <span className="text-red-500">*</span>
                </label>

                <div className="relative">
                  <select
                    id="return-type"
                    value={returnType}
                    onChange={(event) => setReturnType(event.target.value)}
                    className="w-full appearance-none rounded-lg border border-line bg-canvas px-4 py-3 pr-10 text-sm text-ink outline-none transition focus:border-accent"
                  >
                    {RETURN_TYPES.map((type) => (
                      <option key={type.value} value={type.value}>
                        {type.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    size={17}
                    className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted"
                  />
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-ink">
                  Selling Price (per unit)
                </label>
                <div className="rounded-lg border border-line bg-canvas px-4 py-3 text-sm font-medium text-ink">
                  {formatCurrency(effectiveUnitPrice, businessCurrency)}
                </div>
                {originalDiscount > 0 && (
                  <p className="mt-1.5 text-xs text-muted">
                    Includes discount of{" "}
                    {formatCurrency(perUnitDiscount, businessCurrency)} per item.
                  </p>
                )}
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-ink">
                  Total Refund
                </label>
                <div className="rounded-lg border border-line bg-accent-soft px-4 py-3 text-sm font-semibold text-accent">
                  {formatCurrency(refundAmount, businessCurrency)}
                </div>
              </div>
            </div>

            <div className="mt-5">
              <label
                htmlFor="return-note"
                className="mb-2 block text-sm font-medium text-ink"
              >
                Note <span className="font-normal text-muted">(Optional)</span>
              </label>
              <textarea
                id="return-note"
                rows={3}
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder="Reason for return..."
                className="w-full resize-y rounded-lg border border-line bg-canvas px-4 py-3 text-sm text-ink outline-none transition placeholder:text-faint focus:border-accent"
              />
            </div>

            <div className="mt-5 flex items-start gap-2 rounded-lg bg-canvas p-3 text-sm text-muted">
              <Info size={17} className="mt-0.5 shrink-0" />
              <p>
                Returns are processed in the business's base currency for
                transparency.
              </p>
            </div>

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={resetSelectedItem}
                className="rounded-lg border border-line px-5 py-3 text-sm font-medium text-ink transition hover:bg-surface-hover"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handlePreview}
                disabled={!isFormValid}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-accent px-5 py-3 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Preview Return
              </button>
            </div>
          </section>
        )}
      </div>

      {showPreview && selectedItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-xl border border-line bg-surface p-6 shadow-xl">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-ink">
                Confirm Return
              </h2>
              <button
                type="button"
                onClick={() => setShowPreview(false)}
                className="rounded-lg p-2 text-muted transition hover:bg-surface-hover hover:text-ink"
                aria-label="Close preview"
              >
                <X size={19} />
              </button>
            </div>

            <p className="text-sm text-muted">
              Please review the return details before proceeding.
            </p>

            <div className="mt-5 space-y-4 rounded-lg bg-canvas p-4">
              <div>
                <p className="text-xs text-muted">Item</p>
                <p className="mt-1 text-sm font-semibold text-ink">
                  {getItemName(selectedItem)}
                </p>
              </div>

              <div className="flex justify-between gap-4">
                <span className="text-sm text-muted">Quantity</span>
                <span className="text-sm font-medium text-ink">
                  {returnQuantity}
                </span>
              </div>

              <div className="flex justify-between gap-4">
                <span className="text-sm text-muted">Return type</span>
                <span className="text-sm font-medium text-ink">
                  {RETURN_TYPES.find((type) => type.value === returnType)?.label}
                </span>
              </div>

              <div className="flex justify-between gap-4">
                <span className="text-sm text-muted">Unit selling price</span>
                <span className="text-sm font-medium text-ink">
                  {formatCurrency(effectiveUnitPrice, businessCurrency)}
                </span>
              </div>

              {note.trim() && (
                <div>
                  <p className="text-xs text-muted">Note</p>
                  <p className="mt-1 text-sm text-ink">{note}</p>
                </div>
              )}

              <div className="border-t border-line pt-4">
                <div className="flex justify-between gap-4">
                  <span className="text-sm font-medium text-ink">
                    Total Refund
                  </span>
                  <span className="text-base font-bold text-accent">
                    {formatCurrency(refundAmount, businessCurrency)}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => setShowPreview(false)}
                disabled={submitting}
                className="flex-1 rounded-lg border border-line px-4 py-3 text-sm font-medium text-ink transition hover:bg-surface-hover disabled:opacity-50"
              >
                Go Back
              </button>

              <button
                type="button"
                onClick={handleConfirmReturn}
                disabled={submitting}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg bg-accent px-4 py-3 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 size={17} className="animate-spin" />
                    Processing...
                  </>
                ) : (
                  <>
                    <Check size={17} />
                    Confirm Return
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {showSuccess && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-xl border border-line bg-surface p-7 text-center shadow-xl">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-accent-soft text-accent">
              <CheckCircle2 size={30} />
            </div>

            <h2 className="mt-4 text-lg font-semibold text-ink">
              Return Successful
            </h2>

            <p className="mt-2 text-sm text-muted">
              The item return has been processed successfully.
            </p>

            <button
              type="button"
              onClick={() => setShowSuccess(false)}
              className="mt-6 w-full rounded-lg bg-accent px-4 py-3 text-sm font-semibold text-white transition hover:opacity-90"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default ReturnSales;
