
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { cn } from '../../../utils/cn';

const YEAR = new Date().getFullYear();

/** Insanjo wordmark */
export function Wordmark({ className }) {
  return (
    <Link
      to="/"
      aria-label="Insanjo home"
      className="inline-flex rounded focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
    >
      <img
        src="/insanjo-white.svg"
        alt="Insanjo"
        className={cn('h-6 w-auto select-none', className)}
        draggable={false}
      />
    </Link>
  );
}

/** Desktop brand panel */
function BrandPanel({ image, headline, body }) {
  return (
    <aside className="sticky top-0 hidden h-dvh p-3 lg:block">
      <div className="relative h-full overflow-hidden rounded-2xl bg-[rgba(0,0,20,0.96)]">
        <img
          src={image}
          alt=""
          className="absolute inset-x-0 bottom-0 h-[88%] w-full object-cover object-top mask-[linear-gradient(to_bottom,transparent_0%,rgba(0,0,0,0.6)_10%,black_26%)]"
          draggable={false}
        />

        <div className="absolute inset-0 bg-[linear-gradient(to_top,rgba(0,0,20,0.96)_0%,rgba(0,0,20,0.7)_30%,rgba(0,0,20,0.05)_58%,transparent_100%)]" />

        <img
          src="/insanjo-white.svg"
          alt=""
          className="absolute left-8 top-8 h-7 w-auto"
        />

        <div className="absolute inset-x-8 bottom-8 xl:inset-x-10 xl:bottom-10">
          <p className="max-w-[16ch] text-[32px] font-semibold leading-[1.1] tracking-[-0.025em] text-white xl:text-[38px]">
            {headline}
          </p>

          <p className="mt-3 max-w-[40ch] text-[15px] leading-relaxed text-white/75">
            {body}
          </p>
        </div>
      </div>
    </aside>
  );
}

export default function AuthLayout({
  children,
  back,
  aside,
  wide = false,
}) {
  const panel = {
    image: '/2.png',
    headline: 'Need it? Find it nearby.',
    body: 'Discover shops around you, see what’s in stock and pay — all in one place.',
    ...aside,
  };

  return (
    <div className="min-h-dvh bg-canvas text-ink antialiased transition-colors duration-300 lg:grid lg:grid-cols-2 xl:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">

      <BrandPanel {...panel} />

      <div className="flex min-h-dvh flex-col">

        {/* Header */}
        <header className="flex h-16 shrink-0 items-center px-5 pt-[env(safe-area-inset-top)] sm:h-[72px] sm:px-8 lg:h-20 lg:px-12">
          <span className="lg:hidden">
            <Link to="/" aria-label="Insanjo home">
              <img
                src="/insanjo.svg"
                alt="Insanjo"
                className="h-6 w-auto"
              />
            </Link>
          </span>
        </header>

        {/* Form */}
        <main className="flex flex-1 flex-col px-5 pb-8 sm:px-8 sm:pb-12 lg:px-12">
          <div
            className={cn(
              'mx-auto w-full sm:my-auto',
              wide
                ? 'max-w-[440px] sm:max-w-[520px]'
                : 'max-w-[400px] sm:max-w-[464px] lg:max-w-[400px]',
              'rounded-auth-card border border-line bg-surface p-6 shadow-sm sm:p-8',
              'lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none',
              wide && 'lg:max-w-[440px]',
            )}
          >

            {back && (
              <Link
                to={back.to}
                state={back.state}
                className="-ml-1 mb-6 inline-flex items-center gap-1.5 rounded px-1 py-0.5 text-sm font-medium text-muted transition-colors hover:text-accent focus-visible:outline-2 focus-visible:outline-accent"
              >
                <ArrowLeft size={16} aria-hidden="true" />
                {back.label}
              </Link>
            )}

            {children}
          </div>
        </main>

        {/* Footer */}
        <footer className="flex shrink-0 flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 pb-[max(env(safe-area-inset-bottom),1.25rem)] text-xs text-muted sm:px-8 lg:px-12">
          <span>© {YEAR} Insanjo</span>

          <Link
            to="/legal/terms-and-privacy"
            className="rounded transition-colors hover:text-accent focus-visible:outline-2 focus-visible:outline-accent"
          >
            Terms &amp; Privacy
          </Link>
        </footer>

      </div>
    </div>
  );
}
