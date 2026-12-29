
import { memo, useCallback, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Heart,
  ImageOff,
  MapPin,
  Search,
  Store,
  X,
} from "lucide-react";

import SEO from "../../components/SEO";
import useFavorites from "../../hooks/useFavorites";
import usePriceDisplay from "../../hooks/usePriceDisplay";
import {
  Avatar,
  EmptyState,
  Notice,
  PageHeader,
  PriceToggle,
} from "../../components/customer/ui";
import { cn } from "../../utils/cn";

const TABS = [
  { id: "items", label: "Items" },
  { id: "stores", label: "Shops" },
];

/* ─────────────────────────────────────────────
   REMOVE FAVORITE
───────────────────────────────────────────── */

const RemoveButton = memo(function RemoveButton({
  label,
  onRemove,
}) {
  const [busy, setBusy] = useState(false);

  const handleClick = async (event) => {
    event.preventDefault();
    event.stopPropagation();

    if (busy) return;

    setBusy(true);

    try {
      await onRemove();
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={busy}
      aria-label={`Remove ${label || "item"} from favorites`}
      title="Remove from favorites"
      className={cn(
        "grid h-9 w-9 shrink-0 place-items-center rounded-full",
        "bg-surface/90 text-red-500 shadow-sm backdrop-blur-md",
        "transition-all duration-200",
        "hover:scale-105 hover:bg-red-500/10",
        "active:scale-90 disabled:cursor-wait disabled:opacity-50",
      )}
    >
      {busy ? (
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-red-500/25 border-t-red-500" />
      ) : (
        <Heart
          size={16}
          strokeWidth={2}
          className="fill-current"
          aria-hidden="true"
        />
      )}
    </button>
  );
});

/* ─────────────────────────────────────────────
   PRODUCT CARD
───────────────────────────────────────────── */

const ItemCard = memo(function ItemCard({
  item,
  price,
  onRemove,
}) {
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <article className="group relative min-w-0">
      <Link
        to={`/product/${item.id}`}
        className="block"
        aria-label={`View ${item.name || "product"}`}
      >
        <div
          className={cn(
            "relative isolate overflow-hidden rounded-2xl",
            "bg-accent-soft",
            "aspect-[4/4.5]",
          )}
        >
          {item.image && !imageFailed ? (
            <img
              src={item.image}
              alt={item.name || "Product"}
              loading="lazy"
              decoding="async"
              onError={() => setImageFailed(true)}
              className={cn(
                "h-full w-full object-cover",
                "transition-transform duration-500 ease-out",
                "group-hover:scale-[1.045]",
              )}
            />
          ) : (
            <div className="grid h-full place-items-center text-muted">
              <ImageOff size={28} strokeWidth={1.5} aria-hidden="true" />
            </div>
          )}

          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/20 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
        </div>
      </Link>

      <div className="absolute right-2.5 top-2.5 z-10">
        <RemoveButton
          label={item.name}
          onRemove={onRemove}
        />
      </div>

      <div className="px-0.5 pb-1 pt-3">
        <Link to={`/product/${item.id}`} className="block">
          <p className="line-clamp-2 text-[13px] font-semibold leading-snug text-ink transition-colors group-hover:text-accent sm:text-sm">
            {item.name || "Unnamed item"}
          </p>

          {item.storeName && (
            <p className="mt-1.5 flex items-center gap-1.5 truncate text-[11px] text-muted sm:text-xs">
              <Store
                size={12}
                className="shrink-0"
                aria-hidden="true"
              />
              <span className="truncate">{item.storeName}</span>
            </p>
          )}

          <p className="mt-2 text-sm font-bold tracking-tight text-ink">
            {price}
          </p>
        </Link>
      </div>
    </article>
  );
});

/* ─────────────────────────────────────────────
   STORE ROW
───────────────────────────────────────────── */

const StoreRow = memo(function StoreRow({
  store,
  onRemove,
}) {
  return (
    <article className="group relative min-w-0">
      <Link
        to={`/store/${store.id}`}
        className={cn(
          "flex items-center gap-3.5 rounded-2xl p-3.5",
          "bg-surface transition-all duration-200",
          "hover:bg-ink/[0.025] active:scale-[0.99]",
          "sm:gap-4 sm:p-4",
        )}
      >
        <div className="shrink-0 transition-transform duration-300 group-hover:scale-[1.03]">
          <Avatar
            name={store.name}
            src={store.image || undefined}
            size={52}
          />
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-ink transition-colors group-hover:text-accent">
            {store.name || "Store"}
          </p>

          <p className="mt-1.5 flex items-center gap-1.5 truncate text-xs text-muted">
            <MapPin
              size={13}
              className="shrink-0 text-accent"
              aria-hidden="true"
            />
            <span className="truncate">
              {store.address || "No address available"}
            </span>
          </p>
        </div>

        <ArrowRight
          size={16}
          className="mr-10 shrink-0 text-faint transition-all duration-200 group-hover:translate-x-1 group-hover:text-accent"
          aria-hidden="true"
        />
      </Link>

      <div className="absolute right-3 top-1/2 -translate-y-1/2">
        <RemoveButton
          label={store.name}
          onRemove={onRemove}
        />
      </div>
    </article>
  );
});

/* ─────────────────────────────────────────────
   LOADING SKELETON
───────────────────────────────────────────── */

function GridSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:gap-x-5 sm:gap-y-8 md:grid-cols-3 xl:grid-cols-4">
      {Array.from({ length: 8 }).map((_, index) => (
        <div key={index} className="animate-pulse">
          <div className="aspect-[4/4.5] rounded-2xl bg-line/70" />

          <div className="space-y-2 px-0.5 pt-3">
            <div className="h-3 w-4/5 rounded-full bg-line" />
            <div className="h-3 w-2/5 rounded-full bg-line" />
            <div className="h-3 w-1/3 rounded-full bg-line" />
          </div>
        </div>
      ))}
    </div>
  );
}

/* ─────────────────────────────────────────────
   FAVORITES TABS
───────────────────────────────────────────── */

function FavoriteTabs({
  tab,
  setTab,
  counts,
  loading,
}) {
  return (
    <div
      role="tablist"
      aria-label="Favorites categories"
      className="inline-flex items-center gap-1 rounded-full bg-ink/[0.045] p-1"
    >
      {TABS.map(({ id, label }) => {
        const active = tab === id;

        return (
          <button
            key={id}
            type="button"
            role="tab"
            id={`fav-tab-${id}`}
            aria-selected={active}
            aria-controls={`fav-panel-${id}`}
            onClick={() => setTab(id)}
            className={cn(
              "flex items-center gap-2 rounded-full px-4 py-2",
              "text-xs font-semibold transition-all duration-200 sm:text-sm",
              active
                ? "bg-surface text-ink shadow-[0_2px_8px_rgba(10,30,60,0.08)]"
                : "text-muted hover:text-ink",
            )}
          >
            {label}

            {!loading && (
              <span
                className={cn(
                  "min-w-5 rounded-full px-1.5 py-0.5 text-[10px] tabular-nums",
                  active
                    ? "bg-accent/10 text-accent"
                    : "bg-ink/[0.06] text-muted",
                )}
              >
                {counts[id]}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/* ─────────────────────────────────────────────
   EMPTY FAVORITES
───────────────────────────────────────────── */

function FavoriteEmptyState({ tab }) {
  const isItems = tab === "items";

  return (
    <div className="flex min-h-[340px] flex-col items-center justify-center px-5 py-14 text-center">
      <div className="relative mb-6">
        <div className="absolute inset-0 scale-150 rounded-full bg-accent/10 blur-2xl" />

        <div className="relative grid h-20 w-20 place-items-center rounded-[26px] bg-accent/10 text-accent">
          {isItems ? (
            <Heart size={32} strokeWidth={1.5} />
          ) : (
            <Store size={32} strokeWidth={1.5} />
          )}
        </div>
      </div>

      <h3 className="text-base font-bold tracking-tight text-ink">
        {isItems ? "Your saved finds live here" : "Your favorite shops live here"}
      </h3>

      <p className="mt-2 max-w-xs text-sm leading-relaxed text-muted">
        {isItems
          ? "Found something you love? Save it and come back whenever you're ready."
          : "Save shops you love to keep their products and locations close."}
      </p>

      <Link
        to={isItems ? "/customer/items" : "/customer/stores"}
        className={cn(
          "mt-6 inline-flex items-center gap-2 rounded-full",
          "bg-accent px-5 py-3 text-sm font-semibold text-white",
          "shadow-[0_8px_22px_-10px_rgba(4,67,149,0.55)]",
          "transition-all duration-200",
          "hover:-translate-y-0.5 hover:bg-accent-ink",
          "active:translate-y-0 active:scale-[0.98]",
        )}
      >
        {isItems ? (
          <>
            <Search size={16} />
            Explore items
          </>
        ) : (
          <>
            <Store size={16} />
            Discover shops
          </>
        )}

        <ArrowRight size={15} />
      </Link>
    </div>
  );
}

/* ─────────────────────────────────────────────
   MAIN PAGE
───────────────────────────────────────────── */

export default function Favorites() {
  const [tab, setTab] = useState("items");
  const [removeError, setRemoveError] = useState("");

  const {
    products,
    stores,
    loading,
    error,
    reload,
    remove,
  } = useFavorites();

  const {
    priceOf,
    showConverted,
    setShowConverted,
    targetCurrency,
    hasForeignPrices,
  } = usePriceDisplay(products);

  const counts = useMemo(
    () => ({
      items: products.length,
      stores: stores.length,
    }),
    [products.length, stores.length],
  );

  const handleRemove = useCallback(
    async (type, id) => {
      setRemoveError("");

      try {
        const ok = await remove(type, id);

        if (!ok) {
          setRemoveError(
            "Couldn't remove that favorite. Please try again.",
          );
        }
      } catch {
        setRemoveError(
          "Something went wrong. Please try again.",
        );
      }
    },
    [remove],
  );

  const productCards = useMemo(
    () =>
      products.map((item) => ({
        item,
        price: priceOf(item),
      })),
    [products, priceOf],
  );

  const isItems = tab === "items";

  return (
    <div className="mx-auto max-w-6xl px-4 pb-10 pt-6 sm:px-8 sm:pb-14 sm:pt-9">
      <SEO
        title="Favorites | Insanjo"
        description="Items and shops you saved on Insanjo."
        url="https://insanjo.com/customer/favorites"
      />

      <PageHeader
        title="Favorites"
        description="All the good finds you've saved, in one place."
        action={
          isItems && hasForeignPrices ? (
            <PriceToggle
              showConverted={showConverted}
              onChange={setShowConverted}
              currency={targetCurrency}
            />
          ) : null
        }
      />

      {/* Category navigation */}
      <div className="mb-7 mt-7 flex flex-wrap items-center justify-between gap-3">
        <FavoriteTabs
          tab={tab}
          setTab={setTab}
          counts={counts}
          loading={loading}
        />

        {!loading && (
          <p className="hidden text-xs text-muted sm:block">
            {isItems
              ? `${products.length} saved ${products.length === 1 ? "item" : "items"}`
              : `${stores.length} saved ${stores.length === 1 ? "shop" : "shops"}`}
          </p>
        )}
      </div>

      {/* Feedback */}
      <Notice className="mb-4">
        {removeError}
      </Notice>

      {error && !loading && (
        <Notice className="mb-4">
          <span>{error}</span>{" "}
          <button
            type="button"
            onClick={reload}
            className="font-semibold underline underline-offset-2"
          >
            Try again
          </button>
        </Notice>
      )}

      {/* Active tab content */}
      <div
        role="tabpanel"
        id={`fav-panel-${tab}`}
        aria-labelledby={`fav-tab-${tab}`}
      >
        {loading ? (
          <GridSkeleton />
        ) : isItems ? (
          products.length === 0 ? (
            <FavoriteEmptyState tab="items" />
          ) : (
            <div className="grid grid-cols-2 gap-x-3 gap-y-7 sm:gap-x-5 sm:gap-y-9 md:grid-cols-3 xl:grid-cols-4">
              {productCards.map(({ item, price }) => (
                <ItemCard
                  key={item.id}
                  item={item}
                  price={price}
                  onRemove={() =>
                    handleRemove("product", item.id)
                  }
                />
              ))}
            </div>
          )
        ) : stores.length === 0 ? (
          <FavoriteEmptyState tab="stores" />
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {stores.map((store) => (
              <StoreRow
                key={store.id}
                store={store}
                onRemove={() =>
                  handleRemove("store", store.id)
                }
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
