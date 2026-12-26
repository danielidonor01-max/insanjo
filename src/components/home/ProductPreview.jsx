
import { motion, useReducedMotion } from 'framer-motion';
import { TrendingUp, Check, Bell, Boxes } from 'lucide-react';
import { InsanjoMark } from '../Logo';
import { useTheme } from '../../hooks/useTheme';

const EASE = [0.22, 1, 0.36, 1];

export default function ProductPreview() {
  const reduce = useReducedMotion();

  // Gentle infinite float for the side cards
  const float = (range) =>
    reduce
      ? {}
      : {
          y: [0, range, 0],
          transition: {
            duration: 6,
            repeat: Infinity,
            ease: 'easeInOut',
          },
        };

  return (
    <div className="relative px-1 py-3 sm:px-3 sm:py-5">
      {/* Dashboard card */}
      <motion.div
        initial={reduce ? false : { opacity: 0, y: 28, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.9, ease: EASE }}
        className="relative z-10 overflow-hidden rounded-3xl border border-line bg-surface shadow-[0_6px_16px_rgba(10,20,36,0.06),0_28px_55px_-16px_rgba(4,67,149,0.15),0_50px_90px_-18px_rgba(6,111,242,0.22),0_0_35px_rgba(6,111,242,0.08),0_0_75px_-8px_rgba(5,241,219,0.22)]"
      >
        <div className="p-5 sm:p-7 sm:px-10">
          {/* Header */}
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <InsanjoMark size={38} />
              <div>
                <p className="text-base font-bold leading-tight text-ink">
                  Sales overview
                </p>
                <p className="mt-0.5 text-sm text-faint">
                  Hardware &amp; Building Co.
                </p>
              </div>
            </div>

            <div className="hidden items-center rounded-xl bg-canvas/80 p-1 sm:flex">
              <span className="rounded-lg px-3 py-1.5 text-xs font-medium text-faint">
                Day
              </span>
              <span className="rounded-lg bg-surface px-3 py-1.5 text-xs font-semibold text-accent-ink shadow-[0_2px_8px_rgba(10,20,36,0.06)]">
                Week
              </span>
              <span className="rounded-lg px-3 py-1.5 text-xs font-medium text-faint">
                Month
              </span>
            </div>
          </div>

          {/* Stat tiles */}
          <div className="mt-7 grid grid-cols-2 gap-3 sm:gap-4">
            <StatTile label="Revenue this week" value="₦689,990" delta="+58%" />
            <StatTile label="Orders" value="6,768" delta="+12%" />
          </div>

          {/* Chart */}
          <Chart reduce={reduce} />

          {/* Inventory */}
          <div className="mt-7">
            <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.12em] text-faint">
              <span>Inventory stock</span>
              <span>In stock</span>
            </div>

            <div className="mt-4 flex items-center gap-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent-ink">
                <Boxes size={19} strokeWidth={1.75} />
              </span>

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-ink">
                  Hammer — 1kg Stainless
                </p>
                <p className="mt-0.5 text-xs text-faint">
                  Building Materials
                </p>
              </div>

              <div className="flex items-center gap-3">
                <div className="hidden h-2 w-24 overflow-hidden rounded-full bg-line sm:block">
                  <motion.div
                    className="h-full rounded-full bg-accent-ink"
                    initial={reduce ? false : { width: 0 }}
                    animate={{ width: '64%' }}
                    transition={{ duration: 1.2, delay: 0.7, ease: EASE }}
                  />
                </div>
                <span className="font-bold tabular-nums text-accent-ink">
                  20
                </span>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Floating card: new sale */}
      <motion.div
        initial={{ opacity: 0, x: -24, y: 10 }}
        whileInView={{ opacity: 1, x: 0, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.7, delay: 0.5, ease: EASE }}
        className="absolute -left-2 top-24 z-20 hidden md:block lg:-left-54"
      >
        <motion.div
          animate={float(-9)}
          className="flex items-center gap-2.5 rounded-lg border border-line bg-surface/95 px-3.5 py-2.5 shadow-[0_18px_40px_-22px_rgba(4,67,149,0.4)] backdrop-blur"
        >
          <span className="grid h-10 w-10 shrink-0 bg-green-300/30 text-green-500 place-items-center rounded-md bg-positive-soft text-positive">
            <Check size={17} strokeWidth={3} />
          </span>
          <div>
            <p className="text-sm font-semibold text-ink">New sale recorded</p>
            <p className="text-xs text-faint">₦18,000 · 2 items · Cashier: Amaka</p>
          </div>
        </motion.div>
      </motion.div>

      {/* Floating card: low stock */}
 <motion.div
        initial={{ opacity: 0, x: 24, y: -10 }}
        whileInView={{ opacity: 1, x: 0, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.7, delay: 0.7, ease: EASE }}
        className="absolute -right-3 bottom-28 z-20 hidden md:block lg:-right-20"
      >
        <motion.div
          animate={float(9)}
          className="flex items-center gap-2.5 rounded-lg border border-line bg-surface/95 px-3.5 py-2.5 shadow-[0_18px_40px_-22px_rgba(4,67,149,0.4)] backdrop-blur"
        >
          <span className="grid h-10 w-10 bg-orange-300/30 text-orange-500 shrink-0 place-items-center rounded-md bg-warn-soft text-warn">
            <Bell size={16} strokeWidth={2.25} />
          </span>
          <div>
            <p className="text-sm font-semibold text-ink">Low stock alert</p>
            <p className="text-xs text-faint">Trowel down to 5 units</p>
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}

function StatTile({ label, value, delta }) {
  return (
    <div className="rounded-xl border border-line bg-linear-135 from-canvas to-accent-soft/80 p-4 sm:p-5">
      <p className="text-xs font-medium text-muted">{label}</p>

      <p className="mt-2 text-xl font-bold tracking-tight text-ink sm:text-2xl">
        {value}
      </p>

      <span className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-positive-soft px-2.5 py-1.5 text-xs font-bold text-positive">
        <TrendingUp size={12} strokeWidth={2.5} />
        {delta}
      </span>
    </div>
  );
}

function Chart({ reduce }) {
  const { isDark } = useTheme();

  const line =
    'M0,150 C45,142 75,105 125,118 C175,132 195,155 245,130 C295,105 320,90 365,100 C410,110 435,68 475,65 C520,62 550,25 600,30';

  const area = `${line} L600,200 L0,200 Z`;

  return (
    <div className="relative mt-7 overflow-hidden rounded-2xl">
      {/* Ambient chart glow */}
      <div
        className={`pointer-events-none absolute -inset-x-8 top-4 h-32 rounded-full blur-[65px] ${
          isDark ? 'bg-[#066FF2]/20' : 'bg-[#066FF2]/10'
        }`}
      />

      <svg
        viewBox="0 0 600 200"
        className="relative h-32 w-full overflow-visible sm:h-40"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          {/* Main luminous line */}
          <linearGradient id="insanjoLineGradient" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#044395" />
            <stop offset="32%" stopColor="#0865E8" />
            <stop offset="65%" stopColor="#168EFF" />
            <stop offset="100%" stopColor="#05F1DB" />
          </linearGradient>

          {/* Rich filled area */}
          <linearGradient
            id="insanjoAreaGradient"
            x1="0"
            y1="0"
            x2="0"
            y2="1"
          >
            <stop
              offset="0%"
              stopColor="#087BFA"
              stopOpacity={isDark ? 0.42 : 0.30}
            />
            <stop
              offset="45%"
              stopColor="#168EFF"
              stopOpacity={isDark ? 0.20 : 0.14}
            />
            <stop
              offset="100%"
              stopColor="#05F1DB"
              stopOpacity="0"
            />
          </linearGradient>

          {/* Line glow */}
          <filter
            id="insanjoLineGlow"
            x="-30%"
            y="-100%"
            width="160%"
            height="300%"
          >
            <feGaussianBlur stdDeviation="5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          {/* Peak glow */}
          <radialGradient id="insanjoPeakGradient">
            <stop offset="0%" stopColor="#05F1DB" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#05F1DB" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Subtle horizontal guides */}
        {[50, 100, 150].map((y) => (
          <line
            key={y}
            x1="0"
            y1={y}
            x2="600"
            y2={y}
            stroke={isDark ? '#FFFFFF' : '#8294AB'}
            strokeOpacity={isDark ? 0.09 : 0.13}
            strokeWidth="1"
            strokeDasharray="4 7"
          />
        ))}

        {/* Filled gradient area */}
        <motion.path
          d={area}
          fill="url(#insanjoAreaGradient)"
          initial={reduce ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1.4, delay: 0.3 }}
        />

        {/* Soft blurred line behind the main stroke */}
        <motion.path
          d={line}
          fill="none"
          stroke="url(#insanjoLineGradient)"
          strokeWidth="9"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={isDark ? 0.35 : 0.22}
          filter="url(#insanjoLineGlow)"
          initial={reduce ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.8, delay: 0.2, ease: EASE }}
        />

        {/* Main gradient stroke */}
        <motion.path
          d={line}
          fill="none"
          stroke="url(#insanjoLineGradient)"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={reduce ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.8, delay: 0.2, ease: EASE }}
        />

        {/* Peak halo */}
        <circle
          cx="600"
          cy="30"
          r="22"
          fill="url(#insanjoPeakGradient)"
        />

        {/* Peak outer ring */}
        <motion.circle
          cx="600"
          cy="30"
          r="8"
          fill="#05F1DB"
          fillOpacity="0.16"
          initial={reduce ? false : { scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.6, delay: 1.7, ease: EASE }}
          style={{ transformOrigin: '600px 30px' }}
        />

        {/* Peak center */}
        <motion.circle
          cx="600"
          cy="30"
          r="4"
          fill={isDark ? '#8FFFF4' : '#05BFAF'}
          stroke={isDark ? '#D8FFFB' : '#FFFFFF'}
          strokeWidth="2"
          initial={reduce ? false : { scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.5, delay: 1.8, ease: EASE }}
          style={{ transformOrigin: '600px 30px' }}
        />
      </svg>

      {/* Chart labels */}
      <div className="relative mt-2 flex justify-between px-1 text-[10px] font-medium tracking-wide text-faint sm:text-xs">
        <span>MON</span>
        <span>TUE</span>
        <span>WED</span>
        <span>THU</span>
        <span>FRI</span>
        <span>SAT</span>
        <span>SUN</span>
      </div>
    </div>
  );
}
