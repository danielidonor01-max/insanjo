
import { memo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Gift,
  Heart,
  ImageOff,
  MapPin,
  Search,
  ShoppingBag,
  Store,
  Sparkles,
} from 'lucide-react';

import SEO from '../../components/SEO';
import { displayName } from '../../components/customer/CustomerLayout';
import { useAuth } from '../../hooks/useAuth';
import useFavorites from '../../hooks/useFavorites';
import { useCustomerLocation } from '../../context/CustomerLocationContext';

/* ------------------------------------------
   SAVED PRODUCT
------------------------------------------ */

const SavedThumb = memo(function SavedThumb({ item }) {
  const [failed, setFailed] = useState(false);

  return (
    <Link
      to={`/product/${item.id}`}
      className="group min-w-0"
    >
      <div className="relative aspect-[4/4.5] overflow-hidden rounded-2xl bg-surface transition-all duration-300 group-hover:-translate-y-1">
        {item.image && !failed ? (
          <img
            src={item.image}
            alt={item.name || 'Saved product'}
            loading="lazy"
            decoding="async"
            onError={() => setFailed(true)}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="grid h-full place-items-center text-faint">
            <ImageOff size={22} strokeWidth={1.5} aria-hidden="true" />
          </div>
        )}

        <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/25 to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
      </div>

      <p className="mt-2.5 truncate text-[13px] font-semibold text-ink sm:text-sm">
        {item.name}
      </p>
    </Link>
  );
});

/* ------------------------------------------
   QUICK ACTION
------------------------------------------ */

const Shortcut = memo(function Shortcut({
  to,
  icon: Icon,
  title,
  description,
  accent = 'blue',
}) {
  const accentStyles = {
    blue: 'bg-blue/10 text-blue dark:bg-blue/15 dark:text-blue',
    cyan: 'bg-cyan/15 text-blue dark:bg-cyan/10 dark:text-cyan',
    pink: 'bg-rose-500/10 text-rose-500',
    orange: 'bg-orange-500/10 text-orange-500',
  };

  return (
    <Link
      to={to}
      className="group flex items-center gap-3.5 rounded-2xl bg-surface/70 p-3.5 transition-all duration-200 hover:bg-surface hover:shadow-[0_8px_24px_rgba(10,20,36,0.06)] sm:p-4"
    >
      <span
        className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${accentStyles[accent]} transition-transform duration-200 group-hover:scale-105`}
      >
        <Icon size={19} strokeWidth={1.8} aria-hidden="true" />
      </span>

      <span className="min-w-0 flex-1">
        <span className="block text-[13px] font-semibold text-ink sm:text-sm">
          {title}
        </span>
        <span className="mt-0.5 block text-xs leading-relaxed text-muted">
          {description}
        </span>
      </span>

      <ArrowUpRight
        size={16}
        className="shrink-0 text-faint transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent"
        aria-hidden="true"
      />
    </Link>
  );
});

/* ------------------------------------------
   MAIN PAGE
------------------------------------------ */

export default function CustomerHome() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const {
    location,
    locating,
    openLocationPicker,
  } = useCustomerLocation();

  const {
    products,
    stores,
    loading: favoritesLoading,
  } = useFavorites();

  const [query, setQuery] = useState('');

  const name = displayName(user);
  const firstName = user?.firstName || name.split(' ')[0];

  const search = (e) => {
    e.preventDefault();

    const value = query.trim();

    navigate(
      value
        ? `/customer/items?q=${encodeURIComponent(value)}`
        : '/customer/items'
    );
  };

  const locationLabel = locating && !location
    ? 'Finding your location…'
    : location?.label || 'your area';

  return (
    <main className="mx-auto max-w-6xl px-4 pb-12 pt-6 sm:px-8 sm:pb-16 sm:pt-10">
      <SEO
        title="Home | Insanjo"
        description="Discover products and shops around you with Insanjo."
        url="https://insanjo.com/customer/home"
      />

      {/* --------------------------------
          WELCOME
      -------------------------------- */}

      <header className="mb-8 flex items-end justify-between gap-4 sm:mb-10">
        <div>
          <div className="mb-2 inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.13em] text-accent">
            <Sparkles size={13} aria-hidden="true" />
            Your local marketplace
          </div>

          <h1 className="text-[27px] font-semibold leading-tight tracking-[-1.2px] text-ink sm:text-[36px]">
            Hey{firstName ? `, ${firstName}` : ''}!
            <span className="ml-1.5">👋</span>
          </h1>

          <p className="mt-2 text-sm text-muted sm:text-[15px]">
            What are we looking for today?
          </p>
        </div>

        <Link
          to="/customer/favorites"
          aria-label="View your favorites"
          className="mb-1 grid h-11 w-11 shrink-0 place-items-center rounded-full bg-surface text-muted transition-colors hover:bg-accent-soft hover:text-accent sm:hidden"
        >
          <Heart size={19} strokeWidth={1.8} />
        </Link>
      </header>

      {/* --------------------------------
          SEARCH HERO
      -------------------------------- */}

      <section className="search-aurora relative isolate overflow-hidden rounded-[26px] px-5 py-7 text-white shadow-[0_18px_55px_-24px_rgba(4,67,149,0.55)] sm:rounded-[30px] sm:px-8 sm:py-9">

        <div className="search-aurora-glow" aria-hidden="true" />
        <div className="search-aurora-sweep" aria-hidden="true" />
        <div className="search-aurora-noise" aria-hidden="true" />


        <div className="search-aurora-content">
          <div className="mb-5 max-w-md">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-blue-100/80">
              Discover something good
            </p>

            <h2 className="mt-2 text-[25px] font-semibold leading-[1.2] tracking-tight sm:text-[32px]">
              Good finds are
              <br />
              closer than you think.
            </h2>

            <p className="mt-2 max-w-sm text-[13px] leading-relaxed text-blue-100/80 sm:text-sm">
              Find the products you love from shops around your neighbourhood.
            </p>
          </div>

          <form
            onSubmit={search}
            role="search"
            className="flex flex-col gap-2 rounded-2xl bg-white p-1.5 shadow-[0_8px_30px_rgba(0,0,0,0.13)] sm:flex-row sm:items-center"
          >
            <div className="relative flex min-w-0 flex-1 items-center">
              <Search
                size={19}
                className="pointer-events-none absolute left-3.5 text-[#64748b]"
                aria-hidden="true"
              />

              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="What do you need today?"
                aria-label="Search for products"
                autoComplete="off"
                className="h-12 w-full rounded-xl border-0 bg-transparent pl-11 pr-3 text-[14px] text-[#0a1424] outline-none placeholder:text-[#94a0b5] focus:ring-0 sm:text-[15px]"
              />
            </div>

            <button
              type="submit"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#044395] px-6 text-sm font-semibold text-white transition-all hover:bg-[#033574] active:scale-[0.98] sm:h-12"
            >
              Find products
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          </form>

          {/* Location */}
          <button
            type="button"
            onClick={openLocationPicker}
            className="mt-4 inline-flex max-w-full items-center gap-2 text-left text-[12px] text-blue-100/85 transition-colors hover:text-white sm:text-[13px]"
          >
            <MapPin
              size={15}
              className="shrink-0 text-[#7cece2]"
              aria-hidden="true"
            />

            <span className="truncate">
              Shopping around{' '}
              <span className="font-semibold text-white">
                {locationLabel}
              </span>
            </span>

            <span className="shrink-0 font-semibold text-[#7cece2]">
              Change
            </span>
          </button>
        </div>
      </section>

      {/* --------------------------------
          QUICK DISCOVERY
      -------------------------------- */}

      <section className="mt-9 sm:mt-11">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-[17px] font-semibold tracking-tight text-ink sm:text-lg">
              Explore Insanjo
            </h2>
            <p className="mt-0.5 text-xs text-muted sm:text-[13px]">
              Your next great find starts here.
            </p>
          </div>
        </div>

        <div className="grid gap-2 sm:grid-cols-2 sm:gap-3">
          <Shortcut
            to="/customer/stores"
            icon={Store}
            title="Discover shops"
            description="Explore stores around you."
            accent="blue"
          />

          <Shortcut
            to="/customer/items"
            icon={ShoppingBag}
            title="Browse products"
            description="Find exactly what you need."
            accent="cyan"
          />

          <Shortcut
            to="/customer/favorites"
            icon={Heart}
            title="Your favourites"
            description="All the things you've saved."
            accent="pink"
          />

          <Shortcut
            to="/customer/settings#referral"
            icon={Gift}
            title="Invite your people"
            description="Share Insanjo with friends."
            accent="orange"
          />
        </div>
      </section>

      {/* --------------------------------
          SAVED ITEMS
      -------------------------------- */}

      {!favoritesLoading && products.length > 0 && (
        <section className="mt-10 sm:mt-14" aria-labelledby="saved-heading">
          <div className="mb-4 flex items-end justify-between gap-3">
            <div>
              <div className="mb-1 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.13em] text-accent">
                <Heart size={12} aria-hidden="true" />
                Picked by you
              </div>

              <h2
                id="saved-heading"
                className="text-lg font-semibold tracking-tight text-ink sm:text-xl"
              >
                Your saved finds
              </h2>
            </div>

            <Link
              to="/customer/favorites"
              className="mb-0.5 inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-accent transition-colors hover:text-accent-ink sm:text-sm"
            >
              See all
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-4 sm:gap-x-4 lg:grid-cols-6">
            {products.slice(0, 6).map((item) => (
              <SavedThumb key={item.id} item={item} />
            ))}
          </div>
        </section>
      )}

      {/* --------------------------------
          EMPTY / FAVORITES LOADING
      -------------------------------- */}

      {favoritesLoading && (
        <section className="mt-10 sm:mt-14" aria-label="Loading saved products">
          <div className="mb-4 h-5 w-36 animate-pulse rounded-md bg-surface" />

          <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
            {[1, 2, 3, 4, 5, 6].map((item) => (
              <div key={item}>
                <div className="aspect-[4/4.5] animate-pulse rounded-2xl bg-surface" />
                <div className="mt-3 h-3 w-3/4 animate-pulse rounded bg-surface" />
              </div>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
