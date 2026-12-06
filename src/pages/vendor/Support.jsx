
import React, { useState } from "react";
import {
    MessageCircle,
    MessageSquareWarning,
    Send,
    CheckCircle2,
    AlertCircle,
    LoaderCircle,
} from "lucide-react";
import api from "../../services/webApi";

const OPTIONS = {
    enquiry: "Make an Enquiry",
    complaint: "Make a Complaint",
};

export default function Support() {
    const [formType, setFormType] = useState("enquiry");
    const [loading, setLoading] = useState(false);
    const [feedback, setFeedback] = useState(null);

    const [formData, setFormData] = useState({
        subject: "",
        message: "",
    });

    const isEnquiry = formType === "enquiry";

    const handleChange = (key, value) => {
        setFormData((previous) => ({
            ...previous,
            [key]: value,
        }));

        if (feedback) setFeedback(null);
    };

    const handleTypeChange = (type) => {
        setFormType(type);
        setFeedback(null);
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (!formData.subject.trim()) {
            setFeedback({
                type: "error",
                message: "Please enter a subject.",
            });
            return;
        }

        if (!formData.message.trim()) {
            setFeedback({
                type: "error",
                message: "Please enter your message.",
            });
            return;
        }

        try {
            setLoading(true);
            setFeedback(null);

            const payload = {
                type: formType,
                subject: formData.subject.trim(),
                message: formData.message.trim(),
            };

            const response = await api.post("/pages/support", payload);
            const result = response?.data;

            if (result?.success === false) {
                throw new Error(
                    result?.message ||
                    result?.data?.message ||
                    "Unable to submit your message. Please try again."
                );
            }

            setFeedback({
                type: "success",
                message:
                    result?.message ||
                    result?.data?.message ||
                    "Your message has been sent successfully. We'll get back to you shortly.",
            });

            setFormData({
                subject: "",
                message: "",
            });
        } catch (error) {
            setFeedback({
                type: "error",
                message:
                    error?.response?.data?.message ||
                    error?.message ||
                    "Something went wrong. Please try again.",
            });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6 lg:px-8">
            <div className="mb-8">
                <div className="flex items-center gap-2 text-sm text-muted">
                    <span>Help & Support</span>
                    <span>/</span>
                    <span className="text-ink">Contact support</span>
                </div>

                <h1 className="mt-3 text-2xl font-semibold tracking-tight text-ink">
                    Support
                </h1>

                <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
                    Have a question or need assistance? Send a message to our
                    support team and we'll be happy to help.
                </p>
            </div>

            <div className="overflow-hidden rounded-xl border border-line bg-surface">
                <div className="border-b border-line px-5 py-5 sm:px-6">
                    <h2 className="text-sm font-semibold text-ink">
                        Contact our team
                    </h2>

                    <p className="mt-1 text-sm text-muted">
                        Select the type of message you want to send.
                    </p>

                    <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <button
                            type="button"
                            onClick={() => handleTypeChange("enquiry")}
                            className={`flex items-center gap-3 rounded-xl border p-4 text-left transition ${
                                isEnquiry
                                    ? "border-accent bg-accent-soft"
                                    : "border-line bg-canvas hover:bg-surface-hover"
                            }`}
                        >
                            <div
                                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
                                    isEnquiry
                                        ? "bg-accent text-white"
                                        : "bg-surface text-muted"
                                }`}
                            >
                                <MessageCircle size={19} />
                            </div>

                            <div>
                                <p className="text-sm font-semibold text-ink">
                                    Make an Enquiry
                                </p>
                                <p className="mt-1 text-xs text-muted">
                                    Ask a question or request clarification.
                                </p>
                            </div>
                        </button>

                        <button
                            type="button"
                            onClick={() => handleTypeChange("complaint")}
                            className={`flex items-center gap-3 rounded-xl border p-4 text-left transition ${
                                !isEnquiry
                                    ? "border-accent bg-accent-soft"
                                    : "border-line bg-canvas hover:bg-surface-hover"
                            }`}
                        >
                            <div
                                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
                                    !isEnquiry
                                        ? "bg-accent text-white"
                                        : "bg-surface text-muted"
                                }`}
                            >
                                <MessageSquareWarning size={19} />
                            </div>

                            <div>
                                <p className="text-sm font-semibold text-ink">
                                    Make a Complaint
                                </p>
                                <p className="mt-1 text-xs text-muted">
                                    Report an issue or share a concern.
                                </p>
                            </div>
                        </button>
                    </div>
                </div>

                <form onSubmit={handleSubmit} className="p-5 sm:p-6">
                    <div className="mb-6">
                        <p className="text-sm leading-6 text-muted">
                            {isEnquiry
                                ? "Have a question or need clarification? Send us your enquiry and our support team will respond as soon as possible."
                                : "Use this form to submit a complaint or concern. Please provide clear details so we can review and resolve the issue effectively."}
                        </p>
                    </div>

                    <div className="space-y-5">
                        <div>
                            <label
                                htmlFor="support-subject"
                                className="mb-2 block text-sm font-medium text-ink"
                            >
                                Subject
                            </label>

                            <input
                                id="support-subject"
                                type="text"
                                value={formData.subject}
                                onChange={(event) =>
                                    handleChange("subject", event.target.value)
                                }
                                placeholder="Enter subject..."
                                maxLength={150}
                                disabled={loading}
                                className="w-full rounded-lg border border-line bg-canvas px-4 py-3 text-sm text-ink outline-none transition placeholder:text-muted focus:border-accent focus:ring-2 focus:ring-accent/15 disabled:opacity-60"
                            />
                        </div>

                        <div>
                            <div className="mb-2 flex items-center justify-between gap-3">
                                <label
                                    htmlFor="support-message"
                                    className="block text-sm font-medium text-ink"
                                >
                                    {isEnquiry
                                        ? "Your Enquiry"
                                        : "Your Complaint"}
                                </label>

                                <span className="text-xs text-muted">
                                    {formData.message.length}/3000
                                </span>
                            </div>

                            <textarea
                                id="support-message"
                                value={formData.message}
                                onChange={(event) =>
                                    handleChange("message", event.target.value)
                                }
                                placeholder={
                                    isEnquiry
                                        ? "Type your enquiry here..."
                                        : "Describe your complaint..."
                                }
                                rows={7}
                                maxLength={3000}
                                disabled={loading}
                                className="w-full resize-y rounded-lg border border-line bg-canvas px-4 py-3 text-sm leading-6 text-ink outline-none transition placeholder:text-muted focus:border-accent focus:ring-2 focus:ring-accent/15 disabled:opacity-60"
                            />
                        </div>
                    </div>

                    {feedback && (
                        <div
                            role="alert"
                            className={`mt-5 flex items-start gap-3 rounded-lg border p-3 ${
                                feedback.type === "success"
                                    ? "border-emerald-500/20 bg-emerald-500/5"
                                    : "border-red-500/20 bg-red-500/5"
                            }`}
                        >
                            {feedback.type === "success" ? (
                                <CheckCircle2
                                    size={18}
                                    className="mt-0.5 shrink-0 text-emerald-600"
                                />
                            ) : (
                                <AlertCircle
                                    size={18}
                                    className="mt-0.5 shrink-0 text-red-500"
                                />
                            )}

                            <p
                                className={`text-sm leading-5 ${
                                    feedback.type === "success"
                                        ? "text-emerald-600"
                                        : "text-red-500"
                                }`}
                            >
                                {feedback.message}
                            </p>
                        </div>
                    )}

                    <div className="mt-6 flex justify-end">
                        <button
                            type="submit"
                            disabled={loading}
                            className="inline-flex min-w-36 items-center justify-center gap-2 rounded-lg bg-accent px-6 py-3 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {loading ? (
                                <>
                                    <LoaderCircle
                                        size={17}
                                        className="animate-spin"
                                    />
                                    Submitting...
                                </>
                            ) : (
                                <>
                                    <Send size={16} />
                                    Submit
                                </>
                            )}
                        </button>
                    </div>
                </form>
            </div>

            <div className="mt-5 rounded-xl border border-line bg-surface p-4">
                <div className="flex items-start gap-3">
                    <MessageCircle
                        size={19}
                        className="mt-0.5 shrink-0 text-accent"
                    />

                    <div>
                        <h3 className="text-sm font-semibold text-ink">
                            We're here to help
                        </h3>
                        <p className="mt-1 text-sm leading-6 text-muted">
                            Our support team will review your message and get
                            back to you as soon as possible.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
