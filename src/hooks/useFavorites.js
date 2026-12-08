import { useCallback, useEffect, useState } from "react";
import { deleteFavorite, getFavoritedProducts, getFavoritedStores, markFavorite } from "../services/store";
import { getCurrencyCode } from "../utils/vendor/currency";

/*
 * Customer favourites, saved on the server (Android: favorite tab).
 *   GET    /customers/favorites/products  → [{ product: {...} }]
 *   GET    /customers/favorites/stores    → [{ business: {...} }]
 *   POST   /customers/favorites           { itemPublicId, type: 'product' | 'store' }
 *   DELETE /customers/favorites/:type/:id
 * Stores are addressed by their public id (ven_…), products by prod_… ids.
 */

const asList = (data) =>
  Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : Array.isArray(data?.favorites) ? data.favorites : [];

export const normalizeFavoriteProduct = (entry) => {
  const p = entry?.product ?? entry ?? {};
  return {
    id: p.publicId ?? p.id ?? entry?.itemPublicId,
    name: String(p.name ?? p.itemName ?? "").trim(),
    description: p.description || "",
    image: p.image ?? p.product_image ?? "",
    price: Number(p.price ?? p.selling_price) || 0,
    currency: getCurrencyCode(p.currency, p.currencySymbol, p.baseCurrency),
    storeName: String(entry?.business?.name ?? entry?.business?.businessName ?? p.businessName ?? "").trim(),
  };
};

export const normalizeFavoriteStore = (entry) => {
  const b = entry?.business ?? entry ?? {};
  return {
    id: b.publicId ?? b.id,
    name: String(b.name ?? b.businessName ?? "").trim(),
    address: b.address ?? b.businessAddress ?? "",
    image: b.profileImage ?? b.businessProfileImage ?? "",
  };
};

/** Add (`save = true`) or remove a favourite. Resolves true on success. */
export async function setFavorite(type, id, save) {
  const { success } = save ? await markFavorite(id, type) : await deleteFavorite(id, type);
  return success;
}

/** Loads both favourite lists and removes entries optimistically. */
export default function useFavorites() {
  const [products, setProducts] = useState([]);
  const [stores, setStores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const reload = useCallback(async () => {
    setLoading(true);
    setError("");
    const [productsRes, storesRes] = await Promise.all([getFavoritedProducts(), getFavoritedStores()]);
    if (productsRes.success) setProducts(asList(productsRes.data).map(normalizeFavoriteProduct).filter((p) => p.id));
    if (storesRes.success) setStores(asList(storesRes.data).map(normalizeFavoriteStore).filter((s) => s.id));
    if (!productsRes.success || !storesRes.success) {
      setError(
        (typeof productsRes.data === "string" && !productsRes.success && productsRes.data) ||
          (typeof storesRes.data === "string" && !storesRes.success && storesRes.data) ||
          "Couldn't load your favorites.",
      );
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  /** Removes a favourite; puts it back if the server refuses. Resolves true on success. */
  const remove = useCallback(
    async (type, id) => {
      const [list, setList] = type === "store" ? [stores, setStores] : [products, setProducts];
      const previous = list;
      setList(list.filter((entry) => entry.id !== id));
      const ok = await setFavorite(type, id, false);
      if (!ok) setList(previous);
      return ok;
    },
    [products, stores],
  );

  return { products, stores, loading, error, reload, remove };
}
