import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { MapContainer, TileLayer, Marker } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { AnimatePresence, motion } from "framer-motion";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  ChevronRight,
  ImageOff,
  Loader2,
  Locate,
  MapPin,
  PackageSearch,
  Search,
  Sparkles,
  Store,
  X,
} from "lucide-react";
import SEO from "../components/SEO";
import Logo from "../components/Logo";
import { CameraController, makeStoreIcon, makeUserIcon } from "./FindStores";
import useBrowserLocation from "../hooks/useBrowserLocation";
import usePriceDisplay from "../hooks/usePriceDisplay";
import { PriceToggle } from "../components/customer/ui";
import { searchItems } from "../services/store";
import { getCurrencyCode } from "../utils/vendor/currency";

/* The API rejects shorter queries ("Search query must be at least 3 characters"). */
const MIN_QUERY_LENGTH = 3;
/* Same debounce as the Android item search. */
const SEARCH_DEBOUNCE_MS = 600;
const DESKTOP_QUERY = "(min-width: 1024px)";

/* `items` and `suggestions` come back in different shapes; give them one. */
const normalizeItem = (i) => ({
  id: i.itemPublicId,
  name: (i.name || "").trim(),
  image: i.image || "",
  price: Number(i.price) || 0,
  currency: getCurrencyCode(i.currency, i.currencySymbol),
  storeId: i.businessPublicId,
  storeName: (i.businessName || "").trim(),
  distance: Number(i.distance),
});

const normalizeSuggestion = (s) => ({
  id: s.productPublicId,
  name: (s.itemName || "").trim(),
  image: s.product_image || "",
  price: Number(s.selling_price ?? s.price) || 0,
  currency: getCurrencyCode(s.baseCurrency, s.currency),
  storeId: s.businessPublicId,
  storeName: (s.businessName || "").trim(),
  distance: Number(s.distance),
  reason: s.suggestionReason,
});

/* "same_category" -> "Same category" (as on Android) */
const formatReason = (reason) => {
  if (!reason) return "Picked for you";
  const text = reason.replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
  return text.charAt(0).toUpperCase() + text.slice(1);
};

const formatDistance = (km) => (Number.isFinite(km) ? `${km.toFixed(1)} km` : "");

const EMPTY_RESULTS = { items: [], suggestions: [] };

/* True at desktop widths. The map is only mounted then: Leaflet crashes
   animating a map inside a hidden (zero-size) container. */
const desktopMedia = typeof window !== "undefined" ? window.matchMedia(DESKTOP_QUERY) : null;
const subscribeDesktop = (cb) => {
  desktopMedia?.addEventListener("change", cb);
  return () => desktopMedia?.removeEventListener("change", cb);
};
const useIsDesktop = () =>
  useSyncExternalStore(subscribeDesktop, () => Boolean(desktopMedia?.matches), () => false);

/* Product photo with a placeholder when missing or broken */
function ItemImage({ src, alt, className, iconSize = 20 }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <div className={`grid place-items-center bg-accent-soft text-muted ${className}`}>
        <ImageOff size={iconSize} strokeWidth={1.6} aria-hidden="true" />
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
    />
  );
}

function ItemSearch({ query, onQueryChange, loading }) {
  return (
    <div className="flex items-center gap-2.5 rounded-full border border-line bg-surface/95 px-4 py-2.5 shadow-lg backdrop-blur focus-within:border-accent dark:bg-surface">
      {loading ? (
        <Loader2 size={18} className="animate-spin text-muted" aria-hidden="true" />
      ) : (
        <Search size={18} className="text-muted" aria-hidden="true" />
      )}
      <input
        type="search"
        value={query}
        onChange={(e) => onQueryChange(e.target.value)}
        placeholder="Search items…"
        aria-label="Search items"
        autoComplete="off"
        enterKeyHint="search"
        className="flex-1 bg-transparent text-sm text-ink placeholder:text-faint outline-none [&::-webkit-search-cancel-button]:hidden"
      />
      {query && (
        <button
          type="button"
          onClick={() => onQueryChange("")}
          aria-label="Clear search"
          className="grid h-6 w-6 place-items-center rounded-full bg-line text-muted hover:text-ink"
        >
          <X size={14} />
        </button>
      )}
    </div>
  );
}

function SuggestionCard({ item, price, onOpen }) {
  return (
    <button
      type="button"
      onClick={() => onOpen(item)}
      aria-label={`View ${item.name}`}
      className="group w-44 shrink-0 overflow-hidden rounded-2xl border border-line bg-surface text-left transition-colors hover:border-accent"
    >
      <div className="relative h-28">
        <ItemImage src={item.image} alt="" className="h-full w-full" iconSize={24} />
        <span className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full bg-black/55 text-white">
          <ChevronRight size={15} aria-hidden="true" />
        </span>
      </div>
      <div className="space-y-1.5 p-3">
        <span className="inline-flex max-w-full items-center gap-1 rounded-md bg-accent-soft px-1.5 py-0.5 text-[11px] font-medium text-accent">
          <Sparkles size={11} aria-hidden="true" className="shrink-0" />
          <span className="truncate">{formatReason(item.reason)}</span>
        </span>
        <p className="line-clamp-2 min-h-10 text-sm font-semibold leading-5 text-ink">{item.name}</p>
        <p className="flex items-center gap-1 truncate text-xs text-muted">
          <Store size={12} aria-hidden="true" className="shrink-0" />
          <span className="truncate">{item.storeName || "Local store"}</span>
        </p>
        <p className="truncate text-sm font-semibold text-ink">{price}</p>
        {formatDistance(item.distance) && (
          <p className="flex items-center gap-1 text-xs text-muted">
            <MapPin size={12} aria-hidden="true" /> {formatDistance(item.distance)}
          </p>
        )}
      </div>
    </button>
  );
}

function ItemRow({ item, price, active, onOpen }) {
  return (
    <button
      type="button"
      onClick={() => onOpen(item)}
      aria-pressed={active}
      className={`flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition-colors ${
        active ? "border-accent bg-accent-soft" : "border-line bg-surface hover:border-accent/60"
      }`}
    >
      <ItemImage src={item.image} alt="" className="h-18 w-18 shrink-0 rounded-xl" />
      <div className="min-w-0 flex-1">
        <p className="line-clamp-2 text-sm font-semibold text-ink">{item.name}</p>
        <p className="mt-1 flex items-center gap-1.5 truncate text-xs text-muted">
          <Store size={13} aria-hidden="true" className="shrink-0" />
          <span className="truncate">{item.storeName}</span>
        </p>
        {formatDistance(item.distance) && (
          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted">
            <MapPin size={13} aria-hidden="true" className="shrink-0" />
            {formatDistance(item.distance)} away
          </p>
        )}
        <p className="mt-1.5 text-sm font-semibold text-ink">{price}</p>
      </div>
      <ChevronRight size={18} aria-hidden="true" className="shrink-0 text-muted" />
    </button>
  );
}

function ResultsSkeleton() {
  return Array.from({ length: 4 }).map((_, i) => (
    <div key={i} className="flex animate-pulse items-center gap-3 rounded-2xl border border-line bg-surface p-3">
      <div className="h-18 w-18 shrink-0 rounded-xl bg-line" />
      <div className="flex-1 space-y-2">
        <div className="h-3 w-3/4 rounded bg-line" />
        <div className="h-2.5 w-1/2 rounded bg-line" />
        <div className="h-2.5 w-1/3 rounded bg-line" />
      </div>
    </div>
  ));
}

function EmptyState({ icon: Icon, title, body }) {
  return (
    <div className="rounded-2xl border border-dashed border-line bg-surface/50 p-6 text-center">
      <Icon size={20} className="mx-auto text-faint" aria-hidden="true" />
      <p className="mt-2 text-sm font-medium text-ink">{title}</p>
      {body && <p className="mt-1 text-xs text-muted">{body}</p>}
    </div>
  );
}

/**
 * Item search (/items). The customer dashboard embeds it with `embedded`,
 * `origin` ({ lat, lng } to search around), `originLabel` and
 * `onChangeLocation`, the same props as FindStores.
 */
export default function FindItems({ embedded = false, origin = null, originLabel = "", onChangeLocation } = {}) {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const isDesktop = useIsDesktop();
  const browserLocation = useBrowserLocation({ enabled: !origin });
  const coords = origin || browserLocation.coords;
  const locationError = origin ? "" : browserLocation.error;
  const isFallback = origin ? false : browserLocation.isFallback;

  const [query, setQuery] = useState(() => searchParams.get("q") || "");
  const [debouncedQuery, setDebouncedQuery] = useState(() => (searchParams.get("q") || "").trim());
  const [results, setResults] = useState(EMPTY_RESULTS);
  const [status, setStatus] = useState("idle"); // idle | loading | done | error
  const [searchError, setSearchError] = useState("");
  const [stores, setStores] = useState({}); // publicId -> nearby-businesses entry
  const [selected, setSelected] = useState(null);
  const [center, setCenter] = useState(null);
  const [zoom, setZoom] = useState(14);

  /* Prices: Original, or the customer's currency (Android: userStore.currency), else NGN */
  const allResults = useMemo(() => [...results.items, ...results.suggestions], [results]);
  const { priceOf, showConverted, setShowConverted, targetCurrency, hasForeignPrices } = usePriceDisplay(allResults);

  /* Centre the map on the user once located */
  useEffect(() => {
    if (!coords) return;
    setCenter(coords);
    setZoom(isFallback ? 10 : 13);
  }, [coords, isFallback]);

  /* Debounce typing, and keep ?q= in the URL so results survive reload/back */
  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query.trim()), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [query]);

  const urlQuery = searchParams.get("q") || "";
  useEffect(() => {
    if (debouncedQuery === urlQuery) return;
    setSearchParams(debouncedQuery ? { q: debouncedQuery } : {}, { replace: true });
  }, [debouncedQuery, urlQuery, setSearchParams]);

  /* Search items around the user */
  useEffect(() => {
    if (!coords) return;
    setSelected(null);
    if (debouncedQuery.length < MIN_QUERY_LENGTH) {
      setResults(EMPTY_RESULTS);
      setStatus("idle");
      return;
    }
    let cancelled = false;
    setStatus("loading");
    setSearchError("");
    searchItems(debouncedQuery, coords.lat, coords.lng).then(({ success, data }) => {
      if (cancelled) return;
      if (!success) {
        setResults(EMPTY_RESULTS);
        setSearchError(typeof data === "string" ? data : "Couldn't search items. Please try again.");
        setStatus("error");
        return;
      }
      setResults({
        items: (Array.isArray(data?.items) ? data.items : []).map(normalizeItem).filter((i) => i.id),
        suggestions: (Array.isArray(data?.suggestions) ? data.suggestions : [])
          .map(normalizeSuggestion)
          .filter((i) => i.id),
      });
      setStatus("done");
    });
    return () => {
      cancelled = true;
    };
  }, [debouncedQuery, coords]);

  /* Item results carry no coordinates; the nearby store list does. */
  useEffect(() => {
    if (!coords) return;
    let cancelled = false;
    fetch(
      `https://api.insanjo.com/pages/nearby-businesses?latitude=${coords.lat}&longitude=${coords.lng}&radius=500`,
    )
      .then((res) => res.json())
      .then((json) => {
        if (cancelled || !Array.isArray(json.businesses)) return;
        const byId = {};
        json.businesses.forEach((b) => {
          const lat = Number(b.latitude);
          const lng = Number(b.longitude);
          if (!b.publicId || !Number.isFinite(lat) || !Number.isFinite(lng)) return;
          byId[b.publicId] = { lat, lng, isOpenNow: Boolean(b.isOpenNow) };
        });
        setStores(byId);
      })
      .catch((err) => console.error("Failed to load nearby stores:", err));
    return () => {
      cancelled = true;
    };
  }, [coords]);

  /* One map pin per store that has a matching item */
  const pins = useMemo(() => {
    const seen = new Map();
    [...results.items, ...results.suggestions].forEach((item) => {
      const store = stores[item.storeId];
      if (store && !seen.has(item.storeId)) seen.set(item.storeId, { ...store, item });
    });
    return [...seen.entries()].map(([storeId, pin]) => ({ storeId, ...pin }));
  }, [results, stores]);

  const selectItem = (item) => {
    setSelected(item);
    const store = stores[item.storeId];
    if (store) {
      setCenter({ lat: store.lat, lng: store.lng });
      setZoom(15);
    }
  };

  /* Desktop shows the item on the map; phones go straight to the product (as on Android). */
  const openItem = (item) => {
    if (isDesktop) selectItem(item);
    else navigate(`/product/${item.id}`);
  };

  const backToMe = () => {
    if (!coords) return;
    setSelected(null);
    setCenter({ ...coords });
    setZoom(13);
  };

  const goBack = () => (location.key !== "default" ? navigate(-1) : navigate("/"));

  const searching = status === "loading" || (query.trim() !== debouncedQuery && query.trim().length >= MIN_QUERY_LENGTH);
  const hasResults = results.items.length > 0 || results.suggestions.length > 0;
  const showPriceToggle = hasResults && hasForeignPrices;

  /* ── Results panel (sidebar on desktop, the whole page on phones) ── */
  const resultsPanel = (() => {
    if (!coords) {
      return (
        <div className="flex flex-col items-center py-16 text-center">
          <Loader2 size={28} className="animate-spin text-accent" strokeWidth={1.5} />
          <p className="mt-3 text-sm text-muted">Finding you…</p>
        </div>
      );
    }
    if (status === "loading" && !hasResults) {
      return <div className="space-y-2">{ResultsSkeleton()}</div>;
    }
    if (debouncedQuery.length < MIN_QUERY_LENGTH) {
      return (
        <EmptyState
          icon={PackageSearch}
          title={query.trim() ? "Keep typing…" : "What are you looking for?"}
          body={
            query.trim()
              ? `Type at least ${MIN_QUERY_LENGTH} characters to search.`
              : "Search for an item to see which stores near you have it."
          }
        />
      );
    }
    if (status === "error") {
      return <EmptyState icon={PackageSearch} title="Something went wrong" body={searchError} />;
    }

    return (
      <div className={`space-y-6 transition-opacity ${searching ? "opacity-60" : ""}`}>
        {results.suggestions.length > 0 && (
          <section aria-labelledby="picked-heading">
            <h2 id="picked-heading" className="text-sm font-semibold text-ink">
              Picked for you
            </h2>
            <p className="text-xs text-muted">More products worth checking out</p>
            <div className="-mx-4 mt-3 flex gap-3 overflow-x-auto px-4 pb-1 scrollbar-thin">
              {results.suggestions.map((item) => (
                <SuggestionCard key={item.id} item={item} price={priceOf(item)} onOpen={openItem} />
              ))}
            </div>
          </section>
        )}

        <section aria-labelledby="results-heading">
          <h2 id="results-heading" className="text-sm font-semibold text-ink">
            Search results
          </h2>
          <p className="text-xs text-muted">Products available from nearby stores</p>
          <div className="mt-3 space-y-2">
            {results.items.length === 0 ? (
              <EmptyState
                icon={PackageSearch}
                title="No items found"
                body="Try another search to discover products near you."
              />
            ) : (
              results.items.map((item) => (
                <ItemRow
                  key={item.id}
                  item={item}
                  price={priceOf(item)}
                  active={selected?.id === item.id}
                  onOpen={openItem}
                />
              ))
            )}
          </div>
        </section>
      </div>
    );
  })();

  const selectedStore = selected ? stores[selected.storeId] : null;

  return (
    <>
      <SEO
        title="Find Items Near You | Insanjo"
        description="Search for products and see which stores around you have them, with prices and distance."
        url="https://insanjo.com/items"
      />
      <style>{`
        @keyframes insanjoPulse {
          0% { transform: scale(0.6); opacity: 0.9; }
          70% { transform: scale(2.1); opacity: 0; }
          100% { transform: scale(2.1); opacity: 0; }
        }
        .insanjo-store-icon, .insanjo-user-icon { background: transparent; border: none; }
      `}</style>

      <div className={`flex w-full overflow-hidden bg-surface ${embedded ? "h-full" : "h-dvh"}`}>
        {/* ── Results (full width on phones, sidebar on desktop) ── */}
        <aside className="flex min-h-0 w-full flex-col bg-canvas lg:w-105 lg:shrink-0 lg:border-r lg:border-line xl:w-120">
          <div
            className={`items-center gap-3 border-b border-line px-4 py-3 sm:px-5 ${
              embedded ? "hidden lg:flex" : "flex pt-[max(0.75rem,env(safe-area-inset-top))]"
            }`}
          >
            {embedded ? (
              <div className="flex min-w-0 items-center gap-2">
                <MapPin size={16} className="shrink-0 text-accent" aria-hidden="true" />
                <span className="truncate text-sm font-semibold text-ink">{originLabel || "Your location"}</span>
                {onChangeLocation && (
                  <button
                    type="button"
                    onClick={onChangeLocation}
                    className="shrink-0 text-xs font-semibold text-accent hover:underline"
                  >
                    Change
                  </button>
                )}
              </div>
            ) : (
              <>
                <button
                  type="button"
                  onClick={goBack}
                  aria-label="Go back"
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-line text-muted transition-colors hover:bg-accent-soft hover:text-ink"
                >
                  <ArrowLeft size={17} />
                </button>
                <Logo height={22} />
              </>
            )}
            <Link
              to={embedded ? "/customer/stores" : "/stores"}
              className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-xs font-medium text-muted transition-colors hover:border-accent hover:text-accent"
            >
              <Store size={13} aria-hidden="true" />
              Find stores
            </Link>
          </div>

          <div className="border-b border-line p-4">
            <h1 className="sr-only">Find items around me</h1>
            <ItemSearch query={query} onQueryChange={setQuery} loading={searching} />
            {locationError && (
              <p className="mt-2 flex items-center gap-1.5 px-1 text-xs text-muted">
                <MapPin size={12} aria-hidden="true" className="shrink-0" /> {locationError}
              </p>
            )}
          </div>

          {hasResults && (
            <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-2.5">
              <p className="text-xs text-muted" aria-live="polite">
                {results.items.length} result{results.items.length === 1 ? "" : "s"} found
                {results.suggestions.length > 0 && ` · ${results.suggestions.length} suggestions`}
              </p>
              {showPriceToggle && (
                <PriceToggle showConverted={showConverted} onChange={setShowConverted} currency={targetCurrency} />
              )}
            </div>
          )}

          <div className="min-h-0 flex-1 overflow-y-auto p-4">{resultsPanel}</div>
        </aside>

        {/* ── Map (desktop only) ── */}
        {isDesktop && (
        <div className="relative min-w-0 flex-1">
          {coords && center ? (
            <MapContainer
              center={center}
              zoom={zoom}
              zoomControl={false}
              className="z-0 h-full w-full"
              attributionControl={false}
            >
              <TileLayer
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              />
              <CameraController center={center} zoom={zoom} />
              <Marker position={[coords.lat, coords.lng]} icon={makeUserIcon()} zIndexOffset={1000} />
              {pins.map((pin) => (
                <Marker
                  key={pin.storeId}
                  position={[pin.lat, pin.lng]}
                  icon={makeStoreIcon(pin.isOpenNow)}
                  title={pin.item.storeName}
                  eventHandlers={{
                    click: () =>
                      selectItem(
                        selected?.storeId === pin.storeId
                          ? selected
                          : results.items.find((i) => i.storeId === pin.storeId) || pin.item,
                      ),
                  }}
                  zIndexOffset={pin.storeId === selected?.storeId ? 900 : 10}
                />
              ))}
            </MapContainer>
          ) : (
            <div className="flex h-full items-center justify-center">
              <Loader2 size={34} className="animate-spin text-accent" strokeWidth={1.5} />
            </div>
          )}

          {coords && !selected && (
            <button
              type="button"
              onClick={backToMe}
              aria-label="Back to my location"
              className="absolute bottom-6 right-6 z-20 grid h-12 w-12 place-items-center rounded-full bg-accent text-white shadow-[0_10px_24px_-8px_rgba(6,111,242,0.7)] transition-transform hover:scale-105 active:scale-95"
            >
              <Locate size={19} />
            </button>
          )}

          {/* Selected item card */}
          <AnimatePresence>
            {selected && (
              <motion.div
                key={selected.id}
                initial={{ opacity: 0, y: 40 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 40 }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                className="absolute bottom-6 right-6 z-30 w-[min(30rem,calc(100%-3rem))]"
              >
                <div className="relative rounded-3xl border border-line bg-surface p-5 shadow-2xl">
                  <button
                    type="button"
                    onClick={() => setSelected(null)}
                    aria-label="Close"
                    className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full text-muted transition-colors hover:bg-line hover:text-ink"
                  >
                    <X size={16} />
                  </button>
                  <div className="flex items-center gap-4 pr-6">
                    <ItemImage src={selected.image} alt="" className="h-16 w-16 shrink-0 rounded-xl" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-base font-semibold text-ink">{selected.name}</p>
                      <p className="mt-0.5 truncate text-sm text-muted">{selected.storeName}</p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium">
                        <span className="text-sm font-semibold text-ink">{priceOf(selected)}</span>
                        {selectedStore && (
                          <span
                            className={`inline-flex items-center gap-1.5 ${selectedStore.isOpenNow ? "text-emerald-600" : "text-muted"}`}
                          >
                            <span
                              className={`h-2 w-2 rounded-full ${selectedStore.isOpenNow ? "bg-emerald-500" : "bg-faint"}`}
                            />
                            {selectedStore.isOpenNow ? "Open now" : "Closed"}
                          </span>
                        )}
                      </div>
                    </div>
                    {formatDistance(selected.distance) && (
                      <div className="flex shrink-0 items-center gap-1 rounded-full bg-cyan/70 px-3 py-1.5">
                        <MapPin size={13} className="text-ink" />
                        <span className="text-xs font-semibold text-ink">{formatDistance(selected.distance)}</span>
                      </div>
                    )}
                  </div>
                  {!selectedStore && (
                    <p className="mt-3 text-xs text-muted">This store’s location isn’t available on the map.</p>
                  )}
                  <div className="mt-5 flex items-center gap-2">
                    {selected.storeId && (
                      <Link
                        to={`/store/${selected.storeId}`}
                        className="inline-flex flex-1 items-center justify-center gap-2 rounded-full border border-line py-2.5 text-sm font-medium text-muted transition-colors hover:border-accent hover:text-accent"
                      >
                        <Store size={15} />
                        View store
                      </Link>
                    )}
                    <Link
                      to={`/product/${selected.id}`}
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-accent py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-ink"
                    >
                      View item
                    </Link>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        )}
      </div>
    </>
  );
}
