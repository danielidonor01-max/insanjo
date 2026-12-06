
import { useEffect, useMemo, useState } from "react";
import LocationField from "../../components/LocationField";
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
    if (value === null || value === undefined || value === "") {
        return "";
    }

    if (value instanceof Date && !Number.isNaN(value.getTime())) {
        return `${String(value.getHours()).padStart(2, "0")}:${String(
            value.getMinutes(),
        ).padStart(2, "0")}`;
    }

    const time = String(value).trim();
    const isoMatch = time.match(/T(\d{1,2}:\d{2}(?::\d{2})?)/);
    const timeValue = isoMatch ? isoMatch[1] : time;

    const twentyFourHour = timeValue.match(
        /^(\d{1,2}):(\d{2})(?::\d{2}(?:\.\d+)?)?$/,
    );

    if (twentyFourHour) {
        const hours = Number(twentyFourHour[1]);
        const minutes = Number(twentyFourHour[2]);

        if (hours > 23 || minutes > 59) return "";

        return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(
            2,
            "0",
        )}`;
    }

    const twelveHour = timeValue.match(
        /^(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM)$/i,
    );

    if (twelveHour) {
        let hours = Number(twelveHour[1]);
        const minutes = Number(twelveHour[2]);
        const period = twelveHour[3].toUpperCase();

        if (hours < 1 || hours > 12 || minutes > 59) return "";

        if (period === "PM" && hours !== 12) hours += 12;
        if (period === "AM" && hours === 12) hours = 0;

        return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(
            2,
            "0",
        )}`;
    }

    return "";
};

const toApiTime = (value) => {
    if (!value) return null;

    const normalized = normalizeTime(value);

    if (!normalized) {
        throw new Error(`Invalid time format: ${value}`);
    }

    return `${normalized}`;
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
        if (typeof Intl.supportedValuesOf !== "function") {
            return fallbackCurrencies;
        }

        const currencies = Intl.supportedValuesOf("currency");
        const names = new Intl.DisplayNames(["en"], {
            type: "currency",
        });

        return currencies
            .map((code) => ({
                value: code,
                label: `${code} — ${names.of(code) || code}`,
            }))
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
    error?.response?.data?.message ||
    error?.message ||
    "Something went wrong. Please try again.";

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
        <div>
            <label className="mb-2 block text-sm font-medium text-ink">
                {label}
                {required && <span className="ml-1 text-red-500">*</span>}
            </label>

            <div className="relative">
                {Icon && (
                    <Icon
                        size={17}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-muted"
                    />
                )}

                <input
                    type={type}
                    value={value ?? ""}
                    onChange={(event) => onChange?.(event.target.value)}
                    placeholder={placeholder}
                    required={required}
                    disabled={disabled}
                    className={`w-full rounded-lg border border-line bg-canvas px-4 py-3 text-sm text-ink outline-none transition placeholder:text-faint focus:border-accent focus:ring-2 focus:ring-accent/10 disabled:cursor-not-allowed disabled:opacity-60 ${
                        Icon ? "pl-10" : ""
                    }`}
                />
            </div>
        </div>
    );
}

function SectionHeading({ icon: Icon, title, description }) {
    return (
        <div className="mb-5 flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent">
                <Icon size={19} />
            </div>

            <div>
                <h2 className="font-semibold text-ink">{title}</h2>
                {description && (
                    <p className="mt-1 text-sm text-muted">{description}</p>
                )}
            </div>
        </div>
    );
}

function ImageUploadCard({
    field,
    imageUrl,
    selectedImage,
    disabled,
    onSelect,
    onRemove,
}) {
    const preview = selectedImage
        ? selectedImage.preview
        : imageUrl || "";

    const hasImage = Boolean(preview);

    return (
        <div className="min-w-0">
            <div className="mb-2">
                <p className="text-sm font-medium text-ink">
                    {field.label}
                </p>
                <p className="mt-1 text-xs text-muted">
                    {field.description}
                </p>
            </div>

            <div
                className={`relative overflow-hidden rounded-xl border border-line bg-canvas ${
                    field.aspect
                } ${field.maxWidth || "w-full"}`}
            >
                {hasImage ? (
                    <img
                        src={preview}
                        alt={field.label}
                        className="h-full w-full object-cover"
                    />
                ) : (
                    <div className="flex h-full flex-col items-center justify-center gap-2 px-4 text-center">
                        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-accent-soft text-accent">
                            <ImagePlus size={21} />
                        </div>

                        <p className="text-xs font-medium text-muted">
                            No image selected
                        </p>
                    </div>
                )}

                {selectedImage && (
                    <span className="absolute left-2 top-2 rounded-md bg-black/65 px-2 py-1 text-[10px] font-medium text-white">
                        New image
                    </span>
                )}

                {!hasImage && disabled && (
                    <div className="absolute inset-0 bg-canvas/30" />
                )}
            </div>

            {!disabled && (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-line bg-surface px-3 py-2 text-xs font-medium text-ink transition hover:bg-surface-hover">
                        <UploadCloud size={15} />
                        {hasImage ? "Replace image" : "Upload image"}

                        <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(event) => {
                                onSelect(field.key, event);
                            }}
                        />
                    </label>

                    {hasImage && (
                        <button
                            type="button"
                            onClick={() => onRemove(field.key)}
                            className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-red-600 transition hover:bg-red-500/5"
                        >
                            <Trash2 size={14} />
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

    // Release temporary preview URLs when the component unmounts.
    useEffect(() => {
        return () => {
            Object.values(imageChanges).forEach((image) => {
                if (image?.preview) {
                    URL.revokeObjectURL(image.preview);
                }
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

        return () => {
            active = false;
        };
    }, []);

    const updateField = (key, value) => {
        setForm((prev) => ({
            ...prev,
            [key]: value,
        }));
    };

    const clearImageChanges = () => {
        Object.values(imageChanges).forEach((image) => {
            if (image?.preview) {
                URL.revokeObjectURL(image.preview);
            }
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

        // Allow selecting the same file again later.
        event.target.value = "";

        if (!file) return;

        if (!file.type.startsWith("image/")) {
            setError("Please select a valid image file.");
            return;
        }

        const maxSize = 5 * 1024 * 1024;

        if (file.size > maxSize) {
            setError("Image size must not exceed 5MB.");
            return;
        }

        setError("");

        setImageChanges((previous) => {
            const oldImage = previous[key];

            if (oldImage?.preview) {
                URL.revokeObjectURL(oldImage.preview);
            }

            return {
                ...previous,
                [key]: {
                    file,
                    preview: URL.createObjectURL(file),
                },
            };
        });
    };

    const handleImageRemove = (key) => {
        setImageChanges((previous) => {
            const oldImage = previous[key];

            if (oldImage?.preview) {
                URL.revokeObjectURL(oldImage.preview);
            }

            return {
                ...previous,
                [key]: null,
            };
        });

        setError("");
    };

    const handleSave = async (event) => {
        event.preventDefault();

        if (saving) return;

        if (
            !form.businessName.trim() ||
            !form.businessPhone.trim() ||
            !form.businessEmail.trim() ||
            !form.businessAddress.trim()
        ) {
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

        if (
            form.latitude === null ||
            form.longitude === null ||
            !Number.isFinite(Number(form.latitude)) ||
            !Number.isFinite(Number(form.longitude))
        ) {
            setError(
                "Please select your business address from the location suggestions so its coordinates can be retrieved.",
            );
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

            // Business profile information.
            payload.append("businessName", form.businessName.trim());
            payload.append("businessAddress", form.businessAddress.trim());
            payload.append("businessEmail", form.businessEmail.trim());
            payload.append("businessPhone", form.businessPhone.trim());
            payload.append("openingTime", openingTime || "");
            payload.append("closingTime", closingTime || "");
            payload.append("isPublic", String(form.isPublic));
            payload.append("latitude", String(Number(form.latitude)));
            payload.append("longitude", String(Number(form.longitude)));

            if (!form.base_currency_locked) {
                payload.append("base_currency", form.base_currency);
            }

            // Business image uploads and removal flags.
            IMAGE_FIELDS.forEach((field) => {
                const change = imageChanges[field.key];

                if (change?.file) {
                    payload.append(
                        field.key,
                        change.file,
                        change.file.name,
                    );
                } else if (change === null) {
                    payload.append(field.removeField, "true");
                }
            });

            const response = await api.patch(
                "/pages/business-profile",
                payload,
                {
                    headers: {
                        "Content-Type": "multipart/form-data",
                    },
                },
            );

            if (response.data?.success === false) {
                throw new Error(
                    response.data?.message ||
                        "Unable to update business profile.",
                );
            }

            const responseData = getProfileData(response);

            // Fetch the saved profile again so the UI receives the
            // final image URLs generated by the server.
            let updatedData = responseData;

            try {
                const refreshedResponse = await api.get(
                    "/pages/business-profile",
                );

                updatedData = getProfileData(refreshedResponse);
            } catch (refreshError) {
                console.error(
                    "Business profile refresh:",
                    refreshError,
                );
            }

            const updatedForm = mapProfileToForm({
                ...form,
                ...updatedData,
                openingTime:
                    updatedData.openingTime ?? openingTime,
                closingTime:
                    updatedData.closingTime ?? closingTime,
                base_currency:
                    updatedData.base_currency ??
                    form.base_currency,
                base_currency_locked:
                    updatedData.base_currency_locked ??
                    form.base_currency_locked,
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

    if (loading) {
        return (
            <div className="min-h-screen bg-canvas px-4 py-8 sm:px-6 lg:px-8">
                <div className="mx-auto max-w-5xl animate-pulse space-y-5">
                    <div className="h-8 w-56 rounded-lg bg-surface-hover" />
                    <div className="h-44 rounded-xl bg-surface-hover" />
                    <div className="h-72 rounded-xl bg-surface-hover" />
                    <div className="h-56 rounded-xl bg-surface-hover" />
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-canvas px-4 py-6 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-5xl">
                {/* Page heading */}
                <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <div className="mb-2 flex items-center gap-2 text-sm text-muted">
                            <span>Settings</span>
                            <span>/</span>
                            <span className="text-ink">
                                Business Profile
                            </span>
                        </div>

                        <h1 className="text-2xl font-semibold tracking-tight text-ink">
                            Business Profile
                        </h1>

                        <p className="mt-1 text-sm text-muted">
                            Manage your business information and online
                            visibility.
                        </p>
                    </div>

                    {!isEditing ? (
                        <button
                            type="button"
                            onClick={startEditing}
                            className="inline-flex items-center justify-center gap-2 self-start rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
                        >
                            <Pencil size={16} />
                            Edit Profile
                        </button>
                    ) : (
                        <button
                            type="button"
                            onClick={handleCancel}
                            disabled={saving}
                            className="inline-flex items-center justify-center gap-2 self-start rounded-lg border border-line bg-surface px-4 py-2.5 text-sm font-medium text-ink transition hover:bg-surface-hover disabled:opacity-50"
                        >
                            <X size={16} />
                            Cancel Editing
                        </button>
                    )}
                </div>

                {/* Feedback */}
                {error && (
                    <div className="mb-5 flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/5 p-4 text-sm text-red-600">
                        <AlertCircle
                            size={18}
                            className="mt-0.5 shrink-0"
                        />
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

                {success && (
                    <div className="mb-5 flex items-start gap-3 rounded-xl border border-green-500/20 bg-green-500/5 p-4 text-sm text-green-600">
                        <CheckCircle2
                            size={18}
                            className="mt-0.5 shrink-0"
                        />
                        <p>{success}</p>

                        <button
                            type="button"
                            onClick={() => setSuccess("")}
                            className="ml-auto shrink-0"
                            aria-label="Dismiss success message"
                        >
                            <X size={17} />
                        </button>
                    </div>
                )}

                <form onSubmit={handleSave} className="space-y-5">
                    {/* Business image management */}
                    <section className="overflow-hidden rounded-xl border border-line bg-surface p-5 sm:p-6">
                        <SectionHeading
                            icon={ImagePlus}
                            title="Business Images"
                            description="Manage the logo and cover images customers see when discovering your business."
                        />

                        <div className="grid gap-6 sm:grid-cols-2">
                            {IMAGE_FIELDS.map((field) => (
                                <ImageUploadCard
                                    key={field.key}
                                    field={field}
                                    imageUrl={form[field.key]}
                                    selectedImage={imageChanges[field.key]}
                                    disabled={!isEditing || saving}
                                    onSelect={handleImageSelect}
                                    onRemove={handleImageRemove}
                                />
                            ))}
                        </div>

                        {isEditing && (
                            <p className="mt-5 border-t border-line pt-4 text-xs leading-relaxed text-muted">
                                Supported formats include JPG, PNG and WebP.
                                Maximum file size: 5MB per image. Changes are
                                uploaded when you save your profile.
                            </p>
                        )}
                    </section>

                    {/* Business preview */}
                    <section className="mb-5 overflow-hidden rounded-xl border border-line bg-surface">
                        <div className="relative h-40 bg-accent-soft sm:h-52">
                            {form.coverImage1 || form.coverImage2 ||
                            imageChanges.coverImage1 ||
                            imageChanges.coverImage2 ? (
                                <div className="grid h-full grid-cols-2">
                                    {(imageChanges.coverImage1 === null
                                        ? ""
                                        : imageChanges.coverImage1?.preview ||
                                          form.coverImage1) && (
                                        <img
                                            src={
                                                imageChanges.coverImage1?.preview ||
                                                form.coverImage1
                                            }
                                            alt="Business cover image 1"
                                            className="h-full w-full object-cover"
                                        />
                                    )}

                                    {(imageChanges.coverImage2 === null
                                        ? ""
                                        : imageChanges.coverImage2?.preview ||
                                          form.coverImage2) && (
                                        <img
                                            src={
                                                imageChanges.coverImage2?.preview ||
                                                form.coverImage2
                                            }
                                            alt="Business cover image 2"
                                            className="h-full w-full object-cover"
                                        />
                                    )}
                                </div>
                            ) : (
                                <div className="flex h-full items-center justify-center text-accent/50">
                                    <Building2
                                        size={54}
                                        strokeWidth={1.2}
                                    />
                                </div>
                            )}

                            <div className="absolute inset-0 bg-linear-to-t from-black/30 to-transparent" />
                        </div>

                        <div className="relative px-5 pb-5">
                            <div className="-mt-12 flex flex-wrap items-end gap-4">
                                <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-4 border-surface bg-accent-soft text-2xl font-semibold text-accent">
                                    {imageChanges.businessProfileImage ===
                                    null ? (
                                        form.businessName
                                            ?.trim()
                                            ?.charAt(0)
                                            ?.toUpperCase() || "B"
                                    ) : imageChanges.businessProfileImage
                                          ?.preview || form.businessProfileImage ? (
                                        <img
                                            src={
                                                imageChanges.businessProfileImage
                                                    ?.preview ||
                                                form.businessProfileImage
                                            }
                                            alt={
                                                form.businessName || "Business"
                                            }
                                            className="h-full w-full object-cover"
                                        />
                                    ) : (
                                        form.businessName
                                            ?.trim()
                                            ?.charAt(0)
                                            ?.toUpperCase() || "B"
                                    )}
                                </div>

                                <div className="min-w-0 flex-1 pb-1">
                                    <h2 className="truncate text-lg font-semibold text-ink">
                                        {form.businessName || "Your Business"}
                                    </h2>

                                    <p className="mt-1 text-sm text-muted">
                                        {form.businessAddress ||
                                            "Business address not added"}
                                    </p>
                                </div>

                                <div className="pb-1">
                                    <span
                                        className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium ${
                                            form.isPublic
                                                ? "bg-green-500/10 text-green-600"
                                                : "bg-surface-hover text-muted"
                                        }`}
                                    >
                                        {form.isPublic ? (
                                            <Eye size={14} />
                                        ) : (
                                            <EyeOff size={14} />
                                        )}

                                        {form.isPublic
                                            ? "Visible online"
                                            : "Hidden online"}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Business information */}
                    <section className="rounded-xl border border-line bg-surface p-5 sm:p-6">
                        <SectionHeading
                            icon={Building2}
                            title="Business Information"
                            description="Your primary business contact and identification details."
                        />

                        <div className="grid gap-5 sm:grid-cols-2">
                            <FormField
                                label="Business Name"
                                value={form.businessName}
                                onChange={(value) =>
                                    updateField("businessName", value)
                                }
                                placeholder="Enter business name"
                                required
                                disabled={!isEditing}
                            />

                            <FormField
                                label="Phone Number"
                                value={form.businessPhone}
                                onChange={(value) =>
                                    updateField("businessPhone", value)
                                }
                                placeholder="Enter business phone"
                                icon={Phone}
                                required
                                disabled={!isEditing}
                            />

                            <FormField
                                label="Email Address"
                                value={form.businessEmail}
                                placeholder="Business email"
                                icon={Mail}
                                required
                                disabled
                            />
                        </div>

                        <div className="mt-5">
                            <LocationField
                                label="Business Address"
                                value={form.businessAddress}
                                required
                                disabled={!isEditing}
                                onChange={({
                                    address,
                                    latitude,
                                    longitude,
                                }) => {
                                    setForm((prev) => ({
                                        ...prev,
                                        businessAddress: address,
                                        latitude,
                                        longitude,
                                    }));
                                }}
                            />
                        </div>
                    </section>

                    {/* Business hours */}
                    <section className="rounded-xl border border-line bg-surface p-5 sm:p-6">
                        <SectionHeading
                            icon={Clock3}
                            title="Business Hours"
                            description="Set the opening and closing times customers should see."
                        />

                        <div className="grid gap-5 sm:grid-cols-2">
                            <FormField
                                label="Opening Time"
                                type="time"
                                value={form.openingTime}
                                onChange={(value) =>
                                    updateField("openingTime", value)
                                }
                                disabled={!isEditing}
                            />

                            <FormField
                                label="Closing Time"
                                type="time"
                                value={form.closingTime}
                                onChange={(value) =>
                                    updateField("closingTime", value)
                                }
                                disabled={!isEditing}
                            />
                        </div>
                    </section>

                    {/* Business settings */}
                    <section className="rounded-xl border border-line bg-surface p-5 sm:p-6">
                        <SectionHeading
                            icon={Globe}
                            title="Business Settings"
                            description="Manage your base currency and public business visibility."
                        />

                        <div className="max-w-xl">
                            <label className="mb-2 block text-sm font-medium text-ink">
                                Base Currency
                            </label>

                            <select
                                value={form.base_currency}
                                onChange={(event) =>
                                    updateField(
                                        "base_currency",
                                        event.target.value,
                                    )
                                }
                                disabled={
                                    !isEditing || form.base_currency_locked
                                }
                                className="w-full rounded-lg border border-line bg-canvas px-4 py-3 text-sm text-ink outline-none transition focus:border-accent disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                <option value="">
                                    Select base currency
                                </option>

                                {form.base_currency &&
                                    !currencyOptions.some(
                                        (currency) =>
                                            currency.value ===
                                            form.base_currency,
                                    ) && (
                                        <option value={form.base_currency}>
                                            {form.base_currency}
                                        </option>
                                    )}

                                {currencyOptions.map((currency) => (
                                    <option
                                        key={currency.value}
                                        value={currency.value}
                                    >
                                        {currency.label}
                                    </option>
                                ))}
                            </select>

                            {form.base_currency_locked ? (
                                <p className="mt-2 text-xs text-muted">
                                    Your base currency is locked. Contact
                                    support to request a change.
                                </p>
                            ) : (
                                <p className="mt-2 text-xs text-muted">
                                    You can change your base currency only
                                    once. After saving, it will be locked.
                                </p>
                            )}
                        </div>

                        <div className="mt-6 flex items-center justify-between gap-4 rounded-lg border border-line bg-canvas p-4">
                            <div className="flex items-start gap-3">
                                <div className="mt-0.5 text-muted">
                                    {form.isPublic ? (
                                        <Eye size={19} />
                                    ) : (
                                        <EyeOff size={19} />
                                    )}
                                </div>

                                <div>
                                    <p className="text-sm font-medium text-ink">
                                        Online Visibility
                                    </p>

                                    <p className="mt-1 text-xs leading-relaxed text-muted">
                                        Allow customers to discover your
                                        business online.
                                    </p>
                                </div>
                            </div>

                            <button
                                type="button"
                                role="switch"
                                aria-checked={form.isPublic}
                                disabled={!isEditing}
                                onClick={() =>
                                    updateField("isPublic", !form.isPublic)
                                }
                                className={`relative h-6 w-11 shrink-0 rounded-full transition disabled:cursor-not-allowed disabled:opacity-60 ${
                                    form.isPublic
                                        ? "bg-accent"
                                        : "bg-surface-hover"
                                }`}
                            >
                                <span
                                    className={`absolute top-1 h-4 w-4 rounded-full bg-white transition ${
                                        form.isPublic ? "left-6" : "left-1"
                                    }`}
                                />
                            </button>
                        </div>
                    </section>

                    {/* Save actions */}
                    {isEditing && (
                        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                            <button
                                type="button"
                                onClick={handleCancel}
                                disabled={saving}
                                className="rounded-lg border border-line bg-surface px-5 py-3 text-sm font-medium text-ink transition hover:bg-surface-hover disabled:opacity-50"
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                disabled={saving}
                                className="inline-flex items-center justify-center gap-2 rounded-lg bg-accent px-6 py-3 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                {saving ? (
                                    <>
                                        <Loader2
                                            size={17}
                                            className="animate-spin"
                                        />
                                        Saving Changes...
                                    </>
                                ) : (
                                    <>
                                        <Save size={17} />
                                        Save Changes
                                    </>
                                )}
                            </button>
                        </div>
                    )}
                </form>
            </div>
        </div>
    );
}

export default BusinessProfile;
