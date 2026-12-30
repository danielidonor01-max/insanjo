
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, Check, Smartphone } from 'lucide-react';

const PLAY_STORE_URL =
  'https://play.google.com/store/apps/details?id=com.lechi.insanjo';

const EASE = [0.22, 1, 0.36, 1];

export default function PlayStoreSection() {
  const reduce = useReducedMotion();

  return (
    <section className="relative overflow-hidden bg-canvas px-5 py-20 transition-colors duration-300 sm:px-8 sm:py-28">
      <div className="mx-auto max-w-7xl">
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.8, ease: EASE }}
          className="relative isolate overflow-hidden rounded-4xl border border-line bg-surface px-7 py-14 shadow-[0_12px_35px_-20px_rgba(4,67,149,0.18),0_35px_75px_-45px_rgba(6,111,242,0.16)] transition-colors duration-300 sm:px-12 sm:py-16 lg:px-20 lg:py-20"
        >

          {/* Flowing gradient background path */}
          <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden opacity-60 dark:opacity-75">
            <svg
              viewBox="0 0 1200 650"
              preserveAspectRatio="xMidYMid slice"
              className="absolute inset-0 h-full w-full"
              fill="none"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="insanjoPathGradient" x1="150" y1="100" x2="1100" y2="600" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#044395" stopOpacity="0.05" />
                  <stop offset="35%" stopColor="#066FF2" />
                  <stop offset="70%" stopColor="#05F1DB" />
                  <stop offset="100%" stopColor="#066FF2" stopOpacity="0.15" />
                </linearGradient>

                <linearGradient id="insanjoSecondaryGradient" x1="200" y1="0" x2="1000" y2="650" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#066FF2" stopOpacity="0" />
                  <stop offset="50%" stopColor="#05F1DB" stopOpacity="0.65" />
                  <stop offset="100%" stopColor="#066FF2" stopOpacity="0" />
                </linearGradient>

                <filter id="insanjoPathGlow" x="-50%" y="-50%" width="200%" height="200%">
                  <feGaussianBlur stdDeviation="13" />
                </filter>

                <pattern id="insanjoPathDots" width="12" height="12" patternUnits="userSpaceOnUse">
                  <circle cx="1" cy="1" r="0.8" fill="#066FF2" fillOpacity="0.25" />
                </pattern>
              </defs>

              {/* Soft glowing path */}
              <path
                d="M 420 -100
         C 700 20, 900 30, 1020 160
         C 1140 290, 960 340, 820 250
         C 680 160, 600 250, 720 370
         C 850 500, 1120 390, 1260 570"
                stroke="url(#insanjoPathGradient)"
                strokeWidth="34"
                strokeLinecap="round"
                filter="url(#insanjoPathGlow)"
                opacity="0.45"
              />

              {/* Main flowing path */}
              <path
                d="M 420 -100
         C 700 20, 900 30, 1020 160
         C 1140 290, 960 340, 820 250
         C 680 160, 600 250, 720 370
         C 850 500, 1120 390, 1260 570"
                stroke="url(#insanjoPathGradient)"
                strokeWidth="2"
                strokeLinecap="round"
                opacity="0.7"
              />

              {/* Fine parallel texture */}
              <path
                d="M 400 -80
         C 680 40, 880 50, 1000 180
         C 1120 310, 940 360, 800 270
         C 660 180, 580 270, 700 390
         C 830 520, 1100 410, 1240 590"
                stroke="url(#insanjoSecondaryGradient)"
                strokeWidth="1"
                strokeDasharray="2 8"
                strokeLinecap="round"
                opacity="0.8"
              />

              {/* Secondary looping curve */}
              <path
                d="M 650 -80
         C 920 40, 1080 130, 1060 270
         C 1040 410, 850 430, 790 550"
                stroke="url(#insanjoSecondaryGradient)"
                strokeWidth="1.2"
                strokeLinecap="round"
                opacity="0.45"
              />

              {/* Subtle dotted texture field */}
              <path
                d="M 550 0 C 900 80, 1000 250, 900 400 C 800 550, 1000 600, 1200 650"
                stroke="url(#insanjoPathGradient)"
                strokeWidth="28"
                strokeDasharray="1 8"
                strokeLinecap="round"
                opacity="0.25"
              />
            </svg>
          </div>

          {/* Ambient blue and cyan lighting */}
          <div className="pointer-events-none absolute -right-24 -top-32 -z-10 h-96 w-96 rounded-full bg-[#066ff2]/12 blur-[110px] dark:bg-[#066ff2]/[0.22]" />
          <div className="pointer-events-none absolute -bottom-40 left-1/3 -z-10 h-96 w-96 rounded-full bg-cyan/8 blur-[110px] dark:bg-[#05f1db]/[0.14]" />

          {/* Subtle grid texture */}


          <div className="relative z-10 grid items-center gap-12 lg:grid-cols-[1.15fr_0.85fr]">
            {/* Copy */}
            <div className="max-w-2xl">
              <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-line bg-canvas/80 px-3.5 py-2 backdrop-blur-xl">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#05cdbd] opacity-50 dark:bg-[#05f1db]" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-[#05cdbd] dark:bg-[#05f1db]" />
                </span>
                <span className="text-xs font-semibold tracking-wide text-muted">
                  NOW AVAILABLE ON GOOGLE PLAY
                </span>
              </div>

              <h2 className="text-3xl font-serif font-bold leading-[1.08] tracking-tight text-ink sm:text-4xl lg:text-4xl">
                Your business.
                <br />
                <span className="bg-gradient-to-r from-[#044395] via-[#066ff2] to-[#05bcae] bg-clip-text text-transparent dark:from-[#62a5ff] dark:via-[#42bfff] dark:to-[#05f1db]">
                  One smarter platform.
                </span>
              </h2>

              <p className="mt-6 max-w-lg text-sm leading-7 text-muted sm:text-base">
                Insanjo is now live on Google Play. Discover products and
                stores, manage inventory, track sales, and grow your business
                — all in one place.
              </p>

              <div className="mt-9 flex flex-wrap items-center gap-4">
                <a
                  href={PLAY_STORE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group inline-flex items-center gap-3 rounded bg-ink px-5 py-3.5 text-left text-canvas shadow-[0_8px_25px_rgba(4,67,149,0.16)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_12px_35px_rgba(6,111,242,0.24)]"
                >
                  <svg
                    viewBox="0 0 24 24"
                    className="h-8 w-8 shrink-0"
                    aria-hidden="true"
                  >
                    <path fill="#00D6FF" d="M3.2 2.3C2.7 2.8 2.5 3.4 2.5 4.3v15.4c0 .9.2 1.5.7 2l8.5-9.7z" />
                    <path fill="#00F076" d="m11.7 12 2.7-3.1-10.5-6.1c-.3-.2-.5-.3-.7-.4z" />
                    <path fill="#FFCE00" d="m11.7 12 2.7 3.1-10.5 6.1c-.3.2-.5.3-.7.4z" />
                    <path fill="#FF3A44" d="m14.4 8.9 5.5 3.2c1 .6 1 1.3 0 1.9l-5.5 3.2-2.7-3.2z" />
                  </svg>

                  <span>
                    <span className="block text-[10px] font-medium  opacity-65">
                      Get it on
                    </span>
                    <span className="block text-base font-bold leading-tight">
                      Google Play
                    </span>
                  </span>

                  <ArrowUpRight
                    size={17}
                    className="ml-1 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                  />
                </a>

                <div className="flex items-center gap-2 text-sm text-muted">
                  <Check size={16} className="text-[#05bcae] dark:text-[#05f1db]" />
                  <span>Free to download</span>
                </div>
              </div>

              <p className="mt-6 text-xs text-faint">
                Available for Android devices.
              </p>
            </div>

            {/* Visual */}
            {/* <div className="relative mx-auto flex w-full max-w-sm items-center justify-center">
              <div className="absolute h-64 w-64 rounded-full bg-[#066ff2]/15 blur-[85px] dark:bg-[#066ff2]/25" />

              <motion.div
                initial={reduce ? false : { opacity: 0, y: 30, rotate: 5 }}
                whileInView={{ opacity: 1, y: 0, rotate: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 1, delay: 0.2, ease: EASE }}
                className="relative w-full max-w-[270px] rounded-[2.5rem] border border-line bg-gradient-to-br from-surface via-surface to-accent-soft/70 p-2 shadow-[0_30px_75px_-30px_rgba(4,67,149,0.25),0_0_45px_-15px_rgba(5,241,219,0.16)]"
              >
                <div className="overflow-hidden rounded-[2rem] bg-canvas px-5 py-8">
                  <div className="flex justify-center">
                    <div className="grid h-16 w-16 place-items-center rounded-2xl bg-accent-soft text-accent">
                      <Smartphone size={32} />
                    </div>
                  </div>

                  <p className="mt-5 text-center text-xl font-bold text-ink">
                    Insanjo
                  </p>
                  <p className="mt-1 text-center text-xs text-muted">
                    Discover. Manage. Grow.
                  </p>

                  <div className="mt-7 space-y-3">
                    {[
                      'Discover products & stores',
                      'Manage your inventory',
                      'Track your sales',
                    ].map((item) => (
                      <div
                        key={item}
                        className="flex items-center gap-3 rounded-xl bg-surface px-3 py-3 shadow-[0_2px_10px_rgba(10,20,36,0.035)]"
                      >
                        <span className="grid h-7 w-7 place-items-center rounded-lg bg-accent-soft text-accent">
                          <Check size={14} />
                        </span>
                        <span className="text-xs font-medium text-ink">
                          {item}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="mt-6 rounded-xl bg-gradient-to-r from-[#044395] via-[#066ff2] to-[#05bcae] px-4 py-3 text-center text-sm font-semibold text-white">
                    Now on Google Play
                  </div>
                </div>
              </motion.div>

            
              <motion.div
                animate={reduce ? {} : { y: [0, -9, 0] }}
                transition={{
                  duration: 5,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
                className="absolute -right-5 top-12 rounded-2xl border border-line bg-surface/95 px-4 py-3 shadow-[0_18px_45px_-20px_rgba(4,67,149,0.3)] backdrop-blur-xl sm:-right-8"
              >
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-[#05bcae] dark:bg-[#05f1db]" />
                  <span className="text-xs font-semibold text-ink">
                    We're live!
                  </span>
                </div>
              </motion.div>
            </div> */}
            <img src='/wearelive.png' />
          </div>
        </motion.div>
      </div>
    </section>
  );
}
