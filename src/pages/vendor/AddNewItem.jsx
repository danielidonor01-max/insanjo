
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Barcode,
  CalendarDays,
  CheckCircle2,
  ImagePlus,
  LoaderCircle,
  Package,
  Plus,
  Trash2,
  Upload,
  X,
} from "lucide-react";

import api from "../../services/webApi";
import DashboardHeader from "../../components/vendor/dashboard/DashboardHeader";

const INITIAL_FORM = {
  name: "",
  description: "",
  availableStock: "0",
  sellingPrice: "",
  purchasePrice: "",
  barcode: "",
  stockDate: new Date().toISOString().split("T")[0],
  expiryDate: "",
  lowStockThreshold: "5",
};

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

function Field({ label, hint, required, children }) {
  return (
    <label className="block min-w-0">
      <span className="mb-2 flex items-center gap-1 text-xs font-semibold text-ink">
        {label}
        {required && <span className="text-red-500">*</span>}
      </span>

      {children}

      {hint && (
        <span className="mt-1.5 block text-[11px] leading-5 text-muted">
          {hint}
        </span>
      )}
    </label>
  );
}

const inputClass =
  "h-11 w-full rounded-xl border border-line bg-canvas px-3.5 text-sm text-ink outline-none transition-colors placeholder:text-faint focus:border-primary";

const textareaClass =
  "min-h-28 w-full resize-y rounded-xl border border-line bg-canvas px-3.5 py-3 text-sm text-ink outline-none transition-colors placeholder:text-faint focus:border-primary";

function Section({ title, description, children }) {
  return (
    <section className="rounded-2xl  bg-canvas p-4 sm:p-6">
      <div className="mb-5">
        <h2 className="text-sm font-semibold text-ink">{title}</h2>
        {description && (
          <p className="mt-1 text-xs leading-5 text-muted">{description}</p>
        )}
      </div>

      {children}
    </section>
  );
}

export default function AddNewItem() {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const previewUrlRef = useRef("");

  const [form, setForm] = useState(INITIAL_FORM);
  const [image, setImage] = useState(null);
  const [imagePreview, setImagePreview] = useState("");

  const [currency, setCurrency] = useState("NGN");
  const [hasBarcode, setHasBarcode] = useState(false);
  const [hasExpiryDate, setHasExpiryDate] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    let mounted = true;

    const loadCurrency = async () => {
      try {
        const [profileResponse, businessResponse] = await Promise.allSettled([
          api.get("/pages/profile"),
          api.get("/pages/business-profile"),
        ]);

        if (!mounted) return;

        const profile =
          profileResponse.status === "fulfilled"
            ? unwrap(profileResponse.value)
            : {};

        const businessData =
          businessResponse.status === "fulfilled"
            ? unwrap(businessResponse.value)
            : {};

        const business = businessData?.businessProfile ?? businessData;

        setCurrency(
          business?.base_currency ||
          business?.baseCurrency ||
          profile?.base_currency ||
          profile?.baseCurrency ||
          "NGN"
        );
      } catch (err) {
        console.error("Unable to load business currency:", err);
      }
    };

    void loadCurrency();

    return () => {
      mounted = false;

      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, []);

  const updateField = (field, value) => {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const handleImageSelect = (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file.");
      event.target.value = "";
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setError("Image size must not exceed 10 MB.");
      event.target.value = "";
      return;
    }

    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
    }

    const preview = URL.createObjectURL(file);

    previewUrlRef.current = preview;
    setImage(file);
    setImagePreview(preview);
    setError("");
  };

  const removeImage = () => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = "";
    }

    setImage(null);
    setImagePreview("");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const validateForm = () => {
    if (!form.name.trim()) return "Enter a product name.";

    if (!form.purchasePrice || Number(form.purchasePrice) <= 0) {
      return "Enter a valid purchase price.";
    }

    if (!form.sellingPrice || Number(form.sellingPrice) <= 0) {
      return "Enter a valid selling price.";
    }

    if (Number(form.availableStock) < 0) {
      return "Available stock cannot be negative.";
    }

    if (Number(form.lowStockThreshold) < 0) {
      return "Low stock threshold cannot be negative.";
    }

    if (!form.stockDate) return "Select the stock date.";

    if (hasExpiryDate && !form.expiryDate) {
      return "Select the product expiry date.";
    }

    if (
      hasExpiryDate &&
      form.expiryDate &&
      form.expiryDate < form.stockDate
    ) {
      return "Expiry date cannot be earlier than stock date.";
    }

    return "";
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (loading) return;

    const validationError = validateForm();

    if (validationError) {
      setError(validationError);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const formData = new FormData();

      formData.append("name", form.name.trim());
      formData.append("description", form.description.trim());
      formData.append("available_stock", String(Number(form.availableStock)));
      formData.append("purchase_price", String(Number(form.purchasePrice)));
      formData.append("selling_price", String(Number(form.sellingPrice)));
      formData.append("stock_date", form.stockDate);
      formData.append("expiry_date", hasExpiryDate ? form.expiryDate : "");
      formData.append("barcode", hasBarcode ? form.barcode.trim() : "");
      formData.append(
        "low_stock_threshold",
        String(Number(form.lowStockThreshold))
      );

      if (image) {
        formData.append("productImage", image, image.name);
      }

      const response = await api.post("/products", formData);
      const data = unwrap(response);

      if (
        response?.data?.success === false ||
        data?.success === false
      ) {
        throw new Error(
          response?.data?.message ||
          data?.message ||
          "Unable to add this product."
        );
      }

      setSuccess(true);
      setForm(INITIAL_FORM);
      setHasBarcode(false);
      setHasExpiryDate(false);
      removeImage();
    } catch (err) {
      console.error("Add product error:", err);

      setError(
        err?.response?.data?.message ||
        err?.message ||
        "Something went wrong while adding this product."
      );
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <main className="mx-auto bg-surface flex min-h-[65vh] w-full max-w-2xl items-center justify-center px-4 py-12">
        <div className="w-full rounded-3xl border border-line bg-surface p-7 text-center sm:p-10">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-600">
            <CheckCircle2 size={32} />
          </div>

          <h1 className="mt-5 text-xl font-semibold text-ink">
            Product added successfully
          </h1>

          <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-muted">
            Your new product has been saved. You can view it in your inventory.
          </p>

          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => {
                setSuccess(false);
                setForm(INITIAL_FORM);
              }}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-line bg-surface px-5 text-sm font-semibold text-ink hover:bg-canvas"
            >
              <Plus size={16} />
              Add another item
            </button>

            <button
              type="button"
              onClick={() => navigate("/vendor/products")}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-store-primary px-5 text-sm font-semibold text-white hover:opacity-90"
            >
              View inventory
              <ArrowLeft size={15} className="rotate-180" />
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto bg-surface w-full min-w-0 space-y-6 pb-10 text-ink">
      <DashboardHeader showBackButton />

      <div className=" px-4 md:px-6 lg:px-8">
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

        <form onSubmit={handleSubmit} className="space-y-5">
          <Section
            title="Product information"
            description="Start with the basic details customers will use to identify this product."
          >
            <div className="grid gap-5 md:grid-cols-[190px_1fr]">
              <div>
                <p className="mb-2 text-xs font-semibold text-ink">
                  Product image
                </p>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="relative flex aspect-square w-full max-w-47.5 flex-col items-center justify-center overflow-hidden rounded-2xl border border-dashed border-line-strong bg-canvas text-muted transition-colors hover:border-primary"
                >
                  {imagePreview ? (
                    <img
                      src={imagePreview}
                      alt="Product preview"
                      className="absolute inset-0 h-full w-full object-cover"
                    />
                  ) : (
                    <>
                      <ImagePlus size={27} strokeWidth={1.5} />
                      <span className="mt-3 text-xs font-medium">
                        Upload image
                      </span>
                      <span className="mt-1 text-[10px] text-faint">
                        JPG, PNG or WebP
                      </span>
                    </>
                  )}
                </button>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageSelect}
                  className="hidden"
                />

                {image && (
                  <button
                    type="button"
                    onClick={removeImage}
                    className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-red-600"
                  >
                    <Trash2 size={13} />
                    Remove image
                  </button>
                )}

                <p className="mt-2 text-[10px] leading-4 text-muted">
                  Maximum image size: 10 MB.
                </p>
              </div>

              <div className="space-y-4">
                <Field label="Product name" required>
                  <input
                    className={inputClass}
                    placeholder="e.g. Samsung Galaxy A55"
                    value={form.name}
                    onChange={(event) => updateField("name", event.target.value)}
                    maxLength={120}
                  />
                </Field>

                <Field label="Description">
                  <textarea
                    className={textareaClass}
                    placeholder="Describe this product..."
                    value={form.description}
                    onChange={(event) =>
                      updateField("description", event.target.value)
                    }
                    maxLength={1000}
                  />
                </Field>
              </div>
            </div>
          </Section>

          <Section
            title="Pricing information"
            description={`Enter prices in your business's base currency (${currency}).`}
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={`Purchase price (${currency})`} required>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  className={inputClass}
                  placeholder="0.00"
                  value={form.purchasePrice}
                  onChange={(event) =>
                    updateField("purchasePrice", event.target.value)
                  }
                />
              </Field>

              <Field label={`Selling price (${currency})`} required>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  className={inputClass}
                  placeholder="0.00"
                  value={form.sellingPrice}
                  onChange={(event) =>
                    updateField("sellingPrice", event.target.value)
                  }
                />
              </Field>
            </div>
          </Section>

          <Section
            title="Stock information"
            description="Set the available quantity and the date this stock was recorded."
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Available stock" required>
                <input
                  type="number"
                  min="0"
                  step="1"
                  className={inputClass}
                  placeholder="0"
                  value={form.availableStock}
                  onChange={(event) =>
                    updateField("availableStock", event.target.value)
                  }
                />
              </Field>

              <Field
                label="Low stock threshold"
                hint="You'll be able to identify products that reach this quantity."
              >
                <input
                  type="number"
                  min="0"
                  step="1"
                  className={inputClass}
                  placeholder="5"
                  value={form.lowStockThreshold}
                  onChange={(event) =>
                    updateField("lowStockThreshold", event.target.value)
                  }
                />
              </Field>

              <Field label="Stock date" required>
                <div className="relative">
                  <CalendarDays
                    size={16}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-muted"
                  />
                  <input
                    type="date"
                    className={`${inputClass} pl-9`}
                    value={form.stockDate}
                    onChange={(event) =>
                      updateField("stockDate", event.target.value)
                    }
                  />
                </div>
              </Field>
            </div>
          </Section>

          <Section
            title="Additional information"
            description="Barcode and expiry date are optional."
          >
            <div className="space-y-5">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <p className="text-sm font-medium text-ink">
                    Does this product have a barcode?
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    Add the barcode for easier product identification.
                  </p>
                </div>

                <div className="flex rounded-full  p-1">
                  {[true, false].map((value) => (
                    <button
                      key={String(value)}
                      type="button"
                      onClick={() => {
                        setHasBarcode(value);
                        if (!value) updateField("barcode", "");
                      }}
                      className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors ${hasBarcode === value
                        ? "bg-store-primary text-white"
                        : "text-muted hover:text-ink"
                        }`}
                    >
                      {value ? "Yes" : "No"}
                    </button>
                  ))}
                </div>
              </div>

              {hasBarcode && (
                <Field label="Barcode">
                  <div className="relative">
                    <Barcode
                      size={17}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-muted"
                    />
                    <input
                      className={`${inputClass} pl-10`}
                      placeholder="Enter product barcode"
                      value={form.barcode}
                      onChange={(event) =>
                        updateField("barcode", event.target.value)
                      }
                    />
                  </div>
                </Field>
              )}

              <div className="border-t border-line" />

              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <p className="text-sm font-medium text-ink">
                    Does this product have an expiry date?
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    Enable this for products with an expiry date.
                  </p>
                </div>

                <div className="flex rounded-full bg-canvas p-1">
                  {[true, false].map((value) => (
                    <button
                      key={String(value)}
                      type="button"
                      onClick={() => {
                        setHasExpiryDate(value);
                        if (!value) updateField("expiryDate", "");
                      }}
                      className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors ${hasExpiryDate === value
                        ? "bg-store-primary text-white"
                        : "text-muted hover:text-ink"
                        }`}
                    >
                      {value ? "Yes" : "No"}
                    </button>
                  ))}
                </div>
              </div>

              {hasExpiryDate && (
                <Field label="Expiry date" required>
                  <div className="relative">
                    <CalendarDays
                      size={16}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-muted"
                    />
                    <input
                      type="date"
                      min={form.stockDate || undefined}
                      className={`${inputClass} pl-9`}
                      value={form.expiryDate}
                      onChange={(event) =>
                        updateField("expiryDate", event.target.value)
                      }
                    />
                  </div>
                </Field>
              )}
            </div>
          </Section>

          <div className="flex flex-col-reverse justify-end gap-3 border-t border-line pt-5 sm:flex-row">
            <Link
              to="/vendor/products"
              className="inline-flex h-11 items-center justify-center rounded-xl border border-line bg-surface px-5 text-sm font-semibold text-ink hover:bg-canvas"
            >
              Cancel
            </Link>

            <button
              type="submit"
              disabled={loading}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-store-primary px-6 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <>
                  <LoaderCircle size={17} className="animate-spin" />
                  Saving item...
                </>
              ) : (
                <>
                  <Upload size={16} />
                  Save item
                </>
              )}
            </button>
          </div>
        </form></div>
    </main>
  );
}
