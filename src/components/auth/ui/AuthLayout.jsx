import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { cn } from '../../../utils/cn';

const YEAR = new Date().getFullYear();

/** White Insanjo wordmark (the "o" is the C-swirl). */
export function Wordmark({ className }) {
  return (
    <Link
      to="/"
      aria-label="Insanjo home"
      className="inline-flex rounded focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-auth-primary"
    >
      <img src="/insanjo-white.svg" alt="Insanjo" className={cn('h-6 w-auto select-none', className)} draggable={false} />
    </Link>
  );
}

/** Photo panel shown beside the form on desktop. */
function BrandPanel({ image, headline, body }) {
  return (
    <aside className="sticky top-0 hidden h-dvh p-3 lg:block" aria-hidden="true">
      <div className="relative h-full overflow-hidden rounded-[14px] bg-[#071a3d]">
        {/* The photo starts lower and fades into navy at the top, so the
            subject's head isn't cropped and the wordmark sits on clear navy. */}
        <img
          src={image}
          alt=""
          className="absolute inset-x-0 bottom-0 h-[88%] w-full object-cover object-top [mask-image:linear-gradient(to_bottom,transparent_0%,rgba(0,0,0,0.6)_10%,black_26%)]"
          draggable={false}
        />
        <div className="absolute inset-0 bg-[linear-gradient(to_top,rgba(4,22,56,0.96)_0%,rgba(4,22,56,0.7)_30%,rgba(4,22,56,0.05)_58%,transparent_100%)]" />
        <img src="/insanjo-white.svg" alt="" className="absolute left-8 top-8 h-7 w-auto" />
        <div className="absolute inset-x-8 bottom-8 xl:inset-x-10 xl:bottom-10">
          <p className="max-w-[16ch] text-[32px] font-semibold leading-[1.1] tracking-[-0.025em] text-white xl:text-[38px]">
            {headline}
          </p>
          <p className="mt-3 max-w-[40ch] text-[15px] leading-relaxed text-white/75">{body}</p>
        </div>
      </div>
    </aside>
  );
}

/**
 * Page shell for every auth screen.
 *
 *  ≥1024px  split screen: brand photo panel (left) + form column (right)
 *  640–1023 top bar + form in a bordered card, centred
 *  <640     top bar + full-width form column
 *
 * `back` adds a "← label" link above the content; `aside` overrides the
 * brand panel's photo/copy.
 */
export default function AuthLayout({ children, back, aside, wide = false }) {
  const panel = {
    image: '/2.png',
    headline: 'Need it? Find it nearby.',
    body: 'Discover shops around you, see what’s in stock and pay — all in one place.',
    ...aside,
  };

  return (
    <div className="min-h-dvh bg-auth-bg text-auth-fg antialiased lg:grid lg:grid-cols-2 xl:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <BrandPanel {...panel} />

      <div className="flex min-h-dvh flex-col">
        <header className="flex h-16 shrink-0 items-center px-5 pt-[env(safe-area-inset-top)] sm:h-[72px] sm:px-8 lg:h-20 lg:px-12">
          <span className="lg:hidden">
            <Wordmark />
          </span>
        </header>

        <main className="flex flex-1 flex-col px-5 pb-8 sm:px-8 sm:pb-12 lg:px-12">
          <div
            className={cn(
              'mx-auto w-full sm:my-auto',
              wide ? 'max-w-[440px] sm:max-w-[520px]' : 'max-w-[400px] sm:max-w-[464px] lg:max-w-[400px]',
              // Tablet: the form sits in a card. Desktop/phone: open layout.
              'sm:rounded-auth-card sm:border sm:border-auth-line sm:bg-auth-panel sm:p-8',
              'lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0',
              wide && 'lg:max-w-[440px]',
            )}
          >
            {back && (
              <Link
                to={back.to}
                state={back.state}
                className="-ml-1 mb-6 inline-flex items-center gap-1.5 rounded px-1 py-0.5 text-[14px] font-medium text-auth-muted transition-colors hover:text-auth-fg focus-visible:outline-2 focus-visible:outline-auth-primary"
              >
                <ArrowLeft size={16} aria-hidden="true" />
                {back.label}
              </Link>
            )}
            {children}
          </div>
        </main>

        <footer className="flex shrink-0 flex-wrap items-center justify-between gap-x-6 gap-y-1 px-5 pb-[max(env(safe-area-inset-bottom),1.25rem)] text-[12.5px] text-auth-muted sm:px-8 lg:px-12">
          <span>© {YEAR} Insanjo</span>
          <Link to="/legal/terms-and-privacy" className="rounded hover:text-auth-fg focus-visible:outline-2 focus-visible:outline-auth-primary">
            Terms &amp; Privacy
          </Link>
        </footer>
      </div>
    </div>
  );
}
