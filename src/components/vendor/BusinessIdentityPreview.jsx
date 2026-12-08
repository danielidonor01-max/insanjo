
import { useEffect, useState } from "react";
import { Building2, Eye, EyeOff, MapPin } from "lucide-react";

export default function BusinessIdentityPreview({
    coverOne,
    coverTwo,
    logoPreview,
    form,
    businessInitial,
}) {
    const covers = [coverOne, coverTwo].filter(Boolean);
    const [activeCover, setActiveCover] = useState(0);

    useEffect(() => {
        if (covers.length < 2) {
            setActiveCover(0);
            return;
        }

        const interval = window.setInterval(() => {
            setActiveCover((current) => (current + 1) % covers.length);
        }, 5500);

        return () => window.clearInterval(interval);
    }, [covers.length]);

    useEffect(() => {
        if (activeCover >= covers.length) {
            setActiveCover(0);
        }
    }, [activeCover, covers.length]);

    const businessName = form.businessName?.trim() || "Your Business";
    const businessAddress = form.businessAddress?.trim();

    return (
        <section className="relative isolate h-[300px] overflow-hidden rounded-2xl bg-surface sm:h-[340px]">
            {/* Cover images */}
            {covers.length > 0 ? (
                covers.map((image, index) => (
                    <img
                        key={`${image}-${index}`}
                        src={image}
                        alt=""
                        aria-hidden="true"
                        className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ease-in-out ${
                            activeCover === index ? "opacity-100" : "opacity-0"
                        }`}
                    />
                ))
            ) : (
                <div className="absolute inset-0 bg-accent-soft" />
            )}

            {/* Image contrast */}
            <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-black/10 to-black/55" />

            {/* Glass identity panel */}
            <div className="absolute inset-x-3 bottom-3 z-10 sm:inset-x-5 sm:bottom-5">
                <div className="flex flex-col gap-4 rounded-xl border border-white/20 bg-black/35 p-4 shadow-sm backdrop-blur-xl sm:flex-row sm:items-center sm:gap-5 sm:p-5">
                    {/* Business avatar */}
                    <div className="flex h-[68px] w-[68px] shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/25 bg-white/15 text-xl font-semibold text-white sm:h-20 sm:w-20">
                        {logoPreview ? (
                            <img
                                src={logoPreview}
                                alt={`${businessName} logo`}
                                className="h-full w-full object-cover"
                            />
                        ) : (
                            <span>{businessInitial || <Building2 size={28} />}</span>
                        )}
                    </div>

                    {/* Business information */}
                    <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                            <h3 className="max-w-full truncate text-base font-semibold tracking-tight text-white sm:text-lg">
                                {businessName}
                            </h3>

                            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-2.5 py-1 text-[10px] font-medium text-white/90">
                                <span
                                    className={`h-1.5 w-1.5 rounded-full ${
                                        form.isPublic ? "bg-emerald-400" : "bg-white/50"
                                    }`}
                                />
                                {form.isPublic ? "Public profile" : "Private profile"}
                            </span>
                        </div>

                        <div className="mt-1.5 flex items-start gap-1.5 text-xs leading-relaxed text-white/75">
                            <MapPin size={14} className="mt-0.5 shrink-0" />
                            <span className="line-clamp-2">
                                {businessAddress || "Business address not added"}
                            </span>
                        </div>
                    </div>

                    {/* Visibility indicator */}
                    <div className="hidden shrink-0 items-center justify-center text-white/70 sm:flex">
                        {form.isPublic ? <Eye size={17} /> : <EyeOff size={17} />}
                    </div>
                </div>
            </div>

            {/* Cover navigation */}
            {covers.length > 1 && (
                <div className="absolute right-5 top-5 z-20 flex items-center gap-1.5 rounded-full border border-white/20 bg-black/25 px-2.5 py-2 backdrop-blur-md">
                    {covers.map((_, index) => (
                        <button
                            key={index}
                            type="button"
                            onClick={() => setActiveCover(index)}
                            aria-label={`Show cover image ${index + 1}`}
                            aria-current={activeCover === index}
                            className={`h-1.5 rounded-full transition-all duration-300 ${
                                activeCover === index
                                    ? "w-5 bg-white"
                                    : "w-1.5 bg-white/50 hover:bg-white/80"
                            }`}
                        />
                    ))}
                </div>
            )}
        </section>
    );
}
