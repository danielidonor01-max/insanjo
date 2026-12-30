
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { cn } from '../../utils/cn';

const YEAR = new Date().getFullYear();

/** Left-hand brand panel shared by split-screen auth pages. Hidden below lg. */
export default function AuthBrandPanel({
  heroImage,
  heroHeading,
  heroParagraph,
  trustItems = [],
}) {
  return (
    <aside className="sticky max-w-2xl top-0 hidden h-dvh p-3 lg:block">
      <div className="relative flex h-full flex-col overflow-hidden rounded-2xl bg-[rgba(0,0,20,0.96)]">

        {/* Background image */}
        <img
          src={heroImage}
          alt=""
          aria-hidden="true"
          draggable={false}
          className="absolute inset-x-0 bottom-0 h-[88%] w-full object-cover object-top mask-[linear-gradient(to_bottom,transparent_0%,rgba(0,0,0,0.6)_10%,black_26%)]"
        />

        {/* Gradient overlay */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[linear-gradient(to_top,rgba(0,0,20,0.98)_0%,rgba(0,0,20,0.78)_30%,rgba(0,0,20,0.18)_65%,transparent_100%)]"
        />

        {/* Back link */}
        <Link
          to="/"
          className="group absolute left-8 top-8 z-10 inline-flex items-center gap-1.5 rounded text-sm font-medium text-white/65 transition-colors duration-200 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
        >
          <ArrowLeft
            size={16}
            className="transition-transform duration-200 group-hover:-translate-x-0.5"
          />
          Back
        </Link>

        {/* Brand */}
        <img
          src="/insanjo-white.svg"
          alt="Insanjo"
          draggable={false}
          className="absolute right-8 top-8 z-10 h-7 w-auto"
        />

        {/* Content */}
        <div className="relative z-10 mt-auto px-8 pb-8 xl:px-10 xl:pb-10">

          <h2 className="max-w-[16ch] font-serif text-[32px] font-medium leading-[1.1] tracking-[-0.025em] text-white xl:text-[38px]">
            {heroHeading}
          </h2>

          <p className="mt-3 max-w-[40ch] text-[15px] leading-relaxed text-white/75">
            {heroParagraph}
          </p>

          {/* Trust indicators */}
          {trustItems.length > 0 && (
            <div className="mt-7 flex flex-wrap gap-x-6 gap-y-3">
              {trustItems.map(({ icon: Icon, text }) => (
                <div key={text} className="flex items-center gap-2">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/10">
                    <Icon size={13} className="text-white/90" />
                  </div>

                  <span className="text-xs font-medium text-white/65">
                    {text}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Footer */}
          <p className="mt-8 text-[11px] tracking-wide text-white/35">
            © {YEAR} Lechi-Tech. All rights reserved.
          </p>
        </div>
      </div>
    </aside>
  );
}
