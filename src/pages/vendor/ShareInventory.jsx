
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
    ArrowLeft,
    ArrowUpRight,
    Check,
    Copy,
    Globe,
    Image as ImageIcon,
    Link2,
    LoaderCircle,
    MapPin,
    MessageCircle,
    Phone,
    RefreshCw,
    Share2,
    ShieldCheck,
    Store,
} from "lucide-react";

import { useAuthContext } from "../../context/AuthContext";
import api from "../../services/webApi";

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

function getFirstValue(...values) {
    return values.find(
        (value) => value !== undefined && value !== null && value !== ""
    );
}

function getProfileComplete(business) {
    if (
        business?.businessProfileCompleted === true ||
        business?.business_profile_completed === true
    ) {
        return true;
    }

    const required = [
        business?.businessName ?? business?.business_name,
        business?.businessPhone ?? business?.business_phone,
        business?.businessEmail ?? business?.business_email,
        business?.businessAddress ?? business?.business_address,
        business?.base_currency ?? business?.baseCurrency,
    ];

    return required.every(
        (value) =>
            value !== undefined &&
            value !== null &&
            String(value).trim().length > 0
    );
}

function DetailRow({ icon: Icon, label, value }) {
    return (
        <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-canvas text-muted">
                <Icon size={17} strokeWidth={1.7} />
            </div>

            <div className="min-w-0">
                <p className="text-[11px] text-muted">{label}</p>
                <p className="mt-1 break-words text-sm font-medium text-ink">
                    {value || "Not provided"}
                </p>
            </div>
        </div>
    );
}

function BusinessImage({ src, name }) {
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        setFailed(false);
    }, [src]);

    if (!src || failed) {
        return (
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-line bg-canvas text-muted">
                {failed && src ? (
                    <ImageIcon size={23} strokeWidth={1.5} />
                ) : (
                    <Store size={23} strokeWidth={1.5} />
                )}
            </div>
        );
    }

    return (
        <img
            src={src}
            alt={name}
            onError={() => setFailed(true)}
            className="h-14 w-14 shrink-0 rounded-2xl border border-line object-cover"
        />
    );
}

export default function ShareInventory() {
    const { user } = useAuthContext();

    const [business, setBusiness] = useState(null);
    const [profile, setProfile] = useState(null);

    const [isPublic, setIsPublic] = useState(false);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");
    const [copied, setCopied] = useState(false);
    const [shareError, setShareError] = useState("");

    const loadBusiness = useCallback(async (refresh = false) => {
        if (refresh) {
            setRefreshing(true);
        } else {
            setLoading(true);
        }

        setError("");

        try {
            const [profileResponse, businessResponse] = await Promise.all([
                api.get("/pages/profile"),
                api.get("/pages/business-profile"),
            ]);

            const profileData = unwrap(profileResponse);
            const businessData = unwrap(businessResponse);

            const businessProfile =
                businessData?.businessProfile ?? businessData ?? {};

            const mergedBusiness = {
                ...profileData,
                ...businessProfile,
            };

            setProfile(profileData);
            setBusiness(mergedBusiness);
            setIsPublic(
                Boolean(
                    mergedBusiness?.isPublic ??
                    mergedBusiness?.is_public ??
                    false
                )
            );
        } catch (err) {
            console.error("Business profile loading error:", err);

            setError(
                err?.response?.data?.message ||
                err?.message ||
                "Unable to load your business information."
            );
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        void loadBusiness();
    }, [loadBusiness]);

    const publicId = getFirstValue(
        business?.publicId,
        business?.public_id,
        profile?.publicId,
        profile?.public_id,
        user?.publicId,
        user?.public_id
    );

    const businessName = getFirstValue(
        business?.businessName,
        business?.business_name,
        business?.storeName,
        business?.name,
        "My business"
    );

    const businessPhone = getFirstValue(
        business?.businessPhone,
        business?.business_phone,
        business?.phone,
        profile?.phone
    );

    const businessAddress = getFirstValue(
        business?.businessAddress,
        business?.business_address,
        business?.address
    );

    const businessImage = getFirstValue(
        business?.businessProfileImage,
        business?.business_profile_image,
        business?.profileImage,
        business?.image
    );

    const profileComplete = useMemo(
        () => getProfileComplete(business || {}),
        [business]
    );

    const inventoryUrl = publicId
        ? `https://insanjo.com/store/${publicId}`
        : "";

    const shareMessage = `Check out the inventory of ${businessName}`;

    const handleCopy = async () => {
        if (!inventoryUrl || !isPublic) return;

        try {
            await navigator.clipboard.writeText(inventoryUrl);
            setCopied(true);
            setShareError("");

            window.setTimeout(() => setCopied(false), 2500);
        } catch (err) {
            console.error("Copy link error:", err);
            setShareError(
                "Unable to copy the link. Please copy it manually."
            );
        }
    };

    const handleShare = async () => {
        if (!inventoryUrl || !isPublic) return;

        setShareError("");

        try {
            if (navigator.share) {
                await navigator.share({
                    title: `${businessName} inventory`,
                    text: shareMessage,
                    url: inventoryUrl,
                });
            } else {
                await handleCopy();
            }
        } catch (err) {
            if (err?.name !== "AbortError") {
                console.error("Share error:", err);
                setShareError(
                    "Unable to open the share menu. You can copy the link instead."
                );
            }
        }
    };

    const whatsappUrl = inventoryUrl
        ? `https://wa.me/?text=${encodeURIComponent(
            `${shareMessage}\n${inventoryUrl}`
        )}`
        : "#";

    if (loading) {
        return (
            <main className="flex min-h-[60vh] items-center justify-center bg-canvas">
                <div className="flex flex-col items-center gap-3 text-muted">
                    <LoaderCircle size={25} className="animate-spin" />
                    <p className="text-sm">Loading business information...</p>
                </div>
            </main>
        );
    }

    if (error) {
        return (
            <main className="flex min-h-[60vh] items-center justify-center bg-canvas px-4">
                <div className="w-full max-w-xs text-center">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-500/10 text-red-600">
                        <Store size={25} />
                    </div>

                    <h1 className="mt-4 text-lg font-semibold text-ink">
                        Unable to load business profile
                    </h1>

                    <p className="mt-2 text-sm leading-6 text-muted">
                        {error}
                    </p>

                    <button
                        type="button"
                        onClick={() => void loadBusiness(true)}
                        disabled={refreshing}
                        className="mt-5 inline-flex h-10 items-center gap-2 rounded-xl bg-store-primary px-4 text-sm font-semibold text-white disabled:opacity-60"
                    >
                        <RefreshCw
                            size={15}
                            className={refreshing ? "animate-spin" : ""}
                        />
                        Try again
                    </button>
                </div>
            </main>
        );
    }

    if (!profileComplete) {
        return (
            <main className="flex min-h-[65vh] items-center justify-center bg-canvas px-4 py-12">
                <div className="w-full max-w-xl rounded-2xl border border-line bg-surface p-7 text-center sm:p-10">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600">
                        <ShieldCheck size={26} />
                    </div>

                    <h1 className="mt-5 text-xl font-semibold text-ink">
                        Complete your business profile
                    </h1>

                    <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted">
                        Your business name, phone number, email, address and
                        base currency are needed before you can share your
                        inventory.
                    </p>

                    <Link
                        to="/vendor/business-profile"
                        className="mt-6 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-store-primary px-5 text-sm font-semibold text-white hover:opacity-90"
                    >
                        Complete business profile
                        <ArrowUpRight size={16} />
                    </Link>

                    <Link
                        to="/vendor/products"
                        className="mt-4 block text-xs font-medium text-muted hover:text-ink"
                    >
                        Back to inventory
                    </Link>
                </div>
            </main>
        );
    }

    return (
        <main className="min-h-screen bg-canvas pb-10">
            <div className="mx-auto w-full max-w-4xl space-y-6 px-4 py-5 sm:px-6 sm:py-6 lg:px-8">
                {/* Page header */}
                <header className="flex flex-col justify-between gap-4 border-b border-line pb-5 sm:flex-row sm:items-center">
                    <div>
                        <Link
                            to="/vendor/products"
                            className="mb-3 inline-flex items-center gap-2 text-xs font-medium text-muted transition-colors hover:text-ink"
                        >
                            <ArrowLeft size={15} />
                            Back to inventory
                        </Link>

                        <h1 className="text-xl font-semibold tracking-tight text-ink sm:text-2xl">
                            Share inventory
                        </h1>

                        <p className="mt-1.5 text-xs text-muted sm:text-sm">
                            Make your products accessible to customers through
                            your public store.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={() => void loadBusiness(true)}
                        disabled={refreshing}
                        className="inline-flex h-10 shrink-0 items-center justify-center gap-2 self-start rounded-xl border border-line bg-surface px-3.5 text-sm font-medium text-ink transition-colors hover:bg-canvas disabled:opacity-60 sm:self-center"
                    >
                        <RefreshCw
                            size={15}
                            className={refreshing ? "animate-spin" : ""}
                        />
                        Refresh
                    </button>
                </header>

                {/* Store preview */}
                <section className="overflow-hidden rounded-2xl border border-line bg-surface">
                    <div className="border-b border-line bg-[#558FD3] px-5 py-7 text-white sm:px-8 sm:py-9">
                        <div className="mx-auto max-w-2xl">
                            <div className="flex items-center gap-3">
                                <BusinessImage
                                    src={businessImage}
                                    name={businessName}
                                />

                                <div className="min-w-0">
                                    <h2 className="truncate text-base font-semibold sm:text-lg">
                                        {businessName}
                                    </h2>
                                    <p className="mt-1 text-xs text-white/75">
                                        Insanjo business store
                                    </p>
                                </div>
                            </div>

                            <div className="mt-8 max-w-lg">
                                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/75">
                                    Your online storefront
                                </p>

                                <h3 className="mt-2 text-2xl font-semibold leading-tight tracking-tight sm:text-3xl">
                                    Your products deserve to be discovered.
                                </h3>

                                <p className="mt-3 max-w-md text-sm leading-6 text-white/80">
                                    Give customers a simple way to explore your
                                    products and available inventory.
                                </p>
                            </div>

                            <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-white/20 pt-5">
                                <div className="flex items-center gap-2 text-xs font-medium text-white/90">
                                    <Globe size={15} />
                                    insanjo.com
                                </div>

                                <span className="text-[10px] text-white/65">
                                    Powered by Insanjo
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Store information */}
                    <div className="grid gap-6 p-5 sm:p-7 lg:grid-cols-[1fr_0.8fr] lg:gap-10">
                        <div className="space-y-5">
                            <div>
                                <p className="text-xs font-semibold text-ink">
                                    Store information
                                </p>
                                <p className="mt-1 text-xs text-muted">
                                    The business details customers can associate
                                    with your store.
                                </p>
                            </div>

                            <div className="grid gap-5 sm:grid-cols-2">
                                <DetailRow
                                    icon={Phone}
                                    label="Business phone"
                                    value={businessPhone}
                                />

                                <DetailRow
                                    icon={MapPin}
                                    label="Business address"
                                    value={businessAddress}
                                />
                            </div>
                        </div>

                        <div className="rounded-xl border border-line bg-canvas p-4 sm:p-5">
                            <div className="flex items-center justify-between gap-3">
                                <div>
                                    <p className="text-sm font-semibold text-ink">
                                        Online visibility
                                    </p>
                                    <p className="mt-1 text-xs text-muted">
                                        Public store availability
                                    </p>
                                </div>

                                <span
                                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                                        isPublic
                                            ? "bg-emerald-500/10 text-emerald-600"
                                            : "bg-amber-500/10 text-amber-600"
                                    }`}
                                >
                                    <span
                                        className={`h-1.5 w-1.5 rounded-full ${
                                            isPublic
                                                ? "bg-emerald-500"
                                                : "bg-amber-500"
                                        }`}
                                    />
                                    {isPublic ? "Public" : "Private"}
                                </span>
                            </div>

                            <p className="mt-4 text-xs leading-5 text-muted">
                                {isPublic
                                    ? "Your store is publicly visible. Customers can access your inventory using your store link."
                                    : "Your store is currently private. Enable online visibility in your business profile before sharing your inventory."}
                            </p>

                            {!isPublic && (
                                <Link
                                    to="/vendor/business-profile"
                                    className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-amber-600 hover:underline"
                                >
                                    Manage visibility
                                    <ArrowUpRight size={14} />
                                </Link>
                            )}
                        </div>
                    </div>
                </section>

                {/* Sharing section */}
                <section className="rounded-2xl border border-line bg-surface p-5 sm:p-7">
                    <div className="flex items-start gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
                            <Share2 size={18} />
                        </div>

                        <div>
                            <h2 className="text-sm font-semibold text-ink">
                                Share your store
                            </h2>
                            <p className="mt-1 text-xs leading-5 text-muted">
                                Send your public inventory link to customers
                                and let them discover your products.
                            </p>
                        </div>
                    </div>

                    {shareError && (
                        <p
                            role="alert"
                            className="mt-4 rounded-lg bg-red-500/5 px-3 py-2 text-xs text-red-600"
                        >
                            {shareError}
                        </p>
                    )}

                    <div className="mt-5 grid gap-2 sm:grid-cols-2">
                        <button
                            type="button"
                            onClick={handleShare}
                            disabled={!isPublic || !inventoryUrl}
                            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-store-primary px-4 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            <Share2 size={16} />
                            Share inventory
                        </button>

                        <a
                            href={
                                isPublic && inventoryUrl
                                    ? whatsappUrl
                                    : undefined
                            }
                            target="_blank"
                            rel="noreferrer"
                            aria-disabled={!isPublic || !inventoryUrl}
                            onClick={(event) => {
                                if (!isPublic || !inventoryUrl) {
                                    event.preventDefault();
                                }
                            }}
                            className={`inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-line bg-surface text-sm font-semibold text-ink transition-colors hover:bg-canvas ${
                                !isPublic || !inventoryUrl
                                    ? "pointer-events-none opacity-40"
                                    : ""
                            }`}
                        >
                            <MessageCircle size={17} />
                            Share on WhatsApp
                        </a>
                    </div>

                    {/* Public link */}
                    <div className="mt-5 rounded-xl border border-line bg-canvas p-3.5 sm:p-4">
                        <div className="flex items-center gap-2 text-xs font-semibold text-muted">
                            <Link2 size={14} />
                            Public inventory link
                        </div>

                        <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
                            <div className="flex min-h-10 min-w-0 flex-1 items-center rounded-lg border border-line bg-surface px-3">
                                <p className="break-all text-xs text-ink">
                                    {inventoryUrl || "Store link unavailable"}
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={handleCopy}
                                disabled={!isPublic || !inventoryUrl}
                                className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg border border-line bg-surface px-4 text-xs font-semibold text-ink transition-colors hover:bg-canvas disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                {copied ? (
                                    <Check size={14} />
                                ) : (
                                    <Copy size={14} />
                                )}
                                {copied ? "Copied" : "Copy link"}
                            </button>
                        </div>
                    </div>

                    {!publicId && (
                        <p className="mt-3 text-xs text-amber-600">
                            Your public store ID is unavailable. Please refresh
                            your business profile or contact support.
                        </p>
                    )}
                </section>

                {/* Information note */}
                <div className="flex items-start gap-3 rounded-xl border border-line bg-surface p-4">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
                        <ShieldCheck size={17} />
                    </div>

                    <div>
                        <p className="text-xs font-semibold text-ink">
                            Your store, your visibility
                        </p>
                        <p className="mt-1 text-xs leading-5 text-muted">
                            Your public inventory link gives customers access
                            to products listed in your Insanjo store. You can
                            manage your store's visibility through your
                            business profile.
                        </p>
                    </div>
                </div>
            </div>
        </main>
    );
}
