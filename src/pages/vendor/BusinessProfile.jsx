import { useEffect, useMemo, useState } from "react";
import LocationField from "../../components/LocationField";
import DashboardHeader from "../../components/vendor/dashboard/DashboardHeader";
import {
    AlertCircle,
    Building2,
    CheckCircle2,
    Clock3,
    Eye,
    EyeOff,
    Globe,
    ImagePlus,
    Loader2,
    Mail,
    Pencil,
    Phone,
    Save,
    Trash2,
    UploadCloud,
    X,
} from "lucide-react";
import api from "../../services/webApi";
import BusinessIdentityPreview from "../../components/vendor/BusinessIdentityPreview";

const IMAGE_FIELDS = [
    {
        key: "businessProfileImage",
        label: "Business Logo",
        description: "Your public business identity.",
        removeField: "removeBusinessProfileImage",
        aspect: "aspect-square",
        maxWidth: "max-w-40",
    },
    {
        key: "coverImage1",
        label: "Cover Image 1",
        description: "Your primary business cover image.",
        removeField: "removeCoverImage1",
        aspect: "aspect-[16/9]",
    },
    {
        key: "coverImage2",
        label: "Cover Image 2",
        description: "An additional business cover image.",
        removeField: "removeCoverImage2",
        aspect: "aspect-[16/9]",
    },
];

const getInitialForm = () => ({
    businessName: "",
    businessPhone: "",
    businessEmail: "",
    businessAddress: "",
    openingTime: "",
    closingTime: "",
    isPublic: true,
    latitude: null,
    longitude: null,
    businessProfileImage: "",
    coverImage1: "",
    coverImage2: "",
    base_currency: "",
    base_currency_locked: false,
});

const normalizeTime = (value) => {
    if (value === null || value === undefined || value === "") return "";

    if (value instanceof Date && !Number.isNaN(value.getTime())) {
        return `${String(value.getHours()).padStart(2, "0")}:${String(value.getMinutes()).padStart(2, "0")}`;
    }

    const time = String(value).trim();
    const isoMatch = time.match(/T(\d{1,2}:\d{2}(?::\d{2})?)/);
    const timeValue = isoMatch ? isoMatch[1] : time;
    const twentyFourHour = timeValue.match(/^(\d{1,2}):(\d{2})(?::\d{2}(?:\.\d+)?)?$/);

    if (twentyFourHour) {
        const hours = Number(twentyFourHour[1]);
        const minutes = Number(twentyFourHour[2]);
        if (hours > 23 || minutes > 59) return "";
        return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
    }

    const twelveHour = timeValue.match(/^(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM)$/i);
    if (twelveHour) {
        let hours = Number(twelveHour[1]);
        const minutes = Number(twelveHour[2]);
        const period = twelveHour[3].toUpperCase();
        if (hours < 1 || hours > 12 || minutes > 59) return "";
        if (period === "PM" && hours !== 12) hours += 12;
        if (period === "AM" && hours === 12) hours = 0;
        return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
    }

    return "";
};

const toApiTime = (value) => {
    if (!value) return null;
    const normalized = normalizeTime(value);
    if (!normalized) throw new Error(`Invalid time format: ${value}`);
    return normalized;
};

const getCurrencyOptions = () => {
    const fallbackCurrencies = [
        { value: "NGN", label: "NGN — Nigerian Naira" },
        { value: "USD", label: "USD — US Dollar" },
        { value: "GBP", label: "GBP — British Pound" },
        { value: "EUR", label: "EUR — Euro" },
        { value: "GHS", label: "GHS — Ghanaian Cedi" },
        { value: "KES", label: "KES — Kenyan Shilling" },
        { value: "ZAR", label: "ZAR — South African Rand" },
        { value: "CAD", label: "CAD — Canadian Dollar" },
        { value: "AUD", label: "AUD — Australian Dollar" },
    ];

    try {
        if (typeof Intl.supportedValuesOf !== "function") return fallbackCurrencies;
        const currencies = Intl.supportedValuesOf("currency");
        const names = new Intl.DisplayNames(["en"], { type: "currency" });
        return currencies
            .map((code) => ({ value: code, label: `${code} — ${names.of(code) || code}` }))
            .sort((a, b) => a.value.localeCompare(b.value));
    } catch {
        return fallbackCurrencies;
    }
};

const getProfileData = (response) =>
    response?.data?.businessProfile ??
    response?.data?.business ??
    response?.data?.data ??
    response?.data ??
    {};

const getErrorMessage = (error) =>
    error?.response?.data?.message || error?.message || "Something went wrong. Please try again.";

const getCoordinates = (value) => {
    if (value === null || value === undefined || value === "") return null;
    const number = Number(value);
    return Number.isFinite(number) ? number : null;
};

const mapProfileToForm = (data = {}) => ({
    ...getInitialForm(),
    businessName: data.businessName || "",
    businessPhone: data.businessPhone || "",
    businessEmail: data.businessEmail || "",
    businessAddress: data.businessAddress || "",
    openingTime: normalizeTime(data.openingTime),
    closingTime: normalizeTime(data.closingTime),
    isPublic: data.isPublic ?? true,
    latitude: getCoordinates(data.latitude),
    longitude: getCoordinates(data.longitude),
    businessProfileImage: data.businessProfileImage || "",
    coverImage1: data.coverImage1 || "",
    coverImage2: data.coverImage2 || "",
    base_currency: data.base_currency || "",
    base_currency_locked: Boolean(data.base_currency_locked),
});

function FormField({
    label,
    value,
    onChange,
    placeholder,
    type = "text",
    required = false,
    disabled = false,
    icon: Icon,
}) {
    return (
        <div className="min-w-0">
            <label className="mb-2 block text-[13px] font-medium text-ink">
                {label}
                {required && <span className="ml-1 text-red-500">*</span>}
            </label>
            <div className="relative">
                {Icon && <Icon size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />}
                <input
                    type={type}
                    value={value ?? ""}
                    onChange={(event) => onChange?.(event.target.value)}
                    placeholder={placeholder}
                    required={required}
                    disabled={disabled}
                    className={`w-full rounded-xl border-0 bg-canvas px-4 py-3 text-sm text-ink outline-none ring-1 ring-inset ring-line/70 transition placeholder:text-faint focus:bg-surface focus:ring-2 focus:ring-accent/30 disabled:cursor-not-allowed disabled:opacity-60 ${Icon ? "pl-10" : ""}`}
                />
            </div>
        </div>
    );
}

function SectionHeading({ icon: Icon, title, description, action }) {
    return (
        <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
            <div className="flex min-w-0 items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
                    <Icon size={18} />
                </div>
                <div className="min-w-0">
                    <h2 className="text-[15px] font-semibold tracking-tight text-ink">{title}</h2>
                    {description && <p className="mt-1 max-w-2xl text-xs leading-relaxed text-muted sm:text-[13px]">{description}</p>}
                </div>
            </div>
            {action}
        </div>
    );
}


function ImageUploadCard({ field, imageUrl, selectedImage, disabled, onSelect, onRemove }) {
    const hasPendingChange = selectedImage !== undefined;
    const preview = hasPendingChange
        ? selectedImage?.preview || ""
        : imageUrl || "";

    const hasImage = Boolean(preview);

    return (
        <div className="min-w-0">
            <div className="mb-2.5">
                <p className="text-[13px] font-medium text-ink">{field.label}</p>
                <p className="mt-1 text-xs text-muted">{field.description}</p>
            </div>

            <div
                className={`relative overflow-hidden rounded-xl bg-canvas ring-1 ring-inset ring-line/60 ${field.aspect} ${field.maxWidth || "w-full"}`}
            >
                {hasImage ? (
                    <img
                        src={preview}
                        alt={field.label}
                        className="h-full w-full object-cover"
                    />
                ) : (
                    <div className="flex h-full flex-col items-center justify-center gap-2 px-4 text-center">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-accent-soft text-accent">
                            <ImagePlus size={19} />
                        </div>
                        <p className="text-xs font-medium text-muted">
                            No image uploaded
                        </p>
                    </div>
                )}

                {selectedImage?.file && (
                    <span className="absolute left-2 top-2 rounded-md bg-black/65 px-2 py-1 text-[10px] font-medium text-white">
                        New image
                    </span>
                )}
            </div>

            {!disabled && (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-accent-soft px-3 py-2 text-xs font-semibold text-accent transition hover:opacity-80">
                        <UploadCloud size={14} />
                        {hasImage ? "Replace" : "Upload image"}
                        <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(event) => onSelect(field.key, event)}
                        />
                    </label>

                    {hasImage && (
                        <button
                            type="button"
                            onClick={() => onRemove(field.key)}
                            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-medium text-red-600 transition hover:bg-red-500/5"
                        >
                            <Trash2 size={13} />
                            Remove
                        </button>
                    )}
                </div>
            )}
        </div>
    );
}


function BusinessProfile() {
    const [form, setForm] = useState(getInitialForm);
    const [originalForm, setOriginalForm] = useState(getInitialForm);
    const [imageChanges, setImageChanges] = useState({});
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const currencyOptions = useMemo(() => getCurrencyOptions(), []);

    useEffect(() => {
        return () => {
            Object.values(imageChanges).forEach((image) => {
                if (image?.preview) URL.revokeObjectURL(image.preview);
            });
        };
    }, [imageChanges]);

    useEffect(() => {
        let active = true;
        const fetchProfile = async () => {
            try {
                const response = await api.get("/pages/business-profile");
                const profile = mapProfileToForm(getProfileData(response));
                if (!active) return;
                setForm(profile);
                setOriginalForm(profile);
            } catch (err) {
                if (active) setError(getErrorMessage(err));
            } finally {
                if (active) setLoading(false);
            }
        };
        fetchProfile();
        return () => { active = false; };
    }, []);

    const updateField = (key, value) => setForm((previous) => ({ ...previous, [key]: value }));

    const clearImageChanges = () => {
        Object.values(imageChanges).forEach((image) => {
            if (image?.preview) URL.revokeObjectURL(image.preview);
        });
        setImageChanges({});
    };

    const startEditing = () => {
        setOriginalForm({ ...form });
        setError("");
        setSuccess("");
        setIsEditing(true);
    };

    const handleCancel = () => {
        clearImageChanges();
        setForm({ ...originalForm });
        setError("");
        setSuccess("");
        setIsEditing(false);
    };

    const handleImageSelect = (key, event) => {
        const file = event.target.files?.[0];
        event.target.value = "";
        if (!file) return;
        if (!file.type.startsWith("image/")) {
            setError("Please select a valid image file.");
            return;
        }
        if (file.size > 5 * 1024 * 1024) {
            setError("Image size must not exceed 5MB.");
            return;
        }
        setError("");
        setImageChanges((previous) => {
            const oldImage = previous[key];
            if (oldImage?.preview) URL.revokeObjectURL(oldImage.preview);
            return { ...previous, [key]: { file, preview: URL.createObjectURL(file) } };
        });
    };

    const handleImageRemove = (key) => {
        setImageChanges((previous) => {
            const oldImage = previous[key];
            if (oldImage?.preview) URL.revokeObjectURL(oldImage.preview);
            return { ...previous, [key]: null };
        });
        setError("");
    };

    const handleSave = async (event) => {
        event.preventDefault();
        if (saving) return;

        if (!form.businessName.trim() || !form.businessPhone.trim() || !form.businessEmail.trim() || !form.businessAddress.trim()) {
            setError("Please fill in all required business information.");
            return;
        }
        if (!/\S+@\S+\.\S+/.test(form.businessEmail.trim())) {
            setError("Please enter a valid business email address.");
            return;
        }
        if (!form.base_currency && !form.base_currency_locked) {
            setError("Please select your business base currency.");
            return;
        }
        if (form.latitude === null || form.longitude === null || !Number.isFinite(Number(form.latitude)) || !Number.isFinite(Number(form.longitude))) {
            setError("Please select your business address from the location suggestions so its coordinates can be retrieved.");
            return;
        }

        let openingTime;
        let closingTime;
        try {
            openingTime = toApiTime(form.openingTime);
            closingTime = toApiTime(form.closingTime);
        } catch (err) {
            setError(err.message || "Please check your business hours.");
            return;
        }

        setSaving(true);
        setError("");
        setSuccess("");
        try {
            const payload = new FormData();
            payload.append("businessName", form.businessName.trim());
            payload.append("businessAddress", form.businessAddress.trim());
            payload.append("businessEmail", form.businessEmail.trim());
            payload.append("businessPhone", form.businessPhone.trim());
            payload.append("openingTime", openingTime || "");
            payload.append("closingTime", closingTime || "");
            payload.append("isPublic", String(form.isPublic));
            payload.append("latitude", String(Number(form.latitude)));
            payload.append("longitude", String(Number(form.longitude)));
            if (!form.base_currency_locked) payload.append("base_currency", form.base_currency);

            IMAGE_FIELDS.forEach((field) => {
                const change = imageChanges[field.key];

                if (change === null) {
                    // Explicitly remove the existing image
                    payload.append(field.removeField, "true");
                } else if (change?.file instanceof File) {
                    // Upload or replace the image
                    payload.append(field.key, change.file, change.file.name);
                }
            });

            const response = await api.patch("/pages/business-profile", payload, {
                headers: { "Content-Type": "multipart/form-data" },
            });
            if (response.data?.success === false) {
                console.log("Business profile update error response:", response.data);
                throw new Error(response.data?.message || "Unable to update business profile.");
            }

            const responseData = getProfileData(response);
            let updatedData = responseData;
            try {
                const refreshedResponse = await api.get("/pages/business-profile");
                updatedData = getProfileData(refreshedResponse);
            } catch (refreshError) {
                console.error("Business profile refresh:", refreshError);
            }

            const updatedForm = mapProfileToForm({
                ...form,
                ...updatedData,
                openingTime: updatedData.openingTime ?? openingTime,
                closingTime: updatedData.closingTime ?? closingTime,
                base_currency: updatedData.base_currency ?? form.base_currency,
                base_currency_locked: updatedData.base_currency_locked ?? form.base_currency_locked,
            });
            clearImageChanges();
            setForm(updatedForm);
            setOriginalForm(updatedForm);
            setIsEditing(false);
            setSuccess("Business profile updated successfully.");
        } catch (err) {
            console.error("Business profile update:", err);
            setError(getErrorMessage(err));
        } finally {
            setSaving(false);
        }
    };

    const getImagePreview = (key) => {
        if (imageChanges[key] === null) return "";
        return imageChanges[key]?.preview || form[key] || "";
    };

    const coverOne = getImagePreview("coverImage1");
    const coverTwo = getImagePreview("coverImage2");
    const logoPreview = getImagePreview("businessProfileImage");
    const businessInitial = form.businessName?.trim()?.charAt(0)?.toUpperCase() || "B";

    if (loading) {
        return (
            <div className="min-h-dvh bg-canvas px-4 py-6 sm:px-6 lg:px-8">
                <div className="mx-auto max-w-7xl space-y-6">
                    <div className="h-14 animate-pulse rounded-2xl bg-surface-hover" />
                    <div className="h-56 animate-pulse rounded-2xl bg-surface-hover" />
                    <div className="h-96 animate-pulse rounded-2xl bg-surface-hover" />
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-dvh bg-surface ">
            <DashboardHeader showBackButton title="Business Profile" subtitle="Manage your business information" />
            <div className="mx-auto max-w-7xl">

                <div className="min-w-0 px-4 sm:px-6 lg:px-8">
                    <div className="mb-7 mt-7 flex  gap-4 justify-end">

                        {!isEditing ? (
                            <button type="button" onClick={startEditing} className="inline-flex items-center justify-center gap-2 self-start rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90">
                                <Pencil size={15} /> Edit profile
                            </button>
                        ) : (
                            <button type="button" onClick={handleCancel} disabled={saving} className="inline-flex items-center justify-center gap-2 self-start rounded-xl bg-surface px-4 py-2.5 text-sm font-medium text-ink transition hover:bg-surface-hover disabled:opacity-50">
                                <X size={15} /> Discard changes
                            </button>
                        )}
                    </div>

                    {error && (
                        <div role="alert" className="mb-5 flex items-start gap-3 rounded-xl bg-red-500/5 px-4 py-3.5 text-sm text-red-600">
                            <AlertCircle size={17} className="mt-0.5 shrink-0" />
                            <p className="min-w-0 flex-1">{error}</p>
                            <button type="button" onClick={() => setError("")} aria-label="Dismiss error"><X size={16} /></button>
                        </div>
                    )}
                    {success && (
                        <div role="status" className="mb-5 flex items-start gap-3 rounded-xl bg-green-500/5 px-4 py-3.5 text-sm text-green-600">
                            <CheckCircle2 size={17} className="mt-0.5 shrink-0" />
                            <p className="min-w-0 flex-1">{success}</p>
                            <button type="button" onClick={() => setSuccess("")} aria-label="Dismiss success message"><X size={16} /></button>
                        </div>
                    )}

                    <form onSubmit={handleSave} className="space-y-6">

                        <BusinessIdentityPreview
                            coverOne={coverOne}
                            coverTwo={coverTwo}
                            logoPreview={logoPreview}
                            form={form}
                            businessInitial={businessInitial}
                        />


                        {isEditing && <section className="rounded-2xl bg-surface p-5 sm:p-7">
                            <SectionHeading icon={ImagePlus} title="Business images" description="Add a recognisable logo and cover photos to help customers identify your business." />
                            <div className="grid gap-7 sm:grid-cols-[160px_minmax(0,1fr)] lg:grid-cols-[180px_minmax(0,1fr)]">
                                <ImageUploadCard field={IMAGE_FIELDS[0]} imageUrl={form.businessProfileImage} selectedImage={imageChanges.businessProfileImage} disabled={!isEditing || saving} onSelect={handleImageSelect} onRemove={handleImageRemove} />
                                <div className="grid min-w-0 gap-6 sm:grid-cols-2">
                                    {IMAGE_FIELDS.slice(1).map((field) => (
                                        <ImageUploadCard key={field.key} field={field} imageUrl={form[field.key]} selectedImage={imageChanges[field.key]} disabled={!isEditing || saving} onSelect={handleImageSelect} onRemove={handleImageRemove} />
                                    ))}
                                </div>
                            </div>
                            {isEditing && <p className="mt-6 border-t border-line/60 pt-4 text-xs leading-relaxed text-muted">JPG, PNG and WebP are supported. Each image must be 5MB or less. Your changes will be uploaded when you save.</p>}
                        </section>}

                        <section className="rounded-2xl bg-surface p-5 sm:p-7">
                            <SectionHeading icon={Building2} title="Business information" description="Your business identity and primary contact details." />
                            <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
                                <FormField label="Business name" value={form.businessName} onChange={(value) => updateField("businessName", value)} placeholder="Enter business name" required disabled={!isEditing || saving} />
                                <FormField label="Phone number" value={form.businessPhone} onChange={(value) => updateField("businessPhone", value)} placeholder="Enter business phone" icon={Phone} required disabled={!isEditing || saving} />
                                <FormField label="Email address" value={form.businessEmail} placeholder="Business email" icon={Mail} required disabled />
                            </div>
                            <div className="mt-5">
                                <LocationField
                                    label="Business address"
                                    value={form.businessAddress}
                                    required
                                    disabled={!isEditing || saving}
                                    onChange={({ address, latitude, longitude }) => {
                                        setForm((previous) => ({ ...previous, businessAddress: address, latitude, longitude }));
                                    }}
                                />
                            </div>
                        </section>

                        <section className="rounded-2xl bg-surface p-5 sm:p-7">
                            <SectionHeading icon={Clock3} title="Business hours" description="Set the hours customers should see on your business profile." />
                            <div className="grid max-w-2xl gap-5 sm:grid-cols-2">
                                <FormField label="Opening time" type="time" value={form.openingTime} onChange={(value) => updateField("openingTime", value)} disabled={!isEditing || saving} />
                                <FormField label="Closing time" type="time" value={form.closingTime} onChange={(value) => updateField("closingTime", value)} disabled={!isEditing || saving} />
                            </div>
                        </section>

                        <section className="rounded-2xl bg-surface p-5 sm:p-7">
                            <SectionHeading icon={Globe} title="Business settings" description="Control how your business appears and the currency used for your records." />
                            <div className="grid gap-7 lg:grid-cols-2">
                                <div className="max-w-xl">
                                    <label className="mb-2 block text-[13px] font-medium text-ink">Base currency</label>
                                    <select
                                        value={form.base_currency}
                                        onChange={(event) => updateField("base_currency", event.target.value)}
                                        disabled={!isEditing || saving || form.base_currency_locked}
                                        className="w-full rounded-xl border-0 bg-canvas px-4 py-3 text-sm text-ink outline-none ring-1 ring-inset ring-line/70 transition focus:ring-2 focus:ring-accent/30 disabled:cursor-not-allowed disabled:opacity-60"
                                    >
                                        <option value="">Select base currency</option>
                                        {form.base_currency && !currencyOptions.some((currency) => currency.value === form.base_currency) && <option value={form.base_currency}>{form.base_currency}</option>}
                                        {currencyOptions.map((currency) => <option key={currency.value} value={currency.value}>{currency.label}</option>)}
                                    </select>
                                    <p className="mt-2 text-xs leading-relaxed text-muted">
                                        {form.base_currency_locked ? "Your base currency is locked. Contact support to request a change." : "Your base currency can only be changed once. It will be locked after saving."}
                                    </p>
                                </div>
                                <div className="flex items-center justify-between gap-5 rounded-xl bg-canvas p-4 sm:p-5">
                                    <div className="flex min-w-0 items-start gap-3">
                                        <div className="mt-0.5 text-muted">{form.isPublic ? <Eye size={18} /> : <EyeOff size={18} />}</div>
                                        <div className="min-w-0">
                                            <p className="text-sm font-semibold text-ink">Online visibility</p>
                                            <p className="mt-1 text-xs leading-relaxed text-muted">Allow customers to discover your business online.</p>
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        role="switch"
                                        aria-label="Online visibility"
                                        aria-checked={form.isPublic}
                                        disabled={!isEditing || saving}
                                        onClick={() => updateField("isPublic", !form.isPublic)}
                                        className={`relative h-6 w-11 shrink-0 rounded-full transition disabled:cursor-not-allowed disabled:opacity-60 ${form.isPublic ? "bg-accent" : "bg-surface-hover"}`}
                                    >
                                        <span className={`absolute top-1 h-4 w-4 rounded-full bg-white transition ${form.isPublic ? "left-6" : "left-1"}`} />
                                    </button>
                                </div>
                            </div>
                        </section>

                        {isEditing && (
                            <div className="sticky bottom-3 z-10 flex flex-col-reverse gap-3 rounded-2xl bg-surface/95 p-3 shadow-lg shadow-black/5 backdrop-blur sm:flex-row sm:items-center sm:justify-between sm:px-5">
                                <p className="hidden text-xs text-muted sm:block">Review your changes before saving your profile.</p>
                                <div className="flex flex-col-reverse gap-2 sm:flex-row">
                                    <button type="button" onClick={handleCancel} disabled={saving} className="rounded-xl px-5 py-2.5 text-sm font-medium text-muted transition hover:bg-surface-hover hover:text-ink disabled:opacity-50">Cancel</button>
                                    <button type="submit" disabled={saving} className="inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60">
                                        {saving ? <><Loader2 size={16} className="animate-spin" /> Saving changes...</> : <><Save size={16} /> Save changes</>}
                                    </button>
                                </div>
                            </div>
                        )}
                    </form></div>
            </div>
        </div>
    );
}

export default BusinessProfile;
