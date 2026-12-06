
import { useEffect, useMemo, useRef, useState } from "react";
import {
    AlertCircle,
    CheckCircle2,
    Coins,
    Loader2,
    X,
} from "lucide-react";

import api from "../../services/webApi";

import {
    fetchCurrencies,
    getUserCurrency,
    updateUserCurrency,
} from "../../services/vendor/currrency";

const getErrorMessage = (error) =>
    error?.response?.data?.message ||
    error?.message ||
    "Something went wrong. Please try again.";

function CurrencyModal({
    visible,
    onClose,
    baseCurrency = "NGN",
    onCurrencyChange,
    inventoryList = [],
    setInventoryList,
}) {
    const [currency, setCurrency] = useState("NGN");
    const [options, setOptions] = useState([]);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const closeTimeoutRef = useRef(null);
    const isSavingRef = useRef(false);

    const normalizedBaseCurrency = String(
        baseCurrency || "NGN"
    ).toUpperCase();

    const selectedOption = useMemo(
        () => options.find((option) => option.value === currency),
        [options, currency]
    );

    // Load available currencies and the saved user preference.
    useEffect(() => {
        if (!visible) return;

        let active = true;

        const initialize = async () => {
            setLoading(true);
            setError("");
            setSuccess("");

            try {
                const [currencyList, userCurrencyResponse] =
                    await Promise.all([
                        fetchCurrencies(normalizedBaseCurrency),
                        getUserCurrency(),
                    ]);

                if (!active) return;

                const normalizedOptions = (
                    Array.isArray(currencyList) ? currencyList : []
                )
                    .map((item) => {
                        const value = String(
                            item.value ||
                                item.currency ||
                                item.code ||
                                ""
                        ).toUpperCase();

                        if (!value) return null;

                        return {
                            value,
                            label:
                                item.label ||
                                `${value} — ${item.name || value}`,
                            rate: item.rate,
                        };
                    })
                    .filter(Boolean)
                    .sort((a, b) =>
                        a.label.localeCompare(b.label)
                    );

                setOptions(normalizedOptions);

                const savedCurrency = String(
                    userCurrencyResponse?.currency ||
                        normalizedBaseCurrency
                ).toUpperCase();

                const initialCurrency = normalizedOptions.some(
                    (item) => item.value === savedCurrency
                )
                    ? savedCurrency
                    : normalizedOptions.some(
                          (item) =>
                              item.value === normalizedBaseCurrency
                      )
                      ? normalizedBaseCurrency
                      : normalizedOptions[0]?.value || "";

                setCurrency(initialCurrency);

                if (normalizedOptions.length === 0) {
                    setError("No currencies are currently available.");
                }
            } catch (err) {
                console.error("Currency initialization:", err);

                if (active) {
                    setError(getErrorMessage(err));
                }
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        };

        initialize();

        return () => {
            active = false;
        };
    }, [visible, normalizedBaseCurrency]);

    // Clean up pending timers when the component unmounts.
    useEffect(() => {
        return () => {
            if (closeTimeoutRef.current) {
                clearTimeout(closeTimeoutRef.current);
            }
        };
    }, []);

    const handleClose = () => {
        if (isSavingRef.current) return;

        if (closeTimeoutRef.current) {
            clearTimeout(closeTimeoutRef.current);
        }

        setError("");
        setSuccess("");
        onClose?.();
    };

    const handleSave = async (event) => {
        event.preventDefault();

        if (isSavingRef.current) return;

        if (!currency) {
            setError("Please select a display currency.");
            return;
        }

        isSavingRef.current = true;
        setSaving(true);
        setError("");
        setSuccess("");

        try {
            // Save the user's display currency preference.
            const preferenceResponse = await updateUserCurrency(currency);

            if (preferenceResponse?.success === false) {
                throw new Error(
                    preferenceResponse.message ||
                        "Failed to update display currency."
                );
            }

            // Optional bulk conversion for inventory managed by the parent.
            if (
                currency !== normalizedBaseCurrency &&
                Array.isArray(inventoryList) &&
                inventoryList.length > 0 &&
                typeof setInventoryList === "function"
            ) {
                const conversionResponse = await api.post(
                    "/pages/convert/bulk",
                    {
                        from: normalizedBaseCurrency,
                        to: currency,
                        items: inventoryList.map((item) => ({
                            id: item.id,
                            price: Number(item.sellingPrice),
                        })),
                    }
                );

                if (conversionResponse.data?.success === false) {
                    throw new Error(
                        conversionResponse.data?.message ||
                            "Currency preference saved, but inventory conversion failed."
                    );
                }

                const convertedItems =
                    conversionResponse.data?.convertedItems || [];

                const priceMap = new Map(
                    convertedItems.map((item) => [
                        String(item.id),
                        Number(item.convertedPrice),
                    ])
                );

                setInventoryList((previousItems) =>
                    previousItems.map((item) => ({
                        ...item,
                        convertedPrice:
                            priceMap.get(String(item.id)) ??
                            item.sellingPrice,
                        convertedCurrency: currency,
                    }))
                );
            } else if (
                currency === normalizedBaseCurrency &&
                Array.isArray(inventoryList) &&
                typeof setInventoryList === "function"
            ) {
                setInventoryList((previousItems) =>
                    previousItems.map((item) => ({
                        ...item,
                        convertedPrice: item.sellingPrice,
                        convertedCurrency: normalizedBaseCurrency,
                    }))
                );
            }

            // Update the parent component.
            onCurrencyChange?.(currency);

            setSuccess("Display currency updated successfully.");

            // Reload the website so all pages use the new currency.
            closeTimeoutRef.current = setTimeout(() => {
                window.location.reload();
            }, 700);
        } catch (err) {
            console.error("Currency update:", err);
            setError(getErrorMessage(err));
        } finally {
            isSavingRef.current = false;
            setSaving(false);
        }
    };

    if (!visible) return null;

    return (
        <div
            className="fixed inset-0 z-100 flex items-center justify-center bg-black/50 px-4 py-6"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) {
                    handleClose();
                }
            }}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="currency-modal-title"
                className="w-full max-w-md overflow-hidden rounded-2xl border border-line bg-surface"
            >
                {/* Header */}
                <div className="flex items-center justify-between border-b border-line px-5 py-4">
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent-soft text-accent">
                            <Coins size={20} />
                        </div>

                        <div>
                            <h2
                                id="currency-modal-title"
                                className="font-semibold text-ink"
                            >
                                Select Currency
                            </h2>

                            <p className="mt-0.5 text-xs text-muted">
                                Manage your display currency
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={handleClose}
                        disabled={saving}
                        aria-label="Close currency settings"
                        className="rounded-lg p-2 text-muted transition hover:bg-surface-hover hover:text-ink disabled:opacity-50"
                    >
                        <X size={19} />
                    </button>
                </div>

                {/* Form */}
                <form onSubmit={handleSave} className="space-y-5 p-5">
                    {/* Error message */}
                    {error && (
                        <div className="flex items-start gap-2 rounded-lg border border-red-500/20 bg-red-500/5 p-3 text-sm text-red-600">
                            <AlertCircle
                                size={17}
                                className="mt-0.5 shrink-0"
                            />
                            <p>{error}</p>
                        </div>
                    )}

                    {/* Success message */}
                    {success && (
                        <div className="flex items-start gap-2 rounded-lg border border-green-500/20 bg-green-500/5 p-3 text-sm text-green-600">
                            <CheckCircle2
                                size={17}
                                className="mt-0.5 shrink-0"
                            />
                            <p>{success}</p>
                        </div>
                    )}

                    {loading ? (
                        <div className="flex min-h-40 flex-col items-center justify-center gap-3">
                            <Loader2
                                size={25}
                                className="animate-spin text-accent"
                            />

                            <p className="text-sm text-muted">
                                Loading currency options...
                            </p>
                        </div>
                    ) : options.length === 0 ? (
                        <div className="py-8 text-center">
                            <Coins
                                size={28}
                                className="mx-auto mb-3 text-muted"
                            />

                            <p className="text-sm font-medium text-ink">
                                No currencies available
                            </p>

                            <p className="mt-1 text-xs text-muted">
                                Please try again later.
                            </p>
                        </div>
                    ) : (
                        <>
                            {/* Base currency */}
                            <div>
                                <label
                                    htmlFor="baseCurrency"
                                    className="mb-2 block text-sm font-medium text-ink"
                                >
                                    Base Currency
                                </label>

                                <input
                                    id="baseCurrency"
                                    value={normalizedBaseCurrency}
                                    readOnly
                                    className="w-full cursor-not-allowed rounded-lg border border-line bg-canvas px-4 py-3 text-sm text-muted outline-none"
                                />

                                <p className="mt-1.5 text-xs text-muted">
                                    Your base currency is used for product
                                    creation and sales transactions.
                                </p>
                            </div>

                            {/* Display currency */}
                            <div>
                                <label
                                    htmlFor="displayCurrency"
                                    className="mb-2 block text-sm font-medium text-ink"
                                >
                                    Display Currency
                                </label>

                                <select
                                    id="displayCurrency"
                                    value={currency}
                                    onChange={(event) =>
                                        setCurrency(event.target.value)
                                    }
                                    disabled={saving}
                                    className="w-full rounded-lg border border-line bg-canvas px-4 py-3 text-sm text-ink outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/10 disabled:opacity-60"
                                >
                                    <option value="">
                                        Select display currency
                                    </option>

                                    {options.map((option) => (
                                        <option
                                            key={option.value}
                                            value={option.value}
                                        >
                                            {option.label}
                                        </option>
                                    ))}
                                </select>

                                {selectedOption?.rate != null && (
                                    <p className="mt-1.5 text-xs text-muted">
                                        Exchange rate:{" "}
                                        {Number(
                                            selectedOption.rate
                                        ).toLocaleString()}
                                    </p>
                                )}
                            </div>

                            {/* Information */}
                            <div className="rounded-lg border border-line bg-canvas p-4">
                                <p className="text-sm leading-relaxed text-muted">
                                    Changing your display currency changes
                                    how prices are presented in your
                                    dashboard. It does not change the
                                    original prices or the currency used
                                    when adding products and recording
                                    sales. Transactions continue to use
                                    your base currency.
                                </p>
                            </div>
                        </>
                    )}

                    {/* Actions */}
                    <div className="flex flex-col-reverse gap-3 border-t border-line pt-4 sm:flex-row sm:justify-end">
                        <button
                            type="button"
                            onClick={handleClose}
                            disabled={saving}
                            className="rounded-lg border border-line bg-surface px-5 py-2.5 text-sm font-medium text-ink transition hover:bg-surface-hover disabled:opacity-50"
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            disabled={
                                loading ||
                                saving ||
                                options.length === 0 ||
                                !currency
                            }
                            className="inline-flex items-center justify-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {saving ? (
                                <>
                                    <Loader2
                                        size={16}
                                        className="animate-spin"
                                    />
                                    Saving...
                                </>
                            ) : (
                                "Save Changes"
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default CurrencyModal;
