
import { memo, useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Clock3,
  Gift,
  Heart,
  ImageOff,
  MapPin,
  Search,
  ShoppingBag,
  Store,
  X,
} from 'lucide-react';

import SEO from '../../components/SEO';
import { displayName } from '../../components/customer/CustomerLayout';
import { useAuth } from '../../hooks/useAuth';
import useFavorites from '../../hooks/useFavorites';
import { useCustomerLocation } from '../../context/CustomerLocationContext';

const RECENT_SEARCHES_KEY = 'insanjo_customer_recent_searches';
const MAX_RECENT_SEARCHES = 5;

const SEARCH_SUGGESTIONS = [
  'Find Awesome Clothes',
  'Search for sneakers',
  'Discover electronics',
  'Find groceries nearby',
  'Explore beauty products',
  'Search for home essentials',
];

/* ------------------------------------------
   RECENT SEARCH STORAGE
------------------------------------------ */

function getRecentSearches() {
  try {
    const saved = localStorage.getItem(RECENT_SEARCHES_KEY);

    if (!saved) return [];

    const parsed = JSON.parse(saved);

    if (!Array.isArray(parsed)) return [];

    return parsed
      .filter((item) => typeof item === 'string' && item.trim())
      .slice(0, MAX_RECENT_SEARCHES);
  } catch {
    return [];
  }
}

function saveRecentSearch(value) {
  const normalized = value.trim();

  if (!normalized) return;

  try {
    const previous = getRecentSearches();

    const updated = [
      normalized,
      ...previous.filter(
        (item) => item.toLowerCase() !== normalized.toLowerCase()
      ),
    ].slice(0, MAX_RECENT_SEARCHES);

    localStorage.setItem(
      RECENT_SEARCHES_KEY,
      JSON.stringify(updated)
    );
  } catch {
    // Searching should still work when browser storage is unavailable.
  }
}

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
      <div className="relative aspect-5/5.5 overflow-hidden rounded-xl bg-surface sm:rounded-2xl">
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
      </div>

      <p className="mt-2.5 truncate text-[13px] font-semibold text-ink sm:text-sm">
        {item.name}
      </p>

      <p>
        {item.currency} {item.price.toLocaleString()}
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
    blue: 'bg-blue-100 text-blue  dark:text-blue',
    cyan: 'bg-cyan-100 text-blue dark:bg-cyan/30 dark:text-cyan',
    pink: 'bg-rose-100 text-rose-500',
    orange: 'bg-orange-100 text-orange-500',
  };

  return (
    <Link
      to={to}
      className="group flex items-center gap-3.5 rounded-2xl border border-line/60 bg-surface/70 p-3.5 transition-colors duration-200 hover:border-line hover:bg-surface sm:p-4"
    >
      <span
        className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${accentStyles[accent]}`}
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
   SEARCH EXPERIENCE
------------------------------------------ */




const SearchExperience = memo(function SearchExperience({
  locationLabel,
  openLocationPicker,
}) {
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [placeholderIndex, setPlaceholderIndex] = useState(0);
  const [focused, setFocused] = useState(false);
  const [recentSearches, setRecentSearches] = useState(getRecentSearches);

  useEffect(() => {
    const mediaQuery = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    );

    if (mediaQuery.matches) return undefined;

    const interval = window.setInterval(() => {
      setPlaceholderIndex(
        (previous) => (previous + 1) % SEARCH_SUGGESTIONS.length
      );
    }, 4000);

    return () => window.clearInterval(interval);
  }, []);

  const performSearch = useCallback(
    (value) => {
      const normalized = value.trim();

      if (normalized) {
        saveRecentSearch(normalized);
        setRecentSearches(getRecentSearches());
      }

      setFocused(false);

      navigate(
        normalized
          ? `/customer/items?q=${encodeURIComponent(normalized)}`
          : '/customer/items'
      );
    },
    [navigate]
  );

  const handleSubmit = useCallback(
    (event) => {
      event.preventDefault();
      performSearch(query);
    },
    [performSearch, query]
  );

  const clearHistory = useCallback(() => {
    try {
      localStorage.removeItem(RECENT_SEARCHES_KEY);
    } catch {
      // Storage may be unavailable.
    }

    setRecentSearches([]);
  }, []);

  const suggestions = query.trim()
    ? recentSearches.filter((item) =>
      item.toLowerCase().includes(query.trim().toLowerCase())
    )
    : recentSearches;

  return (
    <section className="relative isolate overflow-visible rounded-[24px] bg-[#071F42] px-5 py-7 shadow-[0_16px_40px_-24px_rgba(7,31,66,0.55)] sm:rounded-[28px] sm:px-8 sm:py-9">

      {/* Restrained background treatment */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]"
      >
        <div className="absolute inset-0 bg-gradient-to-br from-[#0B356B] via-[#071F42] to-[#061831]" />

        <div className="absolute -right-20 -top-28 h-64 w-64 rounded-full bg-[#1B5792]/20 blur-3xl" />

        <div className="absolute bottom-0 left-0 h-px w-full bg-gradient-to-r from-transparent via-cyan/50 to-transparent" />
      </div>

      <div className="relative z-10">

        {/* Heading */}
        <div className="mb-6 max-w-lg">


          <h2 className="text-2xl font-semibold leading-tight tracking-[-0.9px] text-white sm:text-[34px]">
            Search for
            <br className="sm:hidden" />Products around you.
          </h2>
        </div>

        {/* Unified product and store search */}
        <div className="relative max-w-2xl">

          <form
            role="search"
            onSubmit={handleSubmit}
            onFocus={() => setFocused(true)}
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget)) {
                setFocused(false);
              }
            }}
            className={`flex h-[54px] w-full items-center gap-1 rounded-xl border bg-white p-1.5 transition-all duration-200 sm:h-[58px] sm:rounded-2xl ${focused
              ? 'border-white ring-[3px] ring-white/20'
              : 'border-white/70'
              }`}
          >
            <Search
              size={19}
              className="ml-2.5 shrink-0 text-[#64748B] sm:ml-3"
              aria-hidden="true"
            />

            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={SEARCH_SUGGESTIONS[placeholderIndex]}
              aria-label="Search products and stores"
              autoComplete="off"
              className="h-full min-w-0 flex-1 placeholder:opacity-100 focus:placeholder:opacity-40 placeholder:transition-opacity placeholder:duration-30 border-0 bg-transparent px-2 text-[13px] text-[#10233D] outline-none placeholder:text-[#94A3B8] focus:ring-0 sm:text-sm"
            />

            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-[#94A3B8] hover:bg-slate-100 hover:text-[#334155]"
              >
                <X size={16} />
              </button>
            )}

            <button
              type="submit"
              aria-label="Search products and stores"
              className="grid h-[42px] w-[44px] shrink-0 place-items-center rounded-lg bg-[#084395] text-white transition-colors hover:bg-[#063574] active:scale-[0.97] sm:h-[46px] sm:w-[48px]"
            >
              <ArrowRight size={18} />
            </button>
          </form>

          {/* Recent searches */}
          {focused && suggestions.length > 0 && (
            <div className="absolute inset-x-0 top-full z-30 mt-2 overflow-hidden rounded-xl   bg-surface p-2 shadow-2xl">

              <div className="flex items-center justify-between px-2 py-2">
                <span className="text-xs font-bold  text-faint">
                  Recent searches
                </span>

                <button
                  type="button"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={clearHistory}
                  className="text-[11px] font-semibold text-muted hover:text-accent"
                >
                  Clear
                </button>
              </div>

              {suggestions.map((item) => (
                <button
                  key={item.toLowerCase()}
                  type="button"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => performSearch(item)}
                  className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2.5 text-left text-sm text-ink hover:bg-surface"
                >
                  <Clock3
                    size={15}
                    className="shrink-0 text-faint"
                  />

                  <span className="min-w-0 flex-1 truncate">
                    {item}
                  </span>

                  <ArrowUpRight
                    size={14}
                    className="shrink-0 text-faint"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Location */}
        <button
          type="button"
          onClick={openLocationPicker}
          className="mt-4 inline-flex max-w-full items-center gap-2 text-left text-[12px] text-blue-100/75 transition-colors hover:text-white sm:text-[13px]"
        >
          <MapPin
            size={14}
            className="shrink-0 text-cyan"
          />

          <span className="truncate">
            Around{' '}
            <span className="font-semibold text-white">
              {locationLabel}
            </span>
          </span>

          <span className="shrink-0 font-semibold text-cyan">
            Change
          </span>
        </button>
      </div>
    </section>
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
    loading: favoritesLoading,
  } = useFavorites();

  const name = displayName(user);
  const firstName = user?.firstName || name.split(' ')[0];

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

      {/* WELCOME */}

      <header className="mb-8 flex items-end justify-between gap-4 sm:mb-10">
        <div>


          <h1 className="text-xl md:text-3xl font-semibold leading-tight tracking-[-1.2px] text-ink sm:text-[36px]">
            Hey{firstName ? `, ${firstName}` : ''}!
          </h1>

          <p className="mt-2 text-sm text-muted sm:text-[15px]">
            What are we looking for today?
          </p>
        </div>

        <Link
          to="/customer/favorites"
          aria-label="View your favorites"
          className="mb-1 grid h-11 w-14 shrink-0 place-items-center rounded-full  bg-surface text-muted transition-colors hover:bg-accent-soft hover:text-accent sm:hidden"
        >
          <Heart size={19} strokeWidth={1.8} />
        </Link>
      </header>

      {/* SEARCH HERO */}

      <SearchExperience
        locationLabel={locationLabel}
        openLocationPicker={openLocationPicker}
      />

      {/* QUICK DISCOVERY */}

      <section className="mt-9 sm:mt-11">
        <div className="mb-4">
          <h2 className="text-[17px] font-semibold tracking-tight text-ink sm:text-lg">
            Explore Insanjo
          </h2>

          <p className="mt-0.5 text-xs text-muted sm:text-[13px]">
            Your next great find starts here.
          </p>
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

      {/* SAVED ITEMS */}

      {!favoritesLoading && products.length > 0 && (
        <section
          className="mt-10 sm:mt-14"
          aria-labelledby="saved-heading"
        >
          <div className="mb-4 flex items-end justify-between gap-3">
            <div>


              <h2
                id="saved-heading"
                className="text-lg font-semibold tracking-tight text-ink sm:text-xl"
              >
                Your Saved Products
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

          <div className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-4 sm:gap-x-4 lg:grid-cols-6">
            {products.slice(0, 6).map((item) => (
              <SavedThumb key={item.id} item={item} />
            ))}
          </div>
        </section>
      )}

      {/* FAVORITES LOADING */}

      {favoritesLoading && (
        <section
          className="mt-10 sm:mt-14"
          aria-label="Loading saved products"
        >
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
