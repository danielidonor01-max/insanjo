
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    ArrowLeft,
    Check,
    CheckCircle2,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    CirclePlus,
    CreditCard,
    Minus,
    Package,
    Plus,
    Search,
    ShoppingBag,
    Trash2,
    UserRoundPlus,
    ArrowRight,
    Wallet,
    X,
} from "lucide-react";

import api from "../../services/webApi";

const emptyPage = () => ({
    items: [],
    paymentType: "",
    paymentNote: "",
});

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

function getProductId(product) {
    return (
        product?.productPublicId ??
        product?.public_id ??
        product?.product_public_id ??
        product?._id ??
        product?.id ??
        ""
    );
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

function getImage(product) {
    return (
        product?.productImage ??
        product?.product_image ??
        product?.image ??
        ""
    );
}

function getCurrencyCode(...values) {
    const currency = values.find(
        (value) => typeof value === "string" && value.trim()
    );

    return (currency || "NGN").trim().toUpperCase();
}

function getBaseCurrency(profile, business) {
    return getCurrencyCode(
        business?.base_currency,
        business?.baseCurrency,
        business?.currency,
        business?.business?.base_currency,
        business?.business?.baseCurrency,
        profile?.base_currency,
        profile?.baseCurrency,
        profile?.currency
    );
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

    const days = Math.ceil(
        (expiry.getTime() - today.getTime()) / 86400000
    );

    if (days < 0) return { expired: true, label: "Expired" };
    if (days === 0) return { expired: false, label: "Expires today" };
    if (days === 1) return { expired: false, label: "Expires tomorrow" };

    return {
        expired: false,
        label: `Expires in ${days} days`,
    };
}

function getPageTotals(page) {
    const items = page?.items ?? [];

    const subtotal = items.reduce(
        (sum, item) =>
            sum + (Number(item.unitPrice) || 0) * (Number(item.quantity) || 0),
        0
    );

    const discount = items.reduce(
        (sum, item) => sum + (Number(item.discount) || 0),
        0
    );

    return {
        subtotal,
        discount,
        total: Math.max(0, subtotal - discount),
        count: items.reduce(
            (sum, item) => sum + (Number(item.quantity) || 0),
            0
        ),
    };
}

const inputClass =
    "h-11 w-full rounded-xl border border-line bg-canvas px-3.5 text-sm text-ink outline-none transition-colors placeholder:text-faint focus:border-primary";

const labelClass = "mb-1.5 block text-xs font-medium text-muted";

function ProductPlaceholder() {
    return (
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-canvas text-muted">
            <Package size={21} strokeWidth={1.5} />
        </div>
    );
}

function ProductImage({ product, className = "" }) {
    const [failed, setFailed] = useState(false);
    const image = getImage(product);

    if (!image || failed) {
        return (
            <div className={className}>
                <ProductPlaceholder />
            </div>
        );
    }

    return (
        <img
            src={image}
            alt={product?.name || "Product"}
            onError={() => setFailed(true)}
            className={`h-12 w-12 shrink-0 rounded-xl bg-canvas object-cover ${className}`}
        />
    );
}

function SuccessModal({ sale, currency, onClose, onNewSale }) {
    const total = Number(
        sale?.totalAmount ??
        sale?.sale?.totalAmount ??
        sale?.total ??
        0
    );

    return (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm">
            <div className="w-full max-w-md rounded-2xl border border-line bg-surface p-6 shadow-xl">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600">
                    <CheckCircle2 size={30} />
                </div>

                <div className="mt-4 text-center">
                    <h2 className="text-lg font-semibold tracking-tight text-ink">
                        Sale completed
                    </h2>
                    <p className="mt-1 text-sm text-muted">
                        The customer's sale has been recorded successfully.
                    </p>
                </div>

                <div className="mt-6 rounded-xl border border-line bg-canvas p-4">
                    <div className="flex items-center justify-between gap-3">
                        <span className="text-xs text-muted">Sale total</span>
                        <span className="text-lg font-semibold text-ink">
                            {formatCurrency(total, currency)}
                        </span>
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-3 border-t border-line pt-3">
                        <span className="text-xs text-muted">Payment method</span>
                        <span className="text-sm font-medium capitalize text-ink">
                            {sale?.paymentType || sale?.sale?.paymentType || "Other"}
                        </span>
                    </div>

                    {(sale?.sale?.id || sale?.id) && (
                        <div className="mt-3 flex items-center justify-between gap-3">
                            <span className="text-xs text-muted">Sale reference</span>
                            <span className="max-w-[60%] truncate text-xs font-medium text-ink">
                                {sale?.sale?.id || sale?.id}
                            </span>
                        </div>
                    )}
                </div>

                <div className="mt-6 grid grid-cols-2 gap-3">
                    <button
                        type="button"
                        onClick={onClose}
                        className="h-11 rounded-xl border border-line bg-surface text-sm font-semibold text-ink transition-colors hover:bg-canvas"
                    >
                        Close
                    </button>

                    <button
                        type="button"
                        onClick={onNewSale}
                        className="h-11 rounded-xl bg-store-primary text-sm font-semibold text-white transition-opacity hover:opacity-90"
                    >
                        New sale
                    </button>
                </div>
            </div>
        </div>
    );
}

export default function NewSale() {
    const navigate = useNavigate();

    const [products, setProducts] = useState([]);
    const [profile, setProfile] = useState(null);
    const [business, setBusiness] = useState(null);

    const [pages, setPages] = useState([emptyPage()]);
    const [activeIndex, setActiveIndex] = useState(0);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);

    const [pickerOpen, setPickerOpen] = useState(false);
    const [productSearch, setProductSearch] = useState("");
    const [selectedProduct, setSelectedProduct] = useState(null);
    const [customName, setCustomName] = useState("");

    const [unitPrice, setUnitPrice] = useState("");
    const [quantity, setQuantity] = useState("1");
    const [discount, setDiscount] = useState("0");
    const [itemError, setItemError] = useState("");

    const [successSale, setSuccessSale] = useState(null);

    const activePage = pages[activeIndex] ?? emptyPage();
    const baseCurrency = useMemo(
        () => getBaseCurrency(profile, business),
        [profile, business]
    );

    const loadInventory = useCallback(async () => {
        setLoading(true);
        setError("");

        try {
            const [
                productsResponse,
                profileResponse,
                businessResponse,
            ] = await Promise.allSettled([
                api.get("/products"),
                api.get("/pages/profile"),
                api.get("/pages/business-profile"),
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
        } catch (err) {
            console.error("New sale inventory error:", err);
            setError(
                err?.response?.data?.message ||
                err?.message ||
                "Unable to load your inventory."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadInventory();
    }, [loadInventory]);

    const filteredProducts = useMemo(() => {
        const search = productSearch.trim().toLowerCase();

        if (!search) return products;

        return products.filter((product) => {
            const name = String(product?.name ?? "").toLowerCase();
            const barcode = String(
                product?.barcode ?? product?.productBarcode ?? ""
            ).toLowerCase();
            const description = String(
                product?.description ?? ""
            ).toLowerCase();

            return (
                name.includes(search) ||
                barcode.includes(search) ||
                description.includes(search)
            );
        });
    }, [products, productSearch]);

    const exactProductMatch = useMemo(() => {
        const search = productSearch.trim().toLowerCase();

        return products.some(
            (product) =>
                String(product?.name ?? "").trim().toLowerCase() === search
        );
    }, [products, productSearch]);

    const getReservedQuantity = useCallback(
        (productId, excludedPageIndex = -1, excludedItemIndex = -1) => {
            if (!productId) return 0;

            return pages.reduce((total, page, pageIndex) => {
                if (pageIndex === excludedPageIndex) return total;

                return (
                    total +
                    (page.items ?? []).reduce((pageTotal, item, itemIndex) => {
                        if (
                            pageIndex === excludedPageIndex &&
                            itemIndex === excludedItemIndex
                        ) {
                            return pageTotal;
                        }

                        return item.itemId === productId
                            ? pageTotal + Number(item.quantity || 0)
                            : pageTotal;
                    }, 0)
                );
            }, 0);
        },
        [pages]
    );

    const getRemainingStock = useCallback(
        (product) => {
            const id = getProductId(product);
            return Math.max(0, getStock(product) - getReservedQuantity(id));
        },
        [getReservedQuantity]
    );

    const openPicker = () => {
        setSelectedProduct(null);
        setCustomName("");
        setProductSearch("");
        setUnitPrice("");
        setQuantity("1");
        setDiscount("0");
        setItemError("");
        setPickerOpen(true);
    };

    const closePicker = () => {
        setPickerOpen(false);
        setItemError("");
    };

    const selectProduct = (product) => {
        const expiry = getExpiryStatus(product?.expiryDate);

        if (expiry?.expired) return;

        setSelectedProduct(product);
        setCustomName("");
        setUnitPrice(String(getPrice(product)));
        setQuantity("1");
        setDiscount("0");
        setItemError("");
        setPickerOpen(false);
        setProductSearch("");
    };

    const addCustomProduct = () => {
        const name = productSearch.trim();

        if (!name) return;

        setSelectedProduct(null);
        setCustomName(name);
        setUnitPrice("");
        setQuantity("1");
        setDiscount("0");
        setItemError("");
        setPickerOpen(false);
        setProductSearch("");
    };

    const addItem = () => {
        const name = selectedProduct?.name || customName.trim();
        const price = Number(unitPrice);
        const qty = Number(quantity);
        const itemDiscount = Number(discount) || 0;

        if (!name) {
            setItemError("Please select or enter a product name.");
            return;
        }

        if (!Number.isFinite(price) || price <= 0) {
            setItemError("Please enter a valid unit price.");
            return;
        }

        if (!Number.isInteger(qty) || qty < 1) {
            setItemError("Please enter a valid quantity.");
            return;
        }

        if (
            !Number.isFinite(itemDiscount) ||
            itemDiscount < 0 ||
            itemDiscount > price * qty
        ) {
            setItemError("Please enter a valid discount.");
            return;
        }

        const productId = getProductId(selectedProduct);
        const available = selectedProduct
            ? getRemainingStock(selectedProduct)
            : undefined;

        if (selectedProduct && available <= 0) {
            setItemError("This product is out of stock.");
            return;
        }

        if (selectedProduct && qty > available) {
            setItemError(`Only ${available} unit(s) are available.`);
            return;
        }

        setPages((previous) =>
            previous.map((page, index) => {
                if (index !== activeIndex) return page;

                const existingIndex = page.items.findIndex(
                    (item) => item.itemId === productId && productId
                );

                if (existingIndex !== -1) {
                    const updatedItems = [...page.items];
                    const oldItem = updatedItems[existingIndex];
                    const newQuantity = oldItem.quantity + qty;

                    if (
                        selectedProduct &&
                        newQuantity > available + oldItem.quantity
                    ) {
                        return page;
                    }

                    updatedItems[existingIndex] = {
                        ...oldItem,
                        quantity: newQuantity,
                        totalAmount:
                            oldItem.unitPrice * newQuantity -
                            (oldItem.discount || 0),
                    };

                    return { ...page, items: updatedItems };
                }

                return {
                    ...page,
                    items: [
                        ...page.items,
                        {
                            itemId: productId,
                            itemName: name,
                            quantity: qty,
                            unitPrice: price,
                            discount: itemDiscount,
                            totalAmount: price * qty - itemDiscount,
                            itemPhoto: getImage(selectedProduct),
                            barcode:
                                selectedProduct?.barcode ??
                                selectedProduct?.productBarcode ??
                                "",
                        },
                    ],
                };
            })
        );

        setSelectedProduct(null);
        setCustomName("");
        setUnitPrice("");
        setQuantity("1");
        setDiscount("0");
        setItemError("");
    };

    const updateQuantity = (itemIndex, delta) => {
        const item = activePage.items[itemIndex];
        if (!item) return;

        const newQuantity = Math.max(1, item.quantity + delta);

        if (item.itemId) {
            const product = products.find(
                (entry) => getProductId(entry) === item.itemId
            );

            if (product) {
                const otherReserved = getReservedQuantity(
                    item.itemId,
                    activeIndex,
                    itemIndex
                );

                const maxQuantity = Math.max(
                    0,
                    getStock(product) - otherReserved
                );

                if (newQuantity > maxQuantity) return;
            }
        }

        setPages((previous) =>
            previous.map((page, index) => {
                if (index !== activeIndex) return page;

                return {
                    ...page,
                    items: page.items.map((entry, index) =>
                        index === itemIndex
                            ? {
                                  ...entry,
                                  quantity: newQuantity,
                                  totalAmount:
                                      newQuantity * entry.unitPrice -
                                      (entry.discount || 0),
                              }
                            : entry
                    ),
                };
            })
        );
    };

    const removeItem = (itemIndex) => {
        setPages((previous) =>
            previous.map((page, index) =>
                index === activeIndex
                    ? {
                          ...page,
                          items: page.items.filter(
                              (_, index) => index !== itemIndex
                          ),
                      }
                    : page
            )
        );
    };

    const clearPage = () => {
        setPages((previous) =>
            previous.map((page, index) =>
                index === activeIndex ? { ...page, items: [] } : page
            )
        );
    };

    const addCustomerPage = () => {
        setPages((previous) => [...previous, emptyPage()]);
        setActiveIndex(pages.length);
    };

    const updateActivePage = (field, value) => {
        setPages((previous) =>
            previous.map((page, index) =>
                index === activeIndex
                    ? { ...page, [field]: value }
                    : page
            )
        );
    };

    const completeSale = async () => {
        if (!activePage.items.length || submitting) return;

        if (!activePage.paymentType) {
            setError("Please select a payment method.");
            return;
        }

        if (
            activePage.paymentType === "other" &&
            !activePage.paymentNote.trim()
        ) {
            setError("Please specify the payment method.");
            return;
        }

        const payload = {
            items: activePage.items.map(
                ({ quantity, itemId, unitPrice, discount, itemName }) => ({
                    quantity,
                    productId: itemId,
                    unitPrice,
                    discount,
                    name: itemName,
                    totalAmount: quantity * (unitPrice || 0),
                    note:
                        discount > 0
                            ? `Discount of ${formatCurrency(discount, baseCurrency)} applied`
                            : "No discount applied",
                })
            ),
            paymentType:
                activePage.paymentType === "other"
                    ? "other"
                    : activePage.paymentType,
        };

        if (activePage.paymentType === "other") {
            payload.paymentNote = activePage.paymentNote.trim();
        }

        setSubmitting(true);
        setError("");

        try {
            const response = await api.post("/sales", payload);
            const result = response?.data;

            const saleDetails = {
                ...(result ?? {}),
                paymentType:
                    activePage.paymentType === "other"
                        ? activePage.paymentNote
                        : activePage.paymentType,
                totalAmount: getPageTotals(activePage).total,
            };

            setSuccessSale(saleDetails);

            if (activeIndex !== 0) {
                setPages((previous) =>
                    previous.filter((_, index) => index !== activeIndex)
                );
                setActiveIndex((previous) => previous - 1);
            } else {
                setPages((previous) =>
                    previous.map((page, index) =>
                        index === activeIndex ? emptyPage() : page
                    )
                );
            }
        } catch (err) {
            console.error("Sale submission error:", err);
            setError(
                err?.response?.data?.message ||
                err?.message ||
                "Unable to complete this sale."
            );
        } finally {
            setSubmitting(false);
        }
    };

    const totals = getPageTotals(activePage);

    return (
        <main className="min-h-screen bg-canvas">
            <header className="sticky top-0 z-30 border-b border-line bg-canvas/90 backdrop-blur-xl">
                <div className="mx-auto flex min-h-18 max-w-360 items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
                    <div className="flex min-w-0 items-center gap-3">
                        <button
                            type="button"
                            onClick={() => navigate("/vendor/sales")}
                            aria-label="Back to sales"
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-line bg-surface text-muted transition-colors hover:bg-canvas hover:text-ink"
                        >
                            <ArrowLeft size={17} />
                        </button>

                        <div className="min-w-0">
                            <h1 className="font-semibold tracking-tight text-ink">
                                New Sale
                            </h1>
                            <p className="mt-1 text-[11px] text-muted">
                                Create and process customer sales.
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={addCustomerPage}
                        className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl bg-store-primary px-3.5 text-sm font-semibold text-white transition-opacity hover:opacity-90"
                    >
                        <UserRoundPlus size={16} />
                        <span className="hidden sm:inline">Add customer</span>
                        <span className="sm:hidden">Add</span>
                    </button>
                </div>
            </header>

            <div className="mx-auto max-w-360 space-y-5 px-4 py-5 sm:px-6 sm:py-6 lg:px-8">
                <section className="space-y-3">
                    <div className="flex items-center justify-between gap-3">
                        <div>
                            <h2 className="text-sm font-semibold text-ink">
                                Customer sales
                            </h2>
                            <p className="mt-1 text-xs text-muted">
                                Each customer has a separate cart.
                            </p>
                        </div>

                        <span className="text-xs text-muted">
                            {pages.length} {pages.length === 1 ? "customer" : "customers"}
                        </span>
                    </div>

                    <div className="flex gap-2 overflow-x-auto pb-1">
                        {pages.map((page, index) => (
                            <button
                                key={index}
                                type="button"
                                onClick={() => {
                                    setActiveIndex(index);
                                    setError("");
                                }}
                                aria-pressed={activeIndex === index}
                                className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2.5 text-xs font-semibold transition-colors ${
                                    activeIndex === index
                                        ? "border-store-primary bg-store-primary text-white"
                                        : "border-line bg-surface text-muted hover:bg-canvas hover:text-ink"
                                }`}
                            >
                                <span>
                                    Sales {String(index + 1).padStart(2, "0")}
                                </span>

                                {page.items.length > 0 && (
                                    <span
                                        className={`flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[10px] ${
                                            activeIndex === index
                                                ? "bg-white/20 text-white"
                                                : "bg-canvas text-muted"
                                        }`}
                                    >
                                        {page.items.length}
                                    </span>
                                )}
                            </button>
                        ))}
                    </div>
                </section>

                {error && (
                    <div
                        role="alert"
                        className="flex items-start justify-between gap-3 rounded-xl border border-red-500/20 bg-red-500/5 px-4 py-3"
                    >
                        <p className="text-sm text-red-600">{error}</p>
                        <button
                            type="button"
                            onClick={() => setError("")}
                            aria-label="Dismiss error"
                            className="text-red-600"
                        >
                            <X size={16} />
                        </button>
                    </div>
                )}

                <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
                    <section className="min-w-0 overflow-hidden rounded-2xl border border-line bg-surface">
                        <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-4 sm:px-5">
                            <div>
                                <h2 className="text-sm font-semibold text-ink">
                                    Customer {String(activeIndex + 1).padStart(2, "0")}
                                </h2>
                                <p className="mt-1 text-xs text-muted">
                                    {activePage.items.length}{" "}
                                    {activePage.items.length === 1 ? "item" : "items"} in cart
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={clearPage}
                                disabled={!activePage.items.length}
                                className="text-xs font-medium text-muted transition-colors hover:text-red-500 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                Clear cart
                            </button>
                        </div>

                        {activePage.items.length > 0 ? (
                            <div className="divide-y divide-line">
                                {activePage.items.map((item, index) => (
                                    <div
                                        key={`${item.itemId || item.itemName}-${index}`}
                                        className="flex gap-3 px-4 py-4 sm:gap-4 sm:px-5"
                                    >
                                        {item.itemPhoto ? (
                                            <img
                                                src={item.itemPhoto}
                                                alt={item.itemName}
                                                className="h-14 w-14 shrink-0 rounded-xl bg-canvas object-cover"
                                            />
                                        ) : (
                                            <ProductPlaceholder />
                                        )}

                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="min-w-0">
                                                    <h3 className="truncate text-sm font-semibold text-ink">
                                                        {item.itemName}
                                                    </h3>
                                                    <p className="mt-1 text-[11px] text-muted">
                                                        {formatCurrency(item.unitPrice, baseCurrency)} each
                                                    </p>
                                                    {item.barcode && (
                                                        <p className="mt-1 truncate text-[10px] text-faint">
                                                            Barcode: {item.barcode}
                                                        </p>
                                                    )}
                                                </div>

                                                <button
                                                    type="button"
                                                    onClick={() => removeItem(index)}
                                                    aria-label={`Remove ${item.itemName}`}
                                                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-red-500/10 hover:text-red-500"
                                                >
                                                    <Trash2 size={16} />
                                                </button>
                                            </div>

                                            <div className="mt-3 flex items-center justify-between gap-3">
                                                <div className="inline-flex h-8 items-center gap-3 rounded-lg border border-line bg-canvas px-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => updateQuantity(index, -1)}
                                                        aria-label="Decrease quantity"
                                                        className="text-muted transition-colors hover:text-ink"
                                                    >
                                                        <Minus size={14} />
                                                    </button>

                                                    <span className="min-w-4 text-center text-xs font-semibold tabular-nums text-ink">
                                                        {item.quantity}
                                                    </span>

                                                    <button
                                                        type="button"
                                                        onClick={() => updateQuantity(index, 1)}
                                                        aria-label="Increase quantity"
                                                        className="text-muted transition-colors hover:text-ink"
                                                    >
                                                        <Plus size={14} />
                                                    </button>
                                                </div>

                                                <div className="text-right">
                                                    <p className="text-sm font-semibold text-ink">
                                                        {formatCurrency(item.totalAmount, baseCurrency)}
                                                    </p>
                                                    {item.discount > 0 && (
                                                        <p className="mt-0.5 text-[10px] text-emerald-600">
                                                            Discount: {formatCurrency(item.discount, baseCurrency)}
                                                        </p>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="flex min-h-64 flex-col items-center justify-center px-5 py-10 text-center">
                                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-canvas text-muted">
                                    <ShoppingBag size={25} strokeWidth={1.5} />
                                </div>

                                <h3 className="mt-4 text-sm font-semibold text-ink">
                                    No items added yet
                                </h3>

                                <p className="mt-1 max-w-xs text-xs leading-5 text-muted">
                                    Select products from your inventory to start this customer's sale.
                                </p>
                            </div>
                        )}

                        <div className="border-t border-line px-4 py-4 sm:px-5">
                            <button
                                type="button"
                                onClick={openPicker}
                                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-primary/50 bg-primary/[0.03] text-sm font-semibold text-primary transition-colors hover:bg-primary/[0.07]"
                            >
                                <CirclePlus size={17} />
                                Add more items
                            </button>
                        </div>
                    </section>

                    <aside className="space-y-4 xl:sticky xl:top-24">
                        <section className="rounded-2xl border border-line bg-surface p-4 sm:p-5">
                            <div className="flex items-center justify-between">
                                <h2 className="text-sm font-semibold text-ink">
                                    Payment details
                                </h2>
                                <span className="text-[10px] font-medium text-muted">
                                    {baseCurrency}
                                </span>
                            </div>

                            <div className="mt-4 space-y-3">
                                <div className="flex items-center justify-between gap-3 text-xs">
                                    <span className="text-muted">Subtotal</span>
                                    <span className="font-medium text-ink">
                                        {formatCurrency(totals.subtotal, baseCurrency)}
                                    </span>
                                </div>

                                <div className="flex items-center justify-between gap-3 text-xs">
                                    <span className="text-muted">Discount</span>
                                    <span className="font-medium text-emerald-600">
                                        -{formatCurrency(totals.discount, baseCurrency)}
                                    </span>
                                </div>

                                <div className="border-t border-line pt-3">
                                    <div className="flex items-center justify-between gap-3">
                                        <span className="text-sm font-semibold text-ink">
                                            Total
                                        </span>
                                        <span className="text-lg font-bold tracking-tight text-ink">
                                            {formatCurrency(totals.total, baseCurrency)}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </section>

                        <section className="rounded-2xl border border-line bg-surface p-4 sm:p-5">
                            <h2 className="text-sm font-semibold text-ink">
                                Payment method
                            </h2>
                            <p className="mt-1 text-xs text-muted">
                                Select how the customer paid.
                            </p>

                            <div className="mt-4 grid grid-cols-3 gap-2">
                                {[
                                    {
                                        key: "card",
                                        label: "Card",
                                        Icon: CreditCard,
                                    },
                                    {
                                        key: "cash",
                                        label: "Cash",
                                        Icon: Wallet,
                                    },
                                    {
                                        key: "transfer",
                                        label: "Transfer",
                                        Icon: ArrowRight,
                                    },
                                ].map(({ key, label, Icon }) => {
                                    const selected = activePage.paymentType === key;

                                    return (
                                        <button
                                            key={key}
                                            type="button"
                                            onClick={() => {
                                                updateActivePage("paymentType", key);
                                                updateActivePage("paymentNote", "");
                                            }}
                                            aria-pressed={selected}
                                            className={`flex min-w-0 flex-col items-center justify-center gap-2 rounded-xl border px-2 py-3 transition-colors ${
                                                selected
                                                    ? "border-primary bg-primary/[0.06] text-primary"
                                                    : "border-line bg-canvas text-muted hover:text-ink"
                                            }`}
                                        >
                                            <Icon size={19} />
                                            <span className="text-[11px] font-semibold">
                                                {label}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>

                            <button
                                type="button"
                                onClick={() => {
                                    updateActivePage("paymentType", "other");
                                    setError("");
                                }}
                                aria-pressed={activePage.paymentType === "other"}
                                className={`mt-3 flex h-10 w-full items-center justify-between rounded-xl border px-3.5 text-xs font-medium transition-colors ${
                                    activePage.paymentType === "other"
                                        ? "border-primary bg-primary/[0.06] text-primary"
                                        : "border-line bg-canvas text-muted hover:text-ink"
                                }`}
                            >
                                <span>Other payment method</span>
                                <ChevronDown size={15} />
                            </button>

                            {activePage.paymentType === "other" && (
                                <div className="mt-3">
                                    <label className={labelClass}>
                                        Specify payment method
                                    </label>
                                    <input
                                        type="text"
                                        value={activePage.paymentNote}
                                        onChange={(event) =>
                                            updateActivePage(
                                                "paymentNote",
                                                event.target.value
                                            )
                                        }
                                        placeholder="e.g. POS, cheque..."
                                        className={inputClass}
                                    />
                                </div>
                            )}

                            <button
                                type="button"
                                onClick={completeSale}
                                disabled={
                                    !activePage.items.length ||
                                    !activePage.paymentType ||
                                    (activePage.paymentType === "other" &&
                                        !activePage.paymentNote.trim()) ||
                                    submitting
                                }
                                className="mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-store-primary px-4 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                {submitting ? (
                                    <>
                                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                                        Processing sale...
                                    </>
                                ) : (
                                    <>
                                        <Check size={17} />
                                        Complete sale
                                    </>
                                )}
                            </button>

                            <p className="mt-3 text-center text-[10px] leading-5 text-muted">
                                Sales are processed using your business's base currency ({baseCurrency}).
                            </p>
                        </section>
                    </aside>
                </div>
            </div>

            {pickerOpen && (
                <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/45 p-3 backdrop-blur-sm sm:p-5">
                    <div className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-line bg-surface">
                        <div className="flex items-center justify-between border-b border-line px-4 py-4 sm:px-5">
                            <div>
                                <h2 className="text-sm font-semibold text-ink">
                                    Select product
                                </h2>
                                <p className="mt-1 text-xs text-muted">
                                    Search or choose an existing inventory item.
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={closePicker}
                                aria-label="Close product picker"
                                className="flex h-9 w-9 items-center justify-center rounded-xl text-muted transition-colors hover:bg-canvas hover:text-ink"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <div className="border-b border-line p-4 sm:px-5">
                            <div className="relative">
                                <Search
                                    size={16}
                                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
                                />
                                <input
                                    autoFocus
                                    type="search"
                                    value={productSearch}
                                    onChange={(event) =>
                                        setProductSearch(event.target.value)
                                    }
                                    placeholder="Search product name or barcode..."
                                    className={`${inputClass} pl-10`}
                                />
                            </div>

                            <div className="mt-3 flex items-center justify-between">
                                <span className="text-[11px] text-muted">
                                    {filteredProducts.length}{" "}
                                    {filteredProducts.length === 1 ? "product" : "products"}
                                </span>
                                <span className="text-[10px] text-muted">
                                    Expired products cannot be selected.
                                </span>
                            </div>
                        </div>

                        <div className="min-h-0 flex-1 overflow-y-auto p-2 sm:p-3">
                            {loading ? (
                                <div className="space-y-2 p-2">
                                    {[1, 2, 3, 4].map((item) => (
                                        <div
                                            key={item}
                                            className="h-16 animate-pulse rounded-xl bg-canvas"
                                        />
                                    ))}
                                </div>
                            ) : filteredProducts.length > 0 ? (
                                <div className="space-y-1">
                                    {filteredProducts.map((product, index) => {
                                        const id = getProductId(product) || index;
                                        const stock = getRemainingStock(product);
                                        const expiry = getExpiryStatus(product?.expiryDate);
                                        const disabled = stock <= 0 || expiry?.expired;

                                        return (
                                            <button
                                                key={id}
                                                type="button"
                                                disabled={disabled}
                                                onClick={() => selectProduct(product)}
                                                className="flex w-full items-center gap-3 rounded-xl p-3 text-left transition-colors hover:bg-canvas disabled:cursor-not-allowed disabled:opacity-40"
                                            >
                                                <ProductImage product={product} />

                                                <div className="min-w-0 flex-1">
                                                    <p className="truncate text-sm font-medium text-ink">
                                                        {product.name || "Unnamed product"}
                                                    </p>
                                                    <p className="mt-1 text-[11px] text-muted">
                                                        {formatCurrency(getPrice(product), baseCurrency)}
                                                        {" · "}
                                                        {stock} available
                                                    </p>
                                                    {expiry && (
                                                        <p
                                                            className={`mt-1 text-[10px] ${
                                                                expiry.expired
                                                                    ? "text-red-500"
                                                                    : "text-muted"
                                                            }`}
                                                        >
                                                            {expiry.label}
                                                        </p>
                                                    )}
                                                </div>

                                                {disabled ? (
                                                    <span className="text-[10px] font-medium text-muted">
                                                        Unavailable
                                                    </span>
                                                ) : (
                                                    <ChevronRight
                                                        size={17}
                                                        className="shrink-0 text-muted"
                                                    />
                                                )}
                                            </button>
                                        );
                                    })}
                                </div>
                            ) : (
                                <div className="flex flex-col items-center px-5 py-10 text-center">
                                    <Search size={25} className="text-muted" />
                                    <p className="mt-3 text-sm font-semibold text-ink">
                                        No matching products
                                    </p>
                                    <p className="mt-1 text-xs text-muted">
                                        Try another search or use a custom product name.
                                    </p>
                                </div>
                            )}

                            {productSearch.trim() && !exactProductMatch && (
                                <button
                                    type="button"
                                    onClick={addCustomProduct}
                                    className="mt-2 flex w-full items-center gap-3 rounded-xl border border-dashed border-line p-3 text-left transition-colors hover:bg-canvas"
                                >
                                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                                        <Plus size={20} />
                                    </span>
                                    <span className="min-w-0 flex-1">
                                        <span className="block truncate text-sm font-semibold text-ink">
                                            Use "{productSearch.trim()}"
                                        </span>
                                        <span className="mt-1 block text-[11px] text-muted">
                                            Enter as a custom product
                                        </span>
                                    </span>
                                    <ChevronRight size={17} className="text-muted" />
                                </button>
                            )}
                        </div>

                        <div className="border-t border-line px-4 py-3 sm:px-5">
                            <button
                                type="button"
                                onClick={closePicker}
                                className="h-10 w-full rounded-xl border border-line bg-surface text-sm font-semibold text-ink transition-colors hover:bg-canvas"
                            >
                                Cancel
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {(selectedProduct || customName) && (
                <div className="fixed inset-0 z-[75] flex items-center justify-center bg-black/45 p-3 backdrop-blur-sm sm:p-5">
                    <div className="w-full max-w-md overflow-hidden rounded-2xl border border-line bg-surface">
                        <div className="flex items-center justify-between border-b border-line px-4 py-4 sm:px-5">
                            <div>
                                <h2 className="text-sm font-semibold text-ink">
                                    Add item to cart
                                </h2>
                                <p className="mt-1 text-xs text-muted">
                                    Enter the quantity and pricing details.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => {
                                    setSelectedProduct(null);
                                    setCustomName("");
                                    setItemError("");
                                }}
                                aria-label="Close add item form"
                                className="flex h-9 w-9 items-center justify-center rounded-xl text-muted hover:bg-canvas"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <div className="space-y-4 p-4 sm:p-5">
                            <div className="flex items-center gap-3 rounded-xl bg-canvas p-3">
                                {selectedProduct ? (
                                    <ProductImage product={selectedProduct} />
                                ) : (
                                    <ProductPlaceholder />
                                )}
                                <div className="min-w-0">
                                    <p className="truncate text-sm font-semibold text-ink">
                                        {selectedProduct?.name || customName}
                                    </p>
                                    <p className="mt-1 text-[11px] text-muted">
                                        {selectedProduct
                                            ? `${getRemainingStock(selectedProduct)} units available`
                                            : "Custom product"}
                                    </p>
                                </div>
                            </div>

                            <div>
                                <label className={labelClass}>
                                    Unit price ({baseCurrency})
                                </label>
                                <input
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={unitPrice}
                                    onChange={(event) => setUnitPrice(event.target.value)}
                                    placeholder="Enter unit price"
                                    className={inputClass}
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className={labelClass}>Quantity</label>
                                    <input
                                        type="number"
                                        min="1"
                                        step="1"
                                        max={
                                            selectedProduct
                                                ? getRemainingStock(selectedProduct)
                                                : undefined
                                        }
                                        value={quantity}
                                        onChange={(event) =>
                                            setQuantity(event.target.value)
                                        }
                                        className={inputClass}
                                    />
                                </div>

                                <div>
                                    <label className={labelClass}>
                                        Discount ({baseCurrency})
                                    </label>
                                    <input
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        value={discount}
                                        onChange={(event) =>
                                            setDiscount(event.target.value)
                                        }
                                        className={inputClass}
                                    />
                                </div>
                            </div>

                            <div className="rounded-xl border border-line bg-canvas p-3">
                                <div className="flex items-center justify-between gap-3">
                                    <span className="text-xs text-muted">
                                        Calculated total
                                    </span>
                                    <span className="text-sm font-semibold text-ink">
                                        {formatCurrency(
                                            Math.max(
                                                0,
                                                (Number(unitPrice) || 0) *
                                                    (Number(quantity) || 0) -
                                                    (Number(discount) || 0)
                                            ),
                                            baseCurrency
                                        )}
                                    </span>
                                </div>
                            </div>

                            {itemError && (
                                <p role="alert" className="text-xs text-red-500">
                                    {itemError}
                                </p>
                            )}

                            <div className="grid grid-cols-2 gap-3">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setSelectedProduct(null);
                                        setCustomName("");
                                        setItemError("");
                                    }}
                                    className="h-11 rounded-xl border border-line text-sm font-semibold text-ink hover:bg-canvas"
                                >
                                    Cancel
                                </button>

                                <button
                                    type="button"
                                    onClick={addItem}
                                    className="h-11 rounded-xl bg-store-primary text-sm font-semibold text-white hover:opacity-90"
                                >
                                    Add item
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {successSale && (
                <SuccessModal
                    sale={successSale}
                    currency={baseCurrency}
                    onClose={() => setSuccessSale(null)}
                    onNewSale={() => setSuccessSale(null)}
                />
            )}
        </main>
    );
}
