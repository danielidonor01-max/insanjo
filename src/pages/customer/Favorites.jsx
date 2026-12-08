import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Heart, ImageOff, MapPin, Search, Store } from "lucide-react";
import SEO from "../../components/SEO";
import useFavorites from "../../hooks/useFavorites";
import usePriceDisplay from "../../hooks/usePriceDisplay";
import { Avatar, EmptyState, Notice, PageHeader, PriceToggle } from "../../components/customer/ui";
import { cn } from "../../utils/cn";

const TABS = [
  { id: "items", label: "Items" },
  { id: "stores", label: "Shops" },
];

function RemoveButton({ label, onRemove }) {
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      onClick={async (e) => {
        e.preventDefault();
        e.stopPropagation();
        setBusy(true);
        await onRemove();
        setBusy(false);
      }}
      disabled={busy}
      aria-label={`Remove ${label} from favorites`}
      title="Remove from favorites"
      className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-red-500/30 bg-surface/90 text-red-500 backdrop-blur transition-colors hover:bg-red-500/10 disabled:opacity-50"
    >
      <Heart size={16} className="fill-current" aria-hidden="true" />
    </button>
  );
}

function ItemCard({ item, price, onRemove }) {
  const [imageFailed, setImageFailed] = useState(false);
  return (
    <Link
      to={`/product/${item.id}`}
      className="group relative flex flex-col overflow-hidden rounded-xl border border-line bg-surface transition-colors hover:border-ink/25"
    >
      <div className="aspect-4/3 bg-accent-soft">
        {item.image && !imageFailed ? (
          <img src={item.image} alt="" loading="lazy" onError={() => setImageFailed(true)} className="h-full w-full object-cover" />
        ) : (
          <div className="grid h-full place-items-center text-muted">
            <ImageOff size={26} strokeWidth={1.6} aria-hidden="true" />
          </div>
        )}
      </div>
      <div className="absolute right-3 top-3">
        <RemoveButton label={item.name} onRemove={onRemove} />
      </div>
      <div className="flex flex-1 flex-col gap-1 p-4">
        <p className="line-clamp-2 text-sm font-semibold text-ink">{item.name || "Unnamed item"}</p>
        {item.storeName && (
          <p className="flex items-center gap-1.5 truncate text-xs text-muted">
            <Store size={12} aria-hidden="true" className="shrink-0" />
            <span className="truncate">{item.storeName}</span>
          </p>
        )}
        <p className="mt-auto pt-2 text-sm font-semibold text-ink">{price}</p>
      </div>
    </Link>
  );
}

function StoreRow({ store, onRemove }) {
  return (
    <Link
      to={`/store/${store.id}`}
      className="flex items-center gap-4 rounded-xl border border-line bg-surface p-4 transition-colors hover:border-ink/25"
    >
      <Avatar name={store.name} src={store.image || undefined} size={48} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-ink">{store.name || "Store"}</p>
        <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-muted">
          <MapPin size={12} aria-hidden="true" className="shrink-0" />
          <span className="truncate">{store.address || "No address available"}</span>
        </p>
      </div>
      <RemoveButton label={store.name} onRemove={onRemove} />
    </Link>
  );
}

function GridSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="animate-pulse overflow-hidden rounded-xl border border-line bg-surface">
          <div className="aspect-4/3 bg-line" />
          <div className="space-y-2 p-4">
            <div className="h-3 w-3/4 rounded bg-line" />
            <div className="h-3 w-1/3 rounded bg-line" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function Favorites() {
  const [tab, setTab] = useState("items");
  const { products, stores, loading, error, reload, remove } = useFavorites();
  const { priceOf, showConverted, setShowConverted, targetCurrency, hasForeignPrices } = usePriceDisplay(products);
  const [removeError, setRemoveError] = useState("");

  const counts = useMemo(() => ({ items: products.length, stores: stores.length }), [products, stores]);

  const handleRemove = async (type, id) => {
    setRemoveError("");
    const ok = await remove(type, id);
    if (!ok) setRemoveError("Couldn't remove that favorite. Please try again.");
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-8 sm:py-10">
      <SEO title="Favorites | Insanjo" description="Items and shops you saved on Insanjo." url="https://insanjo.com/customer/favorites" />
      <PageHeader
        title="Favorites"
        description="Items and shops you’ve saved."
        action={
          tab === "items" && hasForeignPrices ? (
            <PriceToggle showConverted={showConverted} onChange={setShowConverted} currency={targetCurrency} />
          ) : null
        }
      />

      <div role="tablist" aria-label="Favorites" className="mb-6 flex gap-1 border-b border-line">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`fav-tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls={`fav-panel-${t.id}`}
            onClick={() => setTab(t.id)}
            className={cn(
              "-mb-px border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors",
              tab === t.id ? "border-accent text-accent" : "border-transparent text-muted hover:text-ink",
            )}
          >
            {t.label}
            {!loading && <span className="ml-1.5 text-xs font-medium text-faint">{counts[t.id]}</span>}
          </button>
        ))}
      </div>

      <Notice className="mb-4">{removeError}</Notice>
      {error && !loading && (
        <Notice className="mb-4">
          {error}{" "}
          <button type="button" onClick={reload} className="font-semibold underline">
            Try again
          </button>
        </Notice>
      )}

      <div role="tabpanel" id={`fav-panel-${tab}`} aria-labelledby={`fav-tab-${tab}`}>
        {loading ? (
          <GridSkeleton />
        ) : tab === "items" ? (
          products.length === 0 ? (
            <EmptyState
              icon={Heart}
              title="No favorited items yet."
              body="Tap the heart on any item to save it here."
              action={
                <Link
                  to="/customer/items"
                  className="inline-flex items-center gap-2 rounded-full bg-accent px-4 py-2.5 text-sm font-semibold text-white hover:bg-accent-ink"
                >
                  <Search size={15} aria-hidden="true" /> Search items
                </Link>
              }
            />
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
              {products.map((item) => (
                <ItemCard key={item.id} item={item} price={priceOf(item)} onRemove={() => handleRemove("product", item.id)} />
              ))}
            </div>
          )
        ) : stores.length === 0 ? (
          <EmptyState icon={Store} title="No favorited stores yet." body="Tap the heart on any store to save it here." />
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {stores.map((store) => (
              <StoreRow key={store.id} store={store} onRemove={() => handleRemove("store", store.id)} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
