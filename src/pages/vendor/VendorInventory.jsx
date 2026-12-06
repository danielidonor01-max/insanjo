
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

import api from "../../services/webApi";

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

    console.error("Currency conversion response:", response.data);
    return value;
  } catch (error) {
    console.error("Currency conversion error:", error?.response?.data || error);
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
}) {
    const tones = {
        blue: {
            icon: "bg-blue-500/10 text-blue-500",
            active: "border-blue-500/40 bg-blue-500/[0.04]",
        },
        amber: {
            icon: "bg-amber-500/10 text-amber-500",
            active: "border-amber-500/40 bg-amber-500/[0.04]",
        },
        green: {
            icon: "bg-emerald-500/10 text-emerald-500",
            active: "border-emerald-500/40 bg-emerald-500/[0.04]",
        },
    };

    const colors = tones[tone];

    return (
        <button
            type="button"
            onClick={onClick}
            aria-pressed={active}
            className={`min-w-0 rounded-xl border p-5 text-left transition-colors sm:rounded-2xl sm:p-6 ${
                active
                    ? colors.active
                    : "border-line bg-surface hover:bg-canvas"
            }`}
        >
            <div className="flex items-center justify-between gap-2">
                <p className="truncate text-[10px] font-medium text-muted sm:text-xs">
                    {title}
                </p>

                <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg sm:h-9 sm:w-9 sm:rounded-xl ${colors.icon}`}
                >
                    <Icon size={15} className="sm:hidden" />
                    <Icon size={18} className="hidden sm:block" />
                </span>
            </div>

            <p className="mt-2 text-xl font-semibold tracking-tight text-ink sm:mt-3 sm:text-2xl">
                {value}
            </p>

            <p className="mt-0.5 hidden truncate text-xs text-muted sm:block">
                {description}
            </p>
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
              className: "bg-red-500/60 text-white",
          }
        : isLowStock
          ? {
                label: `${stock} in stock`,
                className: "bg-amber-500/60 text-white",
            }
          : {
                label: `${stock} in stock`,
                className: "bg-emerald-600/60 text-white",
            };

    const formatDescription = (text) => {
        if (!text || !text.trim()) return "Description unavailable";

        const trimmed = text.trim();

        return trimmed.length > 65
            ? `${trimmed.slice(0, trimmed.lastIndexOf(" ", 65))}…`
            : trimmed;
    };

    const showImage = Boolean(image) && !imageError;

    return (
        <Link
            to={`/vendor/products/${encodeURIComponent(productId)}`}
            aria-label={`View ${product.name || "product"} details`}
            className="group block w-full overflow-hidden rounded-xl border border-line bg-surface transition-colors hover:border-line-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
            <div className="relative aspect-5/4 overflow-hidden bg-canvas">
                {showImage ? (
                    <img
                        src={image}
                        alt={product.name || "Product"}
                        loading="lazy"
                        onError={() => setImageError(true)}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                ) : (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-canvas text-faint">
                        <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-line bg-surface">
                            <ImageIcon size={26} strokeWidth={1.3} />
                        </div>
                        <span className="text-[10px] font-medium">
                            Image unavailable
                        </span>
                    </div>
                )}

                {showImage && (
                    <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/25 via-transparent to-transparent" />
                )}

                <span
                    className={`absolute left-3 top-3 rounded-full px-2.5 py-1 text-[10px] font-semibold backdrop-blur-sm ${stockStatus.className}`}
                >
                    {stockStatus.label}
                </span>

                {(product.barcode || product.productBarcode) && (
                    <span className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-md">
                        <Barcode size={15} />
                    </span>
                )}
            </div>

            <div className="p-3.5 sm:p-4">
                <h3 className="truncate text-sm font-semibold tracking-tight text-ink">
                    {product.name || "Unnamed product"}
                </h3>

                <p className="mt-1.5 min-h-9 text-xs leading-[1.4rem] text-muted">
                    {formatDescription(product.description)}
                </p>

                <div className="mt-3 flex items-center justify-between gap-2 border-t border-line pt-3">
                    <p className="truncate text-sm font-bold tracking-tight text-ink">
                        {getCurrencyAmount(displayPrice ?? getPrice(product), currency)}
                    </p>

                    <div className="flex shrink-0 items-center gap-1.5 text-[11px] text-muted">
                        <Boxes size={14} />
                        <span>{stock} units</span>
                    </div>
                </div>
            </div>
        </Link>
    );
}

function ProductSkeleton() {
    return (
        <div className="overflow-hidden rounded-2xl border border-line bg-surface">
            <div className="aspect-5/3 animate-pulse bg-canvas" />
            <div className="space-y-3 p-4">
                <div className="h-4 w-2/3 animate-pulse rounded bg-canvas" />
                <div className="h-3 w-full animate-pulse rounded bg-canvas" />
                <div className="h-3 w-1/2 animate-pulse rounded bg-canvas" />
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
            console.error("Inventory loading error:", err);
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

                    console.log(product)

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
        <main className="min-h-screen bg-canvas">
            <header className="sticky top-0 z-30 border-b border-line bg-canvas/90 backdrop-blur-xl">
                <div className="mx-auto flex min-h-18 max-w-360 items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
                    <div className="min-w-0">
                        <h1 className="font-semibold tracking-tight text-ink">
                            Inventory
                        </h1>

                        <p className="mt-1 text-[11px] text-muted">
                            Manage your products and stock levels.
                        </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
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
                </div>
            </header>

            <div className="mx-auto max-w-360 space-y-5 px-4 py-5 sm:space-y-6 sm:px-6 sm:py-6 lg:px-8">
                <section className="grid grid-cols-3 gap-2.5 sm:gap-3">
                    <StatCard
                        title="Total products"
                        value={stats.totalProducts.toLocaleString()}
                        description="All products"
                        icon={Package}
                        tone="blue"
                        active={filter === "all"}
                        onClick={() => setFilter("all")}
                    />

                    <StatCard
                        title="Low stock"
                        value={stats.lowStock.toLocaleString()}
                        description="Need attention"
                        icon={AlertTriangle}
                        tone="amber"
                        active={filter === "low-stock"}
                        onClick={() => setFilter("low-stock")}
                    />

                    <StatCard
                        title="Out of stock"
                        value={stats.outOfStock.toLocaleString()}
                        description="Need restocking"
                        icon={ShoppingBag}
                        tone="green"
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
                                className="h-10 w-full rounded-lg border border-line bg-surface pl-9 pr-3 text-sm outline-none transition-colors placeholder:text-faint focus:border-primary"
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
                                className={`shrink-0 rounded-full border px-3.5 py-2 text-xs font-medium transition-colors ${
                                    filter === value
                                        ? "border-primary bg-store-primary text-white"
                                        : "border-line bg-surface text-muted hover:bg-canvas"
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
                        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-4">
                            {Array.from({ length: 8 }).map((_, index) => (
                                <ProductSkeleton key={index} />
                            ))}
                        </div>
                    ) : filteredProducts.length > 0 ? (
                        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-4">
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
