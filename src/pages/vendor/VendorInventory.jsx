
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
    AlertTriangle,
    ArrowRight,
    Barcode,
    Boxes,
    Image as ImageIcon,
    Package,
    Plus,
    RefreshCw,
    Search,
    Share2,
    ShoppingBag,
} from "lucide-react";

import DashboardHeader from "../../components/vendor/dashboard/DashboardHeader";


import api from "../../services/webApi";
import {
    Bar,
    BarChart,
    ResponsiveContainer,
    XAxis,
    YAxis,
} from "recharts";

const conversionCache = new Map();

function unwrap(value) {
    let result = value;

    for (let i = 0; i < 5; i += 1) {
        if (
            result &&
            typeof result === "object" &&
            !Array.isArray(result) &&
            Object.prototype.hasOwnProperty.call(result, "data")
        ) {
            result = result.data;
        } else {
            break;
        }
    }

    return result;
}

function getProducts(response) {
    const data = unwrap(response);

    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.products)) return data.products;
    if (Array.isArray(data?.result?.products)) return data.result.products;
    if (Array.isArray(data?.payload?.products)) return data.payload.products;

    return [];
}

function getStock(product) {
    return Number(
        product?.availableStock ??
        product?.available_stock ??
        product?.stock ??
        0
    ) || 0;
}

function getPrice(product) {
    return Number(
        product?.sellingPrice ??
        product?.selling_price ??
        product?.price ??
        0
    ) || 0;
}

function getThreshold(product) {
    return Number(
        product?.lowStockThreshold ??
        product?.low_stock_threshold ??
        5
    );
}

function getImage(product) {
    return (
        product?.productImage ??
        product?.product_image ??
        product?.image ??
        ""
    );
}

function getProductId(product, index) {
    return (
        product?.productPublicId ??
        product?.public_id ??
        product?.product_public_id ??
        product?._id ??
        product?.id ??
        `product-${index}`
    );
}

function getBaseCurrency(profile, business, user) {
    // console.log(business)
    return getCurrencyCode(
        business?.base_currency,
        business?.baseCurrency,
        business?.currency,
        business?.business?.base_currency,
        business?.business?.baseCurrency,
        business?.business?.currency,
        profile?.base_currency,
        profile?.baseCurrency,
        profile?.currency,
        user?.base_currency,
        user?.baseCurrency,
        user?.currency
    );
}

function getCurrencyCode(...values) {
    const currency = values.find(
        (value) => typeof value === "string" && value.trim()
    );

    return (currency || "NGN").trim().toUpperCase();
}

function getProductCurrency(product, baseCurrency) {
    return String(
        product?.originalCurrency ??
        product?.original_currency ??
        product?.currency ??
        baseCurrency
    ).toUpperCase();
}

function getCurrencyAmount(amount, currency = "NGN") {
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

async function convertAmount(amount, fromCurrency, toCurrency) {
    const value = Number(amount) || 0;
    const from = String(fromCurrency || "NGN").toUpperCase();
    const to = String(toCurrency || "NGN").toUpperCase();
    // console.log(`Converting currency: ${fromCurrency} , to: ${toCurrency} , amount: ${amount}`);
    if (!value || from === to) return value;

    const cacheKey = `${from}_${to}_${value}`;

    if (conversionCache.has(cacheKey)) {
        return conversionCache.get(cacheKey);
    }

    try {
        const response = await api.get("/pages/convert", {
            params: { from, to, amount: value },
        });

        const converted = Number(response.data?.convertedAmount);

        if (Number.isFinite(converted)) {
            conversionCache.set(cacheKey, converted);
            return converted;
        }

        // console.error("Currency conversion response:", response.data);
        return value;
    } catch (error) {
        // console.error("Currency conversion error:", error?.response?.data || error);
        return value;
    }
}

function StatCard({
    title,
    value,
    description,
    icon: Icon,
    tone = "blue",
    active = false,
    onClick,
    percentage = 0,
    progressLabel = "Share of inventory",
}) {
    const tones = {
        blue: {
            icon: "bg-blue-100 text-blue-500",
            active: "border-blue-500/40 bg-blue-500/[0.035]",
            chart: "text-blue-500",
            indicator: "bg-blue-500",
        },
        amber: {
            icon: "bg-amber-100 text-amber-500",
            active: "border-amber-500/40 bg-amber-500/[0.035]",
            chart: "text-amber-500",
            indicator: "bg-amber-500",
        },
        green: {
            icon: "bg-emerald-100 text-emerald-500",
            active: "border-emerald-500/40 bg-emerald-500/[0.035]",
            chart: "text-emerald-500",
            indicator: "bg-emerald-500",
        },
    };

    const colors = tones[tone] || tones.blue;
    const safePercentage = Math.min(100, Math.max(0, Number(percentage) || 0));

    const content = (
        <>
            <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2.5">
                    <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${colors.icon}`}
                    >
                        <Icon size={17} strokeWidth={1.8} />
                    </span>

                    <p className="truncate text-xs font-medium text-muted sm:text-[13px]">
                        {title}
                    </p>
                </div>

                {active && (
                    <span
                        className={`h-1.5 w-1.5 shrink-0 rounded-full ${colors.indicator}`}
                        aria-hidden="true"
                    />
                )}
            </div>

            <div className="mt-4">
                <p className="text-2xl font-semibold tracking-tight text-ink tabular-nums sm:text-[28px]">
                    {value}
                </p>
                <p className="mt-1 truncate text-xs text-muted">
                    {description}
                </p>
            </div>

            <div className="mt-4 border-t border-line/70 pt-3">
                <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="text-[10px] font-medium text-muted sm:text-[11px]">
                        {progressLabel}
                    </span>
                    <span className="text-[11px] font-semibold tabular-nums text-ink">
                        {safePercentage.toFixed(1)}%
                    </span>
                </div>

                <div className={`h-2.5 w-full ${colors.chart}`}>
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                            data={[{ name: title, percentage: safePercentage }]}
                            layout="vertical"
                            margin={{ top: 0, right: 0, bottom: 0, left: 0 }}
                        >
                            <XAxis
                                type="number"
                                domain={[0, 100]}
                                hide
                            />
                            <YAxis
                                type="category"
                                dataKey="name"
                                hide
                            />
                            <Bar
                                dataKey="percentage"
                                fill="currentColor"
                                background={{
                                    fill: "currentColor",
                                    fillOpacity: 0.10,
                                }}
                                radius={[6, 6, 6, 6]}
                                isAnimationActive={false}
                            />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>
        </>
    );

    const className = `
        min-w-0 w-full rounded-xl  p-4 text-left
        transition-all duration-200 sm:rounded-2xl sm:p-5
        focus-visible:outline-none focus-visible:ring-2
        focus-visible:ring-primary focus-visible:ring-offset-2
        ${active
            ? `${colors.active} `
            : "border-line bg-canvas hover:border-line-strong hover:bg-canvas"
        }
    `;

    return (
        <button
            type="button"
            onClick={onClick}
            aria-pressed={active}
            className={className}
        >
            {content}
        </button>
    );
}


function ProductCard({ product, currency, index, displayPrice }) {
    const stock = getStock(product);
    const threshold = getThreshold(product);
    const image = getImage(product);
    const productId = getProductId(product, index);

    const [imageError, setImageError] = useState(false);

    const isOutOfStock = stock <= 0;
    const isLowStock = !isOutOfStock && stock <= threshold;

    const stockStatus = isOutOfStock
        ? {
            label: "Out of stock",
            className: "bg-red-50/95 border-red-500 text-red-500",
            dot: "bg-red-500",
        }
        : isLowStock
            ? {
                label: "Low stock",
                className: "bg-amber-50/95 border-amber-500 text-amber-600",
                dot: "bg-amber-500",
            }
            : {
                label: "In stock",
                className: "bg-emerald-50/95 border-emerald-500 text-emerald-600",
                dot: "bg-emerald-500",
            };

    const showImage = Boolean(image) && !imageError;

    const formatDescription = (text) => {
        if (!text?.trim()) return "No description available";

        const trimmed = text.trim();

        return trimmed.length > 65
            ? `${trimmed.slice(0, trimmed.lastIndexOf(" ", 65))}…`
            : trimmed;
    };

    const barcode = product.barcode || product.productBarcode;

    return (
        <Link
            to={`/vendor/products/${encodeURIComponent(productId)}`}
            aria-label={`View ${product.name || "product"} details`}
            className="group block min-w-0"
        >
            {/* Product image */}
            <div className="relative aspect-4/3 overflow-hidden rounded-xl bg-canvas sm:rounded-2xl">
                {showImage ? (
                    <img
                        src={image}
                        alt={product.name || "Product"}
                        loading="lazy"
                        onError={() => setImageError(true)}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.035]"
                    />
                ) : (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-faint">
                        <ImageIcon size={28} strokeWidth={1.3} />
                        <span className="text-[10px]">No image</span>
                    </div>
                )}

                {/* Stock status */}
                <span
                    className={`absolute left-2.5 top-2.5 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[10px] font-mediu  backdrop-blur-md  ${stockStatus.className}`}
                >

                    {stockStatus.label}
                </span>

                {barcode && (
                    <span
                        title={`Barcode: ${barcode}`}
                        className="absolute right-2.5 top-2.5 flex h-7 w-7 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-md"
                    >
                        <Barcode size={14} />
                    </span>
                )}
            </div>

            {/* Product information */}
            <div className="pt-3 pb-5">
                <h3 className="truncate text-sm font-semibold tracking-tight text-ink">
                    {product.name || "Unnamed product"}
                </h3>

                <p className="mt-1 truncate text-xs text-muted">
                    {formatDescription(product.description)}
                </p>


                <p className="mt-1.5 truncate text-[10px] tracking-wide text-faint">
                    {barcode ?? "--No barcode--"}
                </p>


                <div className="mt-3 flex items-center justify-between gap-2">
                    <p className="truncate text-sm font-semibold tracking-tight text-ink">
                        {getCurrencyAmount(
                            displayPrice ?? getPrice(product),
                            currency
                        )}
                    </p>

                    <span className="flex shrink-0 items-center gap-1 text-[11px] text-muted">
                        <Boxes size={13} />
                        {stock.toLocaleString()}
                    </span>
                </div>
            </div>
        </Link>
    );
}

function ProductSkeleton() {
    return (
        <div className="min-w-0">
            <div className="aspect-4/3 animate-pulse rounded-xl bg-canvas sm:rounded-2xl" />

            <div className="space-y-2 pt-3">
                <div className="h-4 w-2/3 animate-pulse rounded bg-canvas" />
                <div className="h-3 w-full animate-pulse rounded bg-canvas" />
                <div className="mt-3 flex items-center justify-between">
                    <div className="h-4 w-20 animate-pulse rounded bg-canvas" />
                    <div className="h-3 w-10 animate-pulse rounded bg-canvas" />
                </div>
            </div>
        </div>
    );
}


export default function VendorInventory() {
    const [products, setProducts] = useState([]);
    const [profile, setProfile] = useState(null);
    const [business, setBusiness] = useState(null);

    const [displayCurrency, setDisplayCurrency] = useState("NGN");
    const [displayPrices, setDisplayPrices] = useState({});

    const [query, setQuery] = useState("");
    const [filter, setFilter] = useState("all");

    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");

    const loadInventory = useCallback(async (isRefresh = false) => {
        if (isRefresh) {
            setRefreshing(true);
        } else {
            setLoading(true);
        }

        setError("");

        try {
            const [
                productsResponse,
                profileResponse,
                businessResponse,
                currencyResponse,
            ] = await Promise.allSettled([
                api.get("/products"),
                api.get("/pages/profile"),
                api.get("/pages/business-profile"),
                api.get("/pages/currency"),
            ]);

            if (productsResponse.status !== "fulfilled") {
                throw productsResponse.reason;
            }

            setProducts(getProducts(productsResponse.value));

            if (profileResponse.status === "fulfilled") {
                setProfile(unwrap(profileResponse.value));
            }

            if (businessResponse.status === "fulfilled") {
                const data = unwrap(businessResponse.value);
                setBusiness(data?.businessProfile ?? data);
            }

            if (currencyResponse.status === "fulfilled") {
                const data = unwrap(currencyResponse.value);
                const selectedCurrency = String(
                    data?.currency ?? "NGN"
                ).toUpperCase();

                setDisplayCurrency(selectedCurrency);
            }
        } catch (err) {
            // console.error("Inventory loading error:", err);
            setError(
                err?.response?.data?.message ||
                err?.message ||
                "Unable to load your inventory."
            );
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        void loadInventory();
    }, [loadInventory]);

    const baseCurrency = getBaseCurrency(profile, business, profile);

    useEffect(() => {
        let cancelled = false;

        async function loadDisplayPrices() {
            if (!products.length) {
                setDisplayPrices({});
                return;
            }

            const results = await Promise.all(
                products.map(async (product, index) => {
                    const id = getProductId(product, index);
                    const price = getPrice(product);
                    const sourceCurrency = getProductCurrency(
                        product,
                        baseCurrency
                    );

                    // console.log(product)

                    const convertedPrice = await convertAmount(
                        price,
                        baseCurrency,
                        displayCurrency
                    );

                    return [id, convertedPrice];
                })
            );

            if (cancelled) return;

            setDisplayPrices(Object.fromEntries(results));
        }

        void loadDisplayPrices();

        return () => {
            cancelled = true;
        };
    }, [products, baseCurrency, displayCurrency]);

    const stats = useMemo(() => {
        const totalUnits = products.reduce(
            (sum, product) => sum + getStock(product),
            0
        );

        const lowStock = products.filter((product) => {
            const stock = getStock(product);
            return stock > 0 && stock <= getThreshold(product);
        }).length;

        const outOfStock = products.filter(
            (product) => getStock(product) <= 0
        ).length;

        const inStock = products.filter(
            (product) => getStock(product) > getThreshold(product)
        ).length;

        const inventoryValue = products.reduce(
            (sum, product, index) => {
                const id = getProductId(product, index);
                const price =
                    displayPrices[id] ?? getPrice(product);

                return sum + getStock(product) * price;
            },
            0
        );

        return {
            totalProducts: products.length,
            totalUnits,
            lowStock,
            outOfStock,
            inStock,
            inventoryValue,
        };
    }, [products, displayPrices]);

    const filteredProducts = useMemo(() => {
        const search = query.trim().toLowerCase();

        return products.filter((product) => {
            const name = String(product?.name ?? "").toLowerCase();
            const barcode = String(
                product?.barcode ?? product?.productBarcode ?? ""
            ).toLowerCase();
            const description = String(
                product?.description ?? ""
            ).toLowerCase();

            const matchesSearch =
                !search ||
                name.includes(search) ||
                barcode.includes(search) ||
                description.includes(search);

            const stock = getStock(product);
            const threshold = getThreshold(product);

            const matchesFilter =
                filter === "all" ||
                (filter === "in-stock" && stock > threshold) ||
                (filter === "low-stock" && stock > 0 && stock <= threshold) ||
                (filter === "out-of-stock" && stock <= 0);

            return matchesSearch && matchesFilter;
        });
    }, [products, query, filter]);

    return (
        <main className="min-h-dvh bg-surface">
            <DashboardHeader title="Inventory" description="Manage your products and stock levels." />


            <div className="mx-auto max-w-360 flex flex-col space-y-5 px-4 py-5 sm:space-y-6 sm:px-6 sm:py-6 lg:px-8">
                <div className="flex shrink-0 self-end items-center gap-2">
                    <button
                        type="button"
                        onClick={() => void loadInventory(true)}
                        disabled={refreshing}
                        aria-label="Refresh inventory"
                        title="Refresh inventory"
                        className="flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-surface text-muted transition-colors hover:bg-canvas hover:text-ink disabled:opacity-60"
                    >
                        <RefreshCw
                            size={17}
                            className={refreshing ? "animate-spin" : ""}
                        />
                    </button>

                    <Link
                        to="/vendor/products/share"
                        aria-label="Share inventory"
                        title="Share inventory"
                        className="flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-surface text-muted transition-colors hover:bg-canvas hover:text-ink sm:w-auto sm:px-3.5"
                    >
                        <Share2 size={17} />
                        <span className="ml-2 hidden text-sm font-medium sm:inline">
                            Share
                        </span>
                    </Link>

                    <Link
                        to="/vendor/products/add"
                        className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-store-primary px-3.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 sm:px-4"
                    >
                        <Plus size={17} />
                        <span className="hidden sm:inline">Add item</span>
                        <span className="sm:hidden">Add</span>
                    </Link>
                </div>
                <section className="grid lg:grid-cols-3 gap-2.5 sm:gap-3">
                    <StatCard
                        title="Total products"
                        value={stats.totalProducts.toLocaleString()}
                        description="All products"
                        icon={Package}
                        tone="blue"
                        percentage={stats.totalProducts
                            ? (stats.inStock / stats.totalProducts) * 100
                            : 0}
                        progressLabel="Healthy stock levels"
                        active={filter === "all"}
                        onClick={() => setFilter("all")}
                    />

                    <StatCard
                        title="Low stock"
                        value={stats.lowStock.toLocaleString()}
                        description="Need attention"
                        icon={AlertTriangle}
                        tone="amber"
                        percentage={stats.totalProducts
                            ? (stats.lowStock / stats.totalProducts) * 100
                            : 0}
                        active={filter === "low-stock"}
                        onClick={() => setFilter("low-stock")}
                    />

                    <StatCard
                        title="Out of stock"
                        value={stats.outOfStock.toLocaleString()}
                        description="Need restocking"
                        icon={ShoppingBag}
                        tone="green"
                        percentage={stats.totalProducts
                            ? (stats.outOfStock / stats.totalProducts) * 100
                            : 0}
                        active={filter === "out-of-stock"}
                        onClick={() => setFilter("out-of-stock")}
                    />
                </section>

                <section className="space-y-4">
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                        <div className="relative w-full sm:max-w-sm">
                            <Search
                                size={16}
                                className="absolute left-3 top-1/2 -translate-y-1/2 text-muted"
                            />

                            <input
                                type="search"
                                value={query}
                                onChange={(event) => setQuery(event.target.value)}
                                placeholder="Search products or barcode"
                                className="h-10 w-full rounded-xl bg-canvas pl-9  p-6 shadow-sm text-sm outline-none transition-colors placeholder:text-faint focus:border-primary"
                            />
                        </div>
                    </div>

                    <div className="flex gap-2 overflow-x-auto pb-1">
                        {[
                            ["all", "All products"],
                            ["in-stock", "In stock"],
                            ["low-stock", "Low stock"],
                            ["out-of-stock", "Out of stock"],
                        ].map(([value, label]) => (
                            <button
                                key={value}
                                type="button"
                                onClick={() => setFilter(value)}
                                aria-pressed={filter === value}
                                className={`shrink-0 rounded-full  px-3.5 py-2 text-xs font-medium transition-colors ${filter === value
                                    ? "border-primary bg-store-primary text-white"
                                    : "border-line bg-canvas text-muted hover:bg-canvas"
                                    }`}
                            >
                                {label}
                            </button>
                        ))}
                    </div>

                    {error && (
                        <div
                            role="alert"
                            className="flex flex-col gap-3 rounded-xl border border-red-500/20 bg-red-500/5 p-4 sm:flex-row sm:items-center sm:justify-between"
                        >
                            <p className="text-sm text-red-600">{error}</p>

                            <button
                                type="button"
                                onClick={() => void loadInventory(true)}
                                className="text-left text-sm font-semibold text-red-600 underline underline-offset-4"
                            >
                                Try again
                            </button>
                        </div>
                    )}

                    {loading ? (
                        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                            {Array.from({ length: 8 }).map((_, index) => (
                                <ProductSkeleton key={index} />
                            ))}
                        </div>
                    ) : filteredProducts.length > 0 ? (
                        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                            {filteredProducts.map((product, index) => {
                                const id = getProductId(product, index);

                                return (
                                    <ProductCard
                                        key={id}
                                        product={product}
                                        index={index}
                                        currency={displayCurrency}
                                        displayPrice={displayPrices[id]}
                                    />
                                );
                            })}
                        </div>
                    ) : (
                        <div className="flex min-h-75 flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-surface px-5 text-center">
                            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-canvas text-muted">
                                {query || filter !== "all" ? (
                                    <Search size={24} />
                                ) : (
                                    <Package size={25} />
                                )}
                            </div>

                            <h3 className="mt-4 text-sm font-semibold text-ink">
                                {query || filter !== "all"
                                    ? "No matching products"
                                    : "Your inventory is empty"}
                            </h3>

                            <p className="mt-1 max-w-sm text-xs leading-5 text-muted">
                                {query || filter !== "all"
                                    ? "Try a different search term or stock filter."
                                    : "Add your first product to start managing your inventory."}
                            </p>

                            {!query && filter === "all" && (
                                <Link
                                    to="/vendor/products/add"
                                    className="mt-5 inline-flex h-10 items-center gap-2 rounded-xl bg-store-primary px-4 text-sm font-semibold text-white hover:opacity-90"
                                >
                                    <Plus size={16} />
                                    Add your first item
                                    <ArrowRight size={15} />
                                </Link>
                            )}
                        </div>
                    )}
                </section>
            </div>
        </main>
    );
}
