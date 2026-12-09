
import { useState } from "react";
import {
    AlertCircle,
    ArrowRight,
    CheckCircle2,
    ChevronRight,
    CircleHelp,
    Clock3,
    Headset,
    LoaderCircle,
    MessageCircle,
    MessageSquareWarning,
    Send,
} from "lucide-react";
import api from "../../services/webApi";
import DashboardHeader from "../../components/vendor/dashboard/DashboardHeader";
import { Link } from "react-router-dom";

const MESSAGE_TYPES = {
    enquiry: {
        label: "Enquiry",
        description: "Questions and general assistance",
        heading: "What would you like to know?",
        placeholder: "Describe your question or the assistance you need...",
        icon: MessageCircle,
    },
    complaint: {
        label: "Complaint",
        description: "Report an issue or concern",
        heading: "Tell us what happened",
        placeholder: "Describe the issue, including any relevant details...",
        icon: MessageSquareWarning,
    },
};

const INITIAL_FORM = {
    subject: "",
    message: "",
};

export default function Support() {
    const [formType, setFormType] = useState("enquiry");
    const [formData, setFormData] = useState(INITIAL_FORM);
    const [loading, setLoading] = useState(false);
    const [feedback, setFeedback] = useState(null);

    const selectedType = MESSAGE_TYPES[formType];
    const MessageIcon = selectedType.icon;

    const handleChange = (key, value) => {
        setFormData((previous) => ({
            ...previous,
            [key]: value,
        }));

        if (feedback) setFeedback(null);
    };

    const handleTypeChange = (type) => {
        if (loading || type === formType) return;

        setFormType(type);
        setFeedback(null);
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (loading) return;

        const subject = formData.subject.trim();
        const message = formData.message.trim();

        if (!subject) {
            setFeedback({
                type: "error",
                message: "Please enter a subject for your message.",
            });
            return;
        }

        if (!message) {
            setFeedback({
                type: "error",
                message: "Please enter the details of your message.",
            });
            return;
        }

        try {
            setLoading(true);
            setFeedback(null);

            const response = await api.post("/pages/support", {
                type: formType,
                subject,
                message,
            });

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
                    "Your message has been submitted successfully. Our support team will get back to you.",
            });

            setFormData(INITIAL_FORM);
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
        <div className="min-h-screen bg-surface">
            <DashboardHeader showBackButton title={"How can we help?"}
                subtitle="Send us an enquiry or report a problem. Our support team is here to help you."
                actions={<Link to="/vendor/support/track" className="bg-accent hidden lg:block font-semibold text-xs p-3 rounded-full text-white">Track Enquiry/Complaint</Link>} />
            <div className=" px-4 py-6 sm:px-6 lg:px-8">
                {/* Page heading */}
                <div className="mb-4 flex items-center justify-end gap-4">

                    <Link to="/vendor/support/track" className="bg-accent font-semibold text-xs p-3 rounded-full text-white">Track Enquiry/Complaint</Link>

                </div>
                <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
                    {/* Main form */}
                    <section className="min-w-0 overflow-hidden rounded-xl bg-surface">
                        <div className="border-b border-line/70 px-5 py-5 sm:px-7">
                            <div>
                                <h2 className="text-sm font-semibold text-ink">
                                    Contact our team
                                </h2>
                                <p className="mt-1 text-xs leading-5 text-muted">
                                    Choose the reason for contacting us.
                                </p>
                            </div>
                            {/* Message type */}
                            <div className="mt-5 grid grid-cols-2 gap-3">
                                {Object.entries(MESSAGE_TYPES).map(([type, option]) => {
                                    const Icon = option.icon;
                                    const active = formType === type;
                                    return (
                                        <button
                                            key={type}
                                            type="button"
                                            onClick={() => handleTypeChange(type)}
                                            disabled={loading}
                                            aria-pressed={active}
                                            className={`group flex min-w-0 items-center gap-3 rounded-xl p-3.5 text-left ring-1 ring-inset transition sm:p-4 ${active
                                                ? "bg-accent-soft ring-accent/50"
                                                : "bg-canvas ring-line/70 hover:bg-surface-hover"
                                                } disabled:cursor-not-allowed disabled:opacity-60`}
                                        >
                                            <span
                                                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg transition ${active
                                                    ? "bg-accent text-white"
                                                    : "bg-surface text-muted group-hover:text-ink"
                                                    }`}
                                            >
                                                <Icon size={18} />
                                            </span>
                                            <span className="min-w-0 flex-1">
                                                <span className="block text-[13px] font-semibold text-ink">
                                                    {option.label}
                                                </span>
                                                <span className="mt-1 hidden text-[11px] leading-4 text-muted sm:block">
                                                    {option.description}
                                                </span>
                                            </span>
                                            {active && (
                                                <CheckCircle2
                                                    size={16}
                                                    className="shrink-0 text-accent"
                                                />
                                            )}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                        <form onSubmit={handleSubmit} className="px-5 py-6 sm:px-7">
                            <div className="mb-6 flex items-start gap-3">
                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent">
                                    <MessageIcon size={17} />
                                </div>
                                <div className="min-w-0">
                                    <h3 className="text-sm font-semibold text-ink">
                                        {selectedType.heading}
                                    </h3>
                                    <p className="mt-1 text-xs leading-5 text-muted">
                                        {formType === "enquiry"
                                            ? "Provide your question and any context that will help us assist you."
                                            : "Include as much detail as possible so we can investigate the issue."}
                                    </p>
                                </div>
                            </div>
                            <div className="space-y-5">
                                {/* Subject */}
                                <div>
                                    <label
                                        htmlFor="support-subject"
                                        className="mb-2 block text-xs font-semibold text-ink"
                                    >
                                        Subject
                                        <span className="ml-1 text-red-500">*</span>
                                    </label>
                                    <input
                                        id="support-subject"
                                        type="text"
                                        value={formData.subject}
                                        onChange={(event) =>
                                            handleChange("subject", event.target.value)
                                        }
                                        placeholder="Briefly describe your message"
                                        maxLength={150}
                                        disabled={loading}
                                        required
                                        className="w-full rounded-lg border-0 bg-canvas px-3.5 py-3 text-sm text-ink outline-none ring-1 ring-inset ring-line/70 transition placeholder:text-muted/70 focus:bg-surface focus:ring-2 focus:ring-accent/30 disabled:opacity-60"
                                    />
                                    <p className="mt-1.5 text-right text-[10px] tabular-nums text-muted">
                                        {formData.subject.length}/150
                                    </p>
                                </div>
                                {/* Message */}
                                <div>
                                    <div className="mb-2 flex items-center justify-between gap-3">
                                        <label
                                            htmlFor="support-message"
                                            className="block text-xs font-semibold text-ink"
                                        >
                                            Message
                                            <span className="ml-1 text-red-500">*</span>
                                        </label>
                                        <span className="text-[10px] tabular-nums text-muted">
                                            {formData.message.length}/3,000
                                        </span>
                                    </div>
                                    <textarea
                                        id="support-message"
                                        value={formData.message}
                                        onChange={(event) =>
                                            handleChange("message", event.target.value)
                                        }
                                        placeholder={selectedType.placeholder}
                                        rows={7}
                                        maxLength={3000}
                                        disabled={loading}
                                        required
                                        className="w-full resize-y rounded-lg border-0 bg-canvas px-3.5 py-3 text-sm leading-6 text-ink outline-none ring-1 ring-inset ring-line/70 transition placeholder:text-muted/70 focus:bg-surface focus:ring-2 focus:ring-accent/30 disabled:opacity-60"
                                    />
                                </div>
                            </div>
                            {/* Feedback */}
                            {feedback && (
                                <div
                                    role={feedback.type === "error" ? "alert" : "status"}
                                    className={`mt-5 flex items-start gap-3 rounded-lg px-3.5 py-3 ${feedback.type === "success"
                                        ? "bg-emerald-500/5 text-emerald-700"
                                        : "bg-red-500/5 text-red-600"
                                        }`}
                                >
                                    {feedback.type === "success" ? (
                                        <CheckCircle2 size={17} className="mt-0.5 shrink-0" />
                                    ) : (
                                        <AlertCircle size={17} className="mt-0.5 shrink-0" />
                                    )}
                                    <p className="text-xs leading-5">
                                        {feedback.message}
                                    </p>
                                </div>
                            )}
                            {/* Submit */}
                            <div className="mt-7 flex flex-col-reverse gap-3 border-t border-line/70 pt-5 sm:flex-row sm:items-center sm:justify-between">
                                <p className="text-[11px] leading-5 text-muted">
                                    Fields marked <span className="text-red-500">*</span> are required.
                                </p>
                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-accent px-5 py-3 text-xs font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    {loading ? (
                                        <>
                                            <LoaderCircle size={15} className="animate-spin" />
                                            Sending message...
                                        </>
                                    ) : (
                                        <>
                                            <Send size={15} />
                                            Submit message
                                            <ArrowRight size={14} />
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    </section>
                    {/* Support information */}
                    <aside className="space-y-4">
                        <div className="rounded-xl bg-surface p-5">
                            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent-soft text-accent">
                                <Headset size={19} />
                            </div>
                            <h3 className="mt-4 text-sm font-semibold text-ink">
                                We're here to help
                            </h3>
                            <p className="mt-2 text-xs leading-5 text-muted">
                                Whether you have a question or encounter an issue
                                using Insanjo, our team is ready to assist.
                            </p>
                            <div className="mt-5 flex items-center gap-2 border-t border-line/70 pt-4 text-xs text-muted">
                                <Clock3 size={15} className="shrink-0" />
                                <span>We'll respond as soon as possible.</span>
                            </div>
                        </div>
                        <div className="rounded-xl bg-accent-soft/60 p-5">
                            <div className="flex items-center gap-2 text-accent">
                                <CircleHelp size={17} />
                                <h3 className="text-xs font-semibold">
                                    Before you submit
                                </h3>
                            </div>
                            <p className="mt-2 text-xs leading-5 text-muted">
                                A clear subject and detailed description help us
                                understand your request and resolve it more
                                efficiently.
                            </p>
                        </div>
                    </aside>
                </div>
            </div>
        </div>
    );
}
