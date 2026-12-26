
import { ArrowRight, Download } from 'lucide-react';
import { motion, useScroll, useTransform, useReducedMotion } from 'framer-motion';
import ProductPreview from './ProductPreview';
import Counter from '../Counter';
import { useAuth } from '../../hooks/useAuth';

const PLAY_STORE_URL =
  'https://play.google.com/store/apps/details?id=com.lechi.insanjo';

const STATS = [
  { value: 2, suffix: '', label: 'User types', sub: 'Vendors & Customers' },
  { value: 5, suffix: '+', label: 'Core business modules', sub: 'In one place' },
  { value: 1, suffix: '', label: 'Platform to run it all', sub: 'No patchwork tools' },
];

export default function Hero() {
  const reduce = useReducedMotion();
  const { scrollY } = useScroll();

  const { isAuthenticated, role } = useAuth();

  const isVendor = role === 'vendor';

  const dashboardRoute = isVendor
    ? '/vendor/dashboard'
    : '/customer/home';

  const dashboardLabel = isVendor
    ? 'Go to Vendor Dashboard'
    : 'Go to Customer Dashboard';

  const glowY = useTransform(scrollY, [0, 800], [0, 160]);
  const textY = useTransform(scrollY, [0, 600], [0, -60]);
  const textOpacity = useTransform(scrollY, [0, 480], [1, 0.55]);
  const previewY = useTransform(scrollY, [0, 700], [0, -90]);

  const p = (motionValue) => (reduce ? undefined : motionValue);

  return (
    <section
      id="top"
      className="relative overflow-hidden bg-canvas px-5 pt-32 sm:px-8 sm:pt-40"
    >
      {/* Background glow */}
      <motion.div
        aria-hidden="true"
        style={{ x: '-50%', y: p(glowY) }}
        className="pointer-events-none absolute -top-40 left-1/2 h-105 w-180 rounded-full bg-accent-soft blur-3xl"
      />

      {/* Hero content */}
      <motion.div
        style={{ y: p(textY), opacity: p(textOpacity) }}
        className="relative mx-auto max-w-4xl text-center"
      >
        <div className="reveal inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3.5 py-1.5 text-xs font-medium text-muted">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-60" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-accent" />
          </span>
          For vendors, retailers &amp; growing SMEs
        </div>

        <h1 className="reveal mt-7 font-serif text-[clamp(2.6rem,7vw,4.75rem)] font-medium leading-[1.04] tracking-tight text-ink">
          The operating system for{' '}
          <span className="italic text-accent-ink">
            African businesses
          </span>
        </h1>

        <p className="reveal mx-auto mt-6 max-w-xl text-md leading-relaxed text-muted md:text-lg">
          One platform to manage sales, track inventory, run your team, and get
          discovered by customers.
        </p>

        {/* Clear, authentication-aware CTAs */}
        <div className="reveal mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
          {isAuthenticated ? (
            <a
              href={dashboardRoute}
              className="group inline-flex w-full items-center justify-center gap-2 rounded-full bg-ink px-7 py-3.5 text-sm font-semibold text-canvas transition-all duration-300 hover:bg-accent sm:w-auto"
            >
              {dashboardLabel}
              <ArrowRight
                size={16}
                className="transition-transform duration-300 group-hover:translate-x-1"
              />
            </a>
          ) : (
            <>
              <a
                href="/customer/login"
                className="group inline-flex w-full items-center justify-center gap-2 rounded-full bg-ink px-7 py-3.5 text-sm font-semibold text-canvas transition-all duration-300 hover:bg-accent sm:w-auto"
              >
                Browse Products &amp; Stores
                <ArrowRight
                  size={16}
                  className="transition-transform duration-300 group-hover:translate-x-1"
                />
              </a>

              <a
                href="/get-started"
                className="inline-flex w-full items-center justify-center gap-2 rounded-full border bg-line bg-surface px-7 py-3.5 text-sm font-semibold text-ink transition-colors hover:border-ink sm:w-auto"
              >
                Register Your Business
              </a>
            </>
          )}
        </div>

        {/* Google Play CTA */}
        <div className="reveal mt-5">
          <a
            href={PLAY_STORE_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() =>
              window.gtag?.('event', 'app_download_click', {
                source: 'hero',
                store: 'google_play',
              })
            }
            className="inline-flex items-center gap-2 text-sm font-medium text-muted transition-colors hover:text-accent"
          >
            <Download size={15} />
            Get Insanjo on Google Play
            <ArrowRight size={13} />
          </a>
        </div>
      </motion.div>

      {/* Product preview */}
      <motion.div
        style={{ y: p(previewY) }}
        className="relative mx-auto mt-14 max-w-4xl sm:mt-16"
      >
        <ProductPreview />
      </motion.div>

      {/* Stats */}
      <div className="mx-auto mt-16 max-w-4xl border-t border-line sm:mt-20">
        <dl className="grid grid-cols-1 divide-y divide-line sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          {STATS.map((s) => (
            <div key={s.label} className="reveal px-6 py-7 text-center">
              <dd className="font-serif text-5xl text-ink">
                <Counter value={s.value} suffix={s.suffix} />
              </dd>
              <dt className="mt-2 text-sm font-semibold text-ink">
                {s.label}
              </dt>
              <p className="mt-0.5 text-sm text-faint">{s.sub}</p>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
