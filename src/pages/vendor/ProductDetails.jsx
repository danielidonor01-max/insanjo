
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
    ArrowLeft,
    Barcode,
    Boxes,
    CalendarDays,
    Camera,
    Check,
    ChevronDown,
    ChevronUp,
    Clock3,
    Image as ImageIcon,
    LoaderCircle,
    Minus,
    Package,
    Plus,
    RefreshCw,
    Save,
    Trash2,
    TrendingUp,
    X,
} from "lucide-react";

import api from "../../services/webApi";

const conversionCache = new Map();

async function convertAmount(amount, fromCurrency, toCurrency) {
    const value = Number(amount) || 0;
    const from = String(fromCurrency || "NGN").trim().toUpperCase();
    const to = String(toCurrency || "NGN").trim().toUpperCase();

    if (value === 0 || from === to) return value;

    const cacheKey = `${from}_${to}_${value}`;

    if (conversionCache.has(cacheKey)) {
        return conversionCache.get(cacheKey);
    }

    try {
        const response = await api.get("/pages/convert", {
            params: {
                from,
                to,
                amount: value,
            },
        });

        const converted = Number(response.data?.convertedAmount);

        if (Number.isFinite(converted)) {
            conversionCache.set(cacheKey, converted);
            return converted;
        }

        console.error("Currency conversion response:", response.data);
        return value;
    } catch (error) {
        console.error(
            "Currency conversion error:",
            error?.response?.data || error
        );
        return value;
    }
}

function getProduct(data) {
    return data?.product ?? data?.data?.product ?? data?.data ?? data;
}

function getMovements(data) {
    const result = data?.movements ?? data?.data?.movements ?? data?.data;
    return Array.isArray(result) ? result : [];
}

function normalizeProduct(product) {
    return {
        ...product,
        id: product?.id,
        name: product?.name ?? "",
        description: product?.description ?? "",
        availableStock: Number(
            product?.availableStock ?? product?.available_stock ?? 0
        ),
        maxStock: Number(
            product?.maxStock ??
            product?.max_stock ??
            product?.available_stock ??
            product?.availableStock ??
            0
        ),
        purchasePrice: Number(
            product?.purchasePrice ?? product?.purchase_price ?? 0
        ),
        sellingPrice: Number(
            product?.sellingPrice ?? product?.selling_price ?? 0
        ),
        productPublicId:
            product?.productPublicId ?? product?.public_id ?? "",
        stockDate: product?.stockDate ?? product?.stock_date ?? null,
        expiryDate: product?.expiryDate ?? product?.expiry_date ?? null,
        barcode: product?.barcode ?? "",
        lowStockThreshold: Number(
            product?.lowStockThreshold ??
            product?.low_stock_threshold ??
            5
        ),
        productImage:
            product?.productImage ?? product?.product_image ?? "",
    };
}

function formatCurrency(amount, currency) {
    try {
        return new Intl.NumberFormat("en-NG", {
            style: "currency",
            currency,
            maximumFractionDigits: 2,
        }).format(Number(amount) || 0);
    } catch {
        return `${currency} ${(Number(amount) || 0).toLocaleString()}`;
    }
}

function getExpiryStatus(expiryDate) {
    if (!expiryDate) return null;

    const expiry = new Date(expiryDate);
    if (Number.isNaN(expiry.getTime())) return null;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    expiry.setHours(0, 0, 0, 0);

    const difference = Math.round(
        (expiry.getTime() - today.getTime()) / 86400000
    );

    if (difference < 0) return { label: "Expired", tone: "red" };
    if (difference === 0) return { label: "Expires today", tone: "amber" };
    if (difference === 1) return { label: "Expires tomorrow", tone: "amber" };

    return {
        label: `Expires in ${difference} days`,
        tone: difference <= 7 ? "amber" : "green",
    };
}

function formatDate(date) {
    if (!date) return "—";

    const parsed = new Date(date);
    if (Number.isNaN(parsed.getTime())) return "—";

    return parsed.toLocaleDateString("en-NG", {
        day: "numeric",
        month: "short",
        year: "numeric",
    });
}

function formatMovementDate(dateString) {
    const date = new Date(dateString);
    if (Number.isNaN(date.getTime())) return "—";

    const now = new Date();

    const isToday =
        date.getDate() === now.getDate() &&
        date.getMonth() === now.getMonth() &&
        date.getFullYear() === now.getFullYear();

    const time = date.toLocaleTimeString([], {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
    });

    return isToday
        ? `Today, ${time}`
        : `${date.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
        })}, ${time}`;
}

function StockMovement({ movement, index }) {
    const isAdded = String(movement?.type ?? "")
        .toLowerCase()
        .includes("added");

    const quantity = Number(movement?.quantity) || 0;

    return (
        <div
            className="flex items-center gap-3 rounded-xl bg-canvas px-3 py-3 sm:px-4"
            style={{
                animation: `fadeInUp 250ms ease ${index * 60}ms both`,
            }}
        >
            <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                    isAdded
                        ? "bg-emerald-500/10 text-emerald-600"
                        : "bg-red-500/10 text-red-500"
                }`}
            >
                {isAdded ? <Plus size={18} /> : <Minus size={18} />}
            </div>

            <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold capitalize text-ink">
                    {movement?.type ?? "Stock movement"}
                </p>
                <p className="mt-0.5 truncate text-xs text-muted">
                    ID: {movement?.id ?? "—"}
                </p>
            </div>

            <div className="shrink-0 text-right">
                <p
                    className={`text-sm font-semibold ${
                        isAdded ? "text-emerald-600" : "text-red-500"
                    }`}
                >
                    {isAdded ? "+" : "-"}{quantity}
                </p>
                <p className="mt-0.5 text-[11px] text-muted">
                    {formatMovementDate(movement?.date)}
                </p>
            </div>
        </div>
    );
}

function DetailStat({ label, value, icon: Icon, description }) {
    return (
        <div className="rounded-xl border border-line bg-surface p-4 sm:p-5">
            <div className="flex items-center gap-2 text-muted">
                <Icon size={16} />
                <span className="text-xs">{label}</span>
            </div>
            <p className="mt-3 text-lg font-semibold tracking-tight text-ink sm:text-xl">
                {value}
            </p>
            {description && (
                <p className="mt-1 text-xs text-muted">{description}</p>
            )}
        </div>
    );
}

export default function ProductDetails() {
    const { productPublicId } = useParams();
    const navigate = useNavigate();
    const fileInputRef = useRef(null);

    const [product, setProduct] = useState(null);
    const [movements, setMovements] = useState([]);

    const [currency, setCurrency] = useState("NGN");
    const [baseCurrency, setBaseCurrency] = useState("NGN");

    const [convertedPrices, setConvertedPrices] = useState({
        purchasePrice: 0,
        sellingPrice: 0,
        profit: 0,
        stockValue: 0,
    });

    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [saving, setSaving] = useState(false);
    const [deleting, setDeleting] = useState(false);

    const [error, setError] = useState("");
    const [notice, setNotice] = useState(null);

    const [editOpen, setEditOpen] = useState(false);
    const [showAllMovements, setShowAllMovements] = useState(false);

    const [form, setForm] = useState({
        availableStock: 0,
        purchasePrice: 0,
        sellingPrice: 0,
        expiryDate: "",
    });

    const [selectedImage, setSelectedImage] = useState(null);
    const [removeImage, setRemoveImage] = useState(false);
    const [imageError, setImageError] = useState(false);

    const loadProduct = useCallback(async (isRefresh = false) => {
        if (isRefresh) {
            setRefreshing(true);
        } else {
            setLoading(true);
        }

        setError("");

        try {
            const response = await api.get(
                `/products/${encodeURIComponent(productPublicId)}`
            );

            const rawProduct = getProduct(response.data);

            if (!rawProduct) {
                throw new Error("Product not found.");
            }

            const normalized = normalizeProduct(rawProduct);

            setProduct(normalized);
            setForm({
                availableStock: normalized.availableStock,
                purchasePrice: normalized.purchasePrice,
                sellingPrice: normalized.sellingPrice,
                expiryDate: normalized.expiryDate
                    ? String(normalized.expiryDate).slice(0, 10)
                    : "",
            });

            setSelectedImage(null);
            setRemoveImage(false);
            setImageError(false);

            if (normalized.id) {
                try {
                    const movementResponse = await api.get(
                        `/products/${encodeURIComponent(normalized.id)}/stock-movements`
                    );

                    setMovements(getMovements(movementResponse.data));
                } catch (movementError) {
                    console.error(
                        "Stock movement loading error:",
                        movementError
                    );
                    setMovements([]);
                }
            } else {
                setMovements([]);
            }
        } catch (err) {
            console.error("Product details loading error:", err);
            setError(
                err?.response?.data?.message ||
                err?.message ||
                "Unable to load this product."
            );
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [productPublicId]);

    useEffect(() => {
        void loadProduct();
    }, [loadProduct]);

    // Load the business base currency and the user's display currency.
    useEffect(() => {
        let active = true;

        async function loadCurrency() {
            try {
                const [
                    profileResponse,
                    businessResponse,
                    currencyResponse,
                ] = await Promise.allSettled([
                    api.get("/pages/profile"),
                    api.get("/pages/business-profile"),
                    api.get("/pages/currency"),
                ]);

                if (!active) return;

                const profile =
                    profileResponse.status === "fulfilled"
                        ? profileResponse.value?.data?.data ??
                          profileResponse.value?.data
                        : null;

                const businessData =
                    businessResponse.status === "fulfilled"
                        ? businessResponse.value?.data?.data ??
                          businessResponse.value?.data
                        : null;

                const business =
                    businessData?.businessProfile ??
                    businessData?.business_profile ??
                    businessData;

                const businessCurrency = String(
                    business?.base_currency ??
                    business?.baseCurrency ??
                    profile?.base_currency ??
                    profile?.baseCurrency ??
                    profile?.currency ??
                    "NGN"
                ).trim().toUpperCase();

                const displayCurrency = String(
                    currencyResponse.status === "fulfilled"
                        ? currencyResponse.value?.data?.currency || "NGN"
                        : "NGN"
                ).trim().toUpperCase();

                setBaseCurrency(businessCurrency);
                setCurrency(displayCurrency);
            } catch (currencyError) {
                console.error("Currency loading error:", currencyError);
            }
        }

        void loadCurrency();

        return () => {
            active = false;
        };
    }, []);

    // Convert prices using the business base currency, not product.originalCurrency.
    useEffect(() => {
        if (!product) return;

        let active = true;

        async function loadConvertedPrices() {
            const [purchasePrice, sellingPrice] = await Promise.all([
                convertAmount(
                    product.purchasePrice,
                    baseCurrency,
                    currency
                ),
                convertAmount(
                    product.sellingPrice,
                    baseCurrency,
                    currency
                ),
            ]);

            if (!active) return;

            const profit = sellingPrice - purchasePrice;

            setConvertedPrices({
                purchasePrice,
                sellingPrice,
                profit,
                stockValue: product.availableStock * sellingPrice,
            });
        }

        void loadConvertedPrices();

        return () => {
            active = false;
        };
    }, [product, baseCurrency, currency]);

    const stock = product?.availableStock ?? 0;
    const threshold = product?.lowStockThreshold ?? 5;
    const isOutOfStock = stock <= 0;
    const isLowStock = !isOutOfStock && stock <= threshold;
    const expiryStatus = getExpiryStatus(product?.expiryDate);
    const isExpiryTracked = Boolean(product?.expiryDate);

    const stockStatus = isOutOfStock
        ? { label: "Out of stock", className: "bg-red-500/10 text-red-600" }
        : isLowStock
            ? { label: "Low stock", className: "bg-amber-500/10 text-amber-600" }
            : { label: "In stock", className: "bg-emerald-500/10 text-emerald-600" };

    const profitMargin = useMemo(() => {
        if (!product || product.sellingPrice <= 0) return 0;

        return (
            ((product.sellingPrice - product.purchasePrice) /
                product.sellingPrice) *
            100
        );
    }, [product]);

    const stockValue = convertedPrices.stockValue;

    const hasFormChanged =
        Number(form.availableStock) !== product?.availableStock ||
        Number(form.purchasePrice) !== product?.purchasePrice ||
        Number(form.sellingPrice) !== product?.sellingPrice;

    const currentImage = selectedImage
        ? URL.createObjectURL(selectedImage)
        : removeImage
            ? ""
            : product?.productImage;

    useEffect(() => {
        if (!selectedImage) return undefined;

        const objectUrl = URL.createObjectURL(selectedImage);
        return () => URL.revokeObjectURL(objectUrl);
    }, [selectedImage]);

    const handleImageChange = (event) => {
        const file = event.target.files?.[0];
        if (!file) return;

        if (!file.type.startsWith("image/")) {
            setNotice({
                type: "error",
                message: "Please select an image file.",
            });
            event.target.value = "";
            return;
        }

        setSelectedImage(file);
        setRemoveImage(false);
        setImageError(false);
        event.target.value = "";
    };

    const updateField = (field, value) => {
        setForm((previous) => ({
            ...previous,
            [field]: value,
        }));
    };

    const handleSave = async (event) => {
        event.preventDefault();

        if (!product) return;

        const payload = {};

        if (hasFormChanged) {
            payload.availableStock = Number(form.availableStock);
            payload.purchasePrice = Number(form.purchasePrice);
            payload.sellingPrice = Number(form.sellingPrice);
            payload.expiryDate = form.expiryDate;
        }

        if (selectedImage) {
            payload.productImage = selectedImage;
        } else if (removeImage) {
            payload.productImage = "";
        }

        if (Object.keys(payload).length === 0) {
            setNotice({
                type: "info",
                message: "No changes to save.",
            });
            setEditOpen(false);
            return;
        }

        setSaving(true);
        setNotice(null);

        try {
            let response;

            if (selectedImage || removeImage) {
                const formData = new FormData();

                Object.entries(payload).forEach(([key, value]) => {
                    if (key === "productImage") {
                        if (value instanceof File) {
                            formData.append("productImage", value);
                        } else {
                            formData.append("productImage", "");
                        }
                    } else {
                        const apiKey = {
                            availableStock: "available_stock",
                            purchasePrice: "purchase_price",
                            sellingPrice: "selling_price",
                            expiryDate: "expiry_date",
                        }[key] ?? key;

                        formData.append(apiKey, String(value ?? ""));
                    }
                });

                response = await api.patch(
                    `/products/${encodeURIComponent(product.productPublicId)}`,
                    formData
                );
            } else {
                const transformed = {
                    available_stock: payload.availableStock,
                    purchase_price: payload.purchasePrice,
                    selling_price: payload.sellingPrice,
                    expiry_date: payload.expiryDate,
                };

                response = await api.patch(
                    `/products/${encodeURIComponent(product.productPublicId)}`,
                    transformed
                );
            }

            if (response.status >= 200 && response.status < 300) {
                setNotice({
                    type: "success",
                    message: "Product updated successfully.",
                });

                setEditOpen(false);
                await loadProduct(true);
            }
        } catch (err) {
            setNotice({
                type: "error",
                message:
                    err?.response?.data?.message ||
                    err?.message ||
                    "Unable to update this product.",
            });
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async () => {
        if (!product) return;

        const confirmed = window.confirm(
            `Are you sure you want to delete "${product.name}"? This action cannot be undone.`
        );

        if (!confirmed) return;

        setDeleting(true);
        setNotice(null);

        try {
            await api.delete(
                `/products/${encodeURIComponent(product.productPublicId)}`
            );

            navigate("/vendor/products", {
                replace: true,
                state: {
                    notice: "Product deleted successfully.",
                },
            });
        } catch (err) {
            setNotice({
                type: "error",
                message:
                    err?.response?.data?.message ||
                    err?.message ||
                    "Unable to delete this product.",
            });
        } finally {
            setDeleting(false);
        }
    };

    if (loading) {
        return (
            <main className="min-h-screen bg-canvas px-4 py-8 sm:px-6 lg:px-8">
                <div className="mx-auto max-w-6xl">
                    <div className="h-5 w-32 animate-pulse rounded bg-surface" />
                    <div className="mt-6 grid gap-6 lg:grid-cols-[1.1fr_1fr]">
                        <div className="aspect-4/3 animate-pulse rounded-2xl bg-surface" />
                        <div className="space-y-4">
                            <div className="h-8 w-2/3 animate-pulse rounded bg-surface" />
                            <div className="h-4 w-1/2 animate-pulse rounded bg-surface" />
                            <div className="h-28 animate-pulse rounded-2xl bg-surface" />
                        </div>
                    </div>
                </div>
            </main>
        );
    }

    if (error || !product) {
        return (
            <main className="flex min-h-screen items-center justify-center bg-canvas px-4">
                <div className="w-full max-w-md rounded-2xl border border-line bg-surface p-7 text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-red-500/10 text-red-500">
                        <Package size={22} />
                    </div>

                    <h1 className="mt-4 text-lg font-semibold text-ink">
                        Product unavailable
                    </h1>

                    <p className="mt-2 text-sm text-muted">
                        {error || "We couldn't find this product."}
                    </p>

                    <div className="mt-6 flex justify-center gap-2">
                        <button
                            type="button"
                            onClick={() => void loadProduct()}
                            className="inline-flex h-10 items-center gap-2 rounded-xl border border-line px-4 text-sm font-medium text-ink hover:bg-canvas"
                        >
                            <RefreshCw size={15} />
                            Try again
                        </button>

                        <Link
                            to="/vendor/products"
                            className="inline-flex h-10 items-center rounded-xl bg-store-primary px-4 text-sm font-semibold text-white"
                        >
                            Back to inventory
                        </Link>
                    </div>
                </div>
            </main>
        );
    }

    return (
        <main className="min-h-screen bg-canvas">
            <header className="sticky top-0 z-20 border-b border-line bg-canvas/90 backdrop-blur-xl">
                <div className="mx-auto flex min-h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
                    <Link
                        to="/vendor/products"
                        className="inline-flex h-10 items-center gap-2 rounded-xl text-sm font-medium text-muted transition-colors hover:text-ink"
                    >
                        <ArrowLeft size={17} />
                        <span>Inventory</span>
                    </Link>

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => void loadProduct(true)}
                            disabled={refreshing}
                            title="Refresh product"
                            className="flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-surface text-muted hover:bg-canvas hover:text-ink disabled:opacity-60"
                        >
                            <RefreshCw
                                size={16}
                                className={refreshing ? "animate-spin" : ""}
                            />
                        </button>

                        <button
                            type="button"
                            onClick={() => setEditOpen(true)}
                            className="inline-flex h-10 items-center gap-2 rounded-xl bg-store-primary px-3.5 text-sm font-semibold text-white hover:opacity-90"
                        >
                            <Save size={15} />
                            Edit product
                        </button>
                    </div>
                </div>
            </header>

            <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
                {notice && (
                    <div
                        role="status"
                        className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
                            notice.type === "success"
                                ? "border-emerald-500/20 bg-emerald-500/5 text-emerald-700"
                                : notice.type === "error"
                                    ? "border-red-500/20 bg-red-500/5 text-red-600"
                                    : "border-line bg-surface text-muted"
                        }`}
                    >
                        <span>{notice.message}</span>

                        <button
                            type="button"
                            onClick={() => setNotice(null)}
                            aria-label="Dismiss message"
                        >
                            <X size={16} />
                        </button>
                    </div>
                )}

                <section className="grid gap-6 lg:grid-cols-[1.05fr_1fr] lg:items-start">
                    <div className="overflow-hidden rounded-2xl border border-line bg-surface">
                        <div className="relative aspect-4/3 bg-canvas">
                            {product.productImage && !imageError ? (
                                <img
                                    src={product.productImage}
                                    alt={product.name}
                                    onError={() => setImageError(true)}
                                    className="h-full w-full object-cover"
                                />
                            ) : (
                                <div className="flex h-full flex-col items-center justify-center gap-3 text-muted">
                                    <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-line bg-surface">
                                        <ImageIcon size={30} strokeWidth={1.3} />
                                    </div>
                                    <span className="text-xs">No product image</span>
                                </div>
                            )}

                            <span
                                className={`absolute left-4 top-4 rounded-full px-3 py-1.5 text-xs font-semibold ${stockStatus.className}`}
                            >
                                {stockStatus.label}
                            </span>

                            {expiryStatus && (
                                <span
                                    className={`absolute bottom-4 left-4 rounded-full px-3 py-1.5 text-xs font-semibold ${
                                        expiryStatus.tone === "red"
                                            ? "bg-red-500/10 text-red-600"
                                            : expiryStatus.tone === "amber"
                                                ? "bg-amber-500/10 text-amber-700"
                                                : "bg-emerald-500/10 text-emerald-700"
                                    }`}
                                >
                                    {expiryStatus.label}
                                </span>
                            )}
                        </div>
                    </div>

                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-medium text-muted">
                                PRODUCT DETAILS
                            </span>

                            {product.barcode && (
                                <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 py-1 text-[11px] text-muted">
                                    <Barcode size={13} />
                                    {product.barcode}
                                </span>
                            )}
                        </div>

                        <h1 className="mt-3 wrap-break-word text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
                            {product.name || "Unnamed product"}
                        </h1>

                        <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-muted">
                            {product.description || "No description available."}
                        </p>

                        <div className="mt-6 grid grid-cols-2 gap-3">
                            <DetailStat
                                label="Available stock"
                                value={`${stock.toLocaleString()} units`}
                                icon={Boxes}
                                description={`Low stock threshold: ${threshold}`}
                            />

                            <DetailStat
                                label="Stock value"
                                value={formatCurrency(stockValue, currency)}
                                icon={TrendingUp}
                                description="Based on selling price"
                            />
                        </div>

                        <div className="mt-4 rounded-xl border border-line bg-surface p-4 sm:p-5">
                            <div className="flex items-center justify-between gap-3">
                                <div>
                                    <p className="text-xs text-muted">
                                        Stock level
                                    </p>

                                    <p className="mt-1 text-sm font-semibold text-ink">
                                        {stock.toLocaleString()} of{" "}
                                        {Number(product.maxStock || stock).toLocaleString()} units
                                    </p>
                                </div>

                                <span className="text-xs font-medium text-muted">
                                    {product.maxStock > 0
                                        ? `${Math.min(100, Math.round((stock / product.maxStock) * 100))}%`
                                        : "—"}
                                </span>
                            </div>

                            <div className="mt-3 h-2 overflow-hidden rounded-full bg-canvas">
                                <div
                                    className={`h-full rounded-full transition-all ${
                                        isOutOfStock
                                            ? "bg-red-500"
                                            : isLowStock
                                                ? "bg-amber-500"
                                                : "bg-emerald-500"
                                    }`}
                                    style={{
                                        width: `${
                                            product.maxStock > 0
                                                ? Math.min(100, (stock / product.maxStock) * 100)
                                                : 0
                                        }%`,
                                    }}
                                />
                            </div>
                        </div>
                    </div>
                </section>

                <section className="space-y-4">
                    <div>
                        <h2 className="text-base font-semibold text-ink">
                            Price information
                        </h2>

                        <p className="mt-1 text-xs text-muted">
                            Your product cost and selling price.
                        </p>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-3">
                        <DetailStat
                            label="Cost price"
                            value={formatCurrency(
                                convertedPrices.purchasePrice,
                                currency
                            )}
                            icon={Package}
                        />

                        <DetailStat
                            label="Selling price"
                            value={formatCurrency(
                                convertedPrices.sellingPrice,
                                currency
                            )}
                            icon={TrendingUp}
                        />

                        <DetailStat
                            label="Profit per unit"
                            value={formatCurrency(
                                convertedPrices.profit,
                                currency
                            )}
                            icon={TrendingUp}
                            description={`${profitMargin.toFixed(1)}% profit margin`}
                        />
                    </div>
                </section>

                <section className="rounded-2xl border border-line bg-surface p-4 sm:p-5">
                    <h2 className="text-base font-semibold text-ink">
                        Stock information
                    </h2>

                    <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        <div>
                            <p className="text-xs text-muted">Stock date</p>
                            <p className="mt-1 flex items-center gap-2 text-sm font-medium text-ink">
                                <CalendarDays size={15} className="text-muted" />
                                {formatDate(product.stockDate)}
                            </p>
                        </div>

                        <div>
                            <p className="text-xs text-muted">Expiry date</p>
                            <p className="mt-1 flex items-center gap-2 text-sm font-medium text-ink">
                                <Clock3 size={15} className="text-muted" />
                                {formatDate(product.expiryDate)}
                            </p>
                        </div>

                        <div>
                            <p className="text-xs text-muted">Low stock threshold</p>
                            <p className="mt-1 text-sm font-medium text-ink">
                                {threshold} units
                            </p>
                        </div>
                    </div>
                </section>

                <section className="space-y-3">
                    <div className="flex items-center justify-between gap-3">
                        <div>
                            <h2 className="text-base font-semibold text-ink">
                                Recent stock movement
                            </h2>

                            <p className="mt-1 text-xs text-muted">
                                A record of stock added and removed.
                            </p>
                        </div>

                        <span className="text-xs text-muted">
                            {movements.length} records
                        </span>
                    </div>

                    {movements.length === 0 ? (
                        <div className="rounded-2xl border border-line bg-surface px-4 py-10 text-center">
                            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-canvas text-muted">
                                <ArrowLeft size={19} />
                            </div>

                            <p className="mt-3 text-sm font-medium text-ink">
                                No stock movement yet
                            </p>

                            <p className="mt-1 text-xs text-muted">
                                Stock activity will appear here when available.
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-2">
                            {(showAllMovements
                                ? movements
                                : movements.slice(0, 2)
                            ).map((movement, index) => (
                                <StockMovement
                                    key={movement.id ?? `${movement.date}-${index}`}
                                    movement={movement}
                                    index={index}
                                />
                            ))}
                        </div>
                    )}

                    {movements.length > 2 && (
                        <button
                            type="button"
                            onClick={() => setShowAllMovements((value) => !value)}
                            className="mx-auto inline-flex items-center gap-1 rounded-full px-4 py-2 text-xs font-semibold text-primary transition-colors hover:bg-surface"
                        >
                            {showAllMovements ? "Show less" : "Show all"}

                            {showAllMovements ? (
                                <ChevronUp size={14} />
                            ) : (
                                <ChevronDown size={14} />
                            )}
                        </button>
                    )}
                </section>

                <div className="flex justify-end border-t border-line pt-5">
                    <button
                        type="button"
                        onClick={handleDelete}
                        disabled={deleting}
                        className="inline-flex h-10 items-center gap-2 rounded-xl border border-red-500/20 px-4 text-sm font-medium text-red-600 transition-colors hover:bg-red-500/5 disabled:opacity-60"
                    >
                        {deleting ? (
                            <LoaderCircle size={16} className="animate-spin" />
                        ) : (
                            <Trash2 size={16} />
                        )}

                        {deleting ? "Deleting..." : "Remove product"}
                    </button>
                </div>
            </div>

            {editOpen && (
                <div
                    className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-5"
                    onMouseDown={(event) => {
                        if (
                            event.target === event.currentTarget &&
                            !saving
                        ) {
                            setEditOpen(false);
                        }
                    }}
                >
                    <form
                        onSubmit={handleSave}
                        className="max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-t-2xl border border-line bg-surface p-5 sm:rounded-2xl sm:p-6"
                    >
                        <div className="flex items-start justify-between gap-4">
                            <div>
                                <h2 className="text-lg font-semibold text-ink">
                                    Edit product
                                </h2>

                                <p className="mt-1 text-xs text-muted">
                                    Update stock, pricing and product image.
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={() => setEditOpen(false)}
                                disabled={saving}
                                aria-label="Close edit form"
                                className="flex h-9 w-9 items-center justify-center rounded-lg text-muted hover:bg-canvas hover:text-ink"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <div className="mt-5 flex items-center gap-3">
                            <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-canvas">
                                {currentImage ? (
                                    <img
                                        src={currentImage}
                                        alt=""
                                        className="h-full w-full object-cover"
                                    />
                                ) : (
                                    <div className="flex h-full items-center justify-center text-muted">
                                        <ImageIcon size={23} />
                                    </div>
                                )}
                            </div>

                            <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-semibold text-ink">
                                    {product.name}
                                </p>

                                <p className="mt-0.5 truncate text-xs text-muted">
                                    SKU: {product.barcode || "No barcode"}
                                </p>

                                <div className="mt-2 flex flex-wrap gap-2">
                                    <button
                                        type="button"
                                        onClick={() => fileInputRef.current?.click()}
                                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
                                    >
                                        <Camera size={14} />
                                        Change image
                                    </button>

                                    {(product.productImage || selectedImage) && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setSelectedImage(null);
                                                setRemoveImage(true);
                                            }}
                                            className="text-xs font-medium text-red-500 hover:underline"
                                        >
                                            Remove image
                                        </button>
                                    )}
                                </div>

                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    accept="image/*"
                                    onChange={handleImageChange}
                                    className="hidden"
                                />
                            </div>
                        </div>

                        <div className="mt-6">
                            <label className="text-xs font-medium text-muted">
                                Available quantity
                            </label>

                            <div className="mt-2 flex items-center gap-3">
                                <button
                                    type="button"
                                    disabled={
                                        isExpiryTracked ||
                                        Number(form.availableStock) <= 0
                                    }
                                    onClick={() =>
                                        updateField(
                                            "availableStock",
                                            Math.max(
                                                0,
                                                Number(form.availableStock) - 1
                                            )
                                        )
                                    }
                                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-line bg-canvas text-muted hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    <Minus size={17} />
                                </button>

                                <input
                                    type="number"
                                    min="0"
                                    step="1"
                                    value={form.availableStock}
                                    disabled={isExpiryTracked}
                                    onChange={(event) =>
                                        updateField(
                                            "availableStock",
                                            Math.max(
                                                0,
                                                Number(event.target.value) || 0
                                            )
                                        )
                                    }
                                    className="h-11 min-w-0 flex-1 rounded-xl border border-line bg-canvas px-3 text-center text-base font-semibold text-ink outline-none focus:border-primary disabled:opacity-50"
                                />

                                <button
                                    type="button"
                                    disabled={isExpiryTracked}
                                    onClick={() =>
                                        updateField(
                                            "availableStock",
                                            Number(form.availableStock) + 1
                                        )
                                    }
                                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-line bg-canvas text-muted hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    <Plus size={17} />
                                </button>
                            </div>

                            {isExpiryTracked && (
                                <p className="mt-2 text-xs text-amber-600">
                                    This product is expiry-tracked. Quantity is managed automatically.
                                </p>
                            )}
                        </div>

                        <div className="mt-5 grid gap-4 sm:grid-cols-2">
                            <div>
                                <label
                                    htmlFor="purchasePrice"
                                    className="text-xs font-medium text-muted"
                                >
                                    Cost price ({baseCurrency})
                                </label>

                                <input
                                    id="purchasePrice"
                                    type="number"
                                    min="0"
                                    step="any"
                                    required
                                    value={form.purchasePrice}
                                    onChange={(event) =>
                                        updateField(
                                            "purchasePrice",
                                            Number(event.target.value)
                                        )
                                    }
                                    className="mt-2 h-11 w-full rounded-xl border border-line bg-canvas px-3 text-sm text-ink outline-none focus:border-primary"
                                />
                            </div>

                            <div>
                                <label
                                    htmlFor="sellingPrice"
                                    className="text-xs font-medium text-muted"
                                >
                                    Selling price ({baseCurrency})
                                </label>

                                <input
                                    id="sellingPrice"
                                    type="number"
                                    min="0"
                                    step="any"
                                    required
                                    value={form.sellingPrice}
                                    onChange={(event) =>
                                        updateField(
                                            "sellingPrice",
                                            Number(event.target.value)
                                        )
                                    }
                                    className="mt-2 h-11 w-full rounded-xl border border-line bg-canvas px-3 text-sm text-ink outline-none focus:border-primary"
                                />
                            </div>
                        </div>

                        <div className="mt-5">
                            <label
                                htmlFor="expiryDate"
                                className="text-xs font-medium text-muted"
                            >
                                Expiry date
                            </label>

                            <input
                                id="expiryDate"
                                type="date"
                                value={form.expiryDate}
                                onChange={(event) =>
                                    updateField(
                                        "expiryDate",
                                        event.target.value
                                    )
                                }
                                className="mt-2 h-11 w-full rounded-xl border border-line bg-canvas px-3 text-sm text-ink outline-none focus:border-primary"
                            />
                        </div>

                        <div className="mt-7 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                            <button
                                type="button"
                                onClick={() => setEditOpen(false)}
                                disabled={saving}
                                className="h-11 rounded-xl border border-line px-5 text-sm font-medium text-muted hover:bg-canvas disabled:opacity-60"
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                disabled={saving}
                                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-store-primary px-5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60"
                            >
                                {saving ? (
                                    <LoaderCircle size={16} className="animate-spin" />
                                ) : (
                                    <Check size={16} />
                                )}

                                {saving ? "Saving..." : "Update stock"}
                            </button>
                        </div>
                    </form>
                </div>
            )}
        </main>
    );
}
