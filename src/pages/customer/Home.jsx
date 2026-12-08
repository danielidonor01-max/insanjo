import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowUpRight, Gift, Heart, ImageOff, MapPin, Search, Store } from 'lucide-react';
import SEO from '../../components/SEO';
import { displayName } from '../../components/customer/CustomerLayout';
import { useAuth } from '../../hooks/useAuth';
import useFavorites from '../../hooks/useFavorites';
import { useCustomerLocation } from '../../context/CustomerLocationContext';

/* Android customer Home: greeting, location, "Search for item", and the
   "Discover shops around you" card, plus web shortcuts to the other sections. */

function Shortcut({ to, icon: Icon, title, body, meta }) {
  return (
    <Link
      to={to}
      className="group flex flex-col rounded-lg border border-line bg-surface p-4 transition-colors hover:border-ink/25"
    >
      <div className="flex items-start justify-between">
        <span className="grid h-9 w-9 place-items-center rounded-md border border-line text-muted transition-colors group-hover:border-accent/40 group-hover:text-accent">
          <Icon size={17} aria-hidden="true" />
        </span>
        <ArrowUpRight
          size={16}
          aria-hidden="true"
          className="text-faint transition-colors group-hover:text-accent"
        />
      </div>
      <h2 className="mt-3.5 text-[15px] font-semibold text-ink">{title}</h2>
      <p className="mt-0.5 text-[13px] leading-snug text-muted">{body}</p>
      {meta && <p className="mt-2.5 text-xs font-medium text-faint">{meta}</p>}
    </Link>
  );
}

function SavedThumb({ item }) {
  const [failed, setFailed] = useState(false);
  return (
    <Link to={`/product/${item.id}`} className="group block">
      <div className="aspect-square overflow-hidden rounded-lg border border-line bg-canvas">
        {item.image && !failed ? (
          <img
            src={item.image}
            alt=""
            loading="lazy"
            onError={() => setFailed(true)}
            className="h-full w-full object-cover transition-transform group-hover:scale-[1.03]"
          />
        ) : (
          <div className="grid h-full place-items-center text-muted">
            <ImageOff size={20} aria-hidden="true" />
          </div>
        )}
      </div>
      <p className="mt-2 truncate text-sm font-medium text-ink">{item.name}</p>
    </Link>
  );
}

export default function CustomerHome() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { location, locating, openLocationPicker } = useCustomerLocation();
  const { products, stores, loading: favoritesLoading } = useFavorites();
  const [query, setQuery] = useState('');

  const name = displayName(user);
  const firstName = user?.firstName || name.split(' ')[0];

  const search = (e) => {
    e.preventDefault();
    const q = query.trim();
    navigate(q ? `/customer/items?q=${encodeURIComponent(q)}` : '/customer/items');
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-8 sm:py-10">
      <SEO title="Home | Insanjo" description="Your Insanjo customer home." url="https://insanjo.com/customer/home" />

      {/* Greeting */}
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-[28px]">
          Welcome back{firstName ? `, ${firstName}` : ''}.
        </h1>
        <p className="mt-1 text-sm text-muted sm:text-[15px]">Find products and shops near you.</p>
      </div>

      {/* Search panel */}
      <section className="rounded-xl border border-line bg-surface p-4 sm:p-5">
        <form onSubmit={search} role="search" className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search for an item"
              aria-label="Search for an item"
              className="h-12 w-full rounded-lg border border-line bg-canvas pl-11 pr-3.5 text-[15px] text-ink outline-none transition-colors placeholder:text-faint focus:border-accent focus:ring-2 focus:ring-accent/20"
            />
          </div>
          <button
            type="submit"
            className="inline-flex h-12 shrink-0 items-center justify-center rounded-lg bg-accent px-6 text-sm font-semibold text-white transition-colors hover:bg-accent-ink"
          >
            Search
          </button>
        </form>
        <button
          type="button"
          onClick={openLocationPicker}
          className="mt-3 inline-flex max-w-full items-center gap-1.5 text-sm text-muted transition-colors hover:text-ink"
        >
          <MapPin size={14} className="shrink-0 text-accent" aria-hidden="true" />
          <span className="truncate">
            {locating && !location ? 'Finding your location…' : <>Searching around <span className="font-medium text-ink">{location?.label || 'you'}</span></>}
          </span>
          <span className="shrink-0 font-semibold text-accent">Change</span>
        </button>
      </section>

      {/* Quick actions */}
      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Shortcut to="/customer/stores" icon={Store} title="Discover shops" body="See which shop is closest to you." />
        <Shortcut to="/customer/items" icon={Search} title="Search items" body="Find products in stores near you." />
        <Shortcut
          to="/customer/favorites"
          icon={Heart}
          title="Favorites"
          body="Items and shops you’ve saved."
          meta={favoritesLoading ? ' ' : `${products.length} item${products.length === 1 ? '' : 's'} · ${stores.length} shop${stores.length === 1 ? '' : 's'}`}
        />
        <Shortcut to="/customer/settings#referral" icon={Gift} title="Refer a friend" body="Share your code and invite friends." />
      </div>

      {/* Saved items preview */}
      {!favoritesLoading && products.length > 0 && (
        <section className="mt-10" aria-labelledby="saved-heading">
          <div className="mb-4 flex items-center justify-between">
            <h2 id="saved-heading" className="text-lg font-semibold text-ink">
              Saved items
            </h2>
            <Link to="/customer/favorites" className="text-sm font-semibold text-accent hover:underline">
              View all
            </Link>
          </div>
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
            {products.slice(0, 6).map((item) => (
              <SavedThumb key={item.id} item={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
