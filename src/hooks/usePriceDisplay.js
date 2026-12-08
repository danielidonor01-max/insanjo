import { useCallback, useEffect, useState } from "react";
import { getCurrencyRate } from "./useCurrency";
import { useAuth } from "./useAuth";
import { formatCurrency, getCurrencyCode } from "../utils/vendor/currency";

/**
 * Prices shown either as listed ("Original") or converted to the customer's
 * currency (Android: userStore.currency, NGN when unknown), as on the Android
 * item search and favorites screens. Rates come from the public /pages/convert.
 *
 * `items` need { price, currency }.
 */
export default function usePriceDisplay(items) {
  const { user, role } = useAuth();
  const targetCurrency = role === "customer" ? getCurrencyCode(user?.currency) : "NGN";
  const [showConverted, setShowConverted] = useState(true);
  const [rates, setRates] = useState({});

  useEffect(() => {
    const currencies = new Set(items.map((i) => i.currency).filter((c) => c && c !== targetCurrency));
    let cancelled = false;
    currencies.forEach((c) => {
      getCurrencyRate(c, targetCurrency).then((rate) => {
        if (!cancelled && rate) setRates((prev) => ({ ...prev, [`${c}_${targetCurrency}`]: rate }));
      });
    });
    return () => {
      cancelled = true;
    };
  }, [items, targetCurrency]);

  const priceOf = useCallback(
    (item) => {
      if (showConverted) {
        if (item.currency === targetCurrency) return formatCurrency(item.price, targetCurrency);
        const rate = rates[`${item.currency}_${targetCurrency}`];
        if (rate) return formatCurrency(item.price * rate, targetCurrency);
      }
      return formatCurrency(item.price, item.currency);
    },
    [rates, showConverted, targetCurrency],
  );

  const hasForeignPrices = items.some((i) => i.currency && i.currency !== targetCurrency);

  return { priceOf, showConverted, setShowConverted, targetCurrency, hasForeignPrices };
}
