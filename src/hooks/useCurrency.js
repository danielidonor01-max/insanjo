
import {
  useCallback,
  useEffect,
  useMemo,
  useSyncExternalStore,
} from "react";

import { formatCurrency as formatCurrencyValue } from "../utils/vendor/currency";
import api from "../services/webApi";

// Shared currency state across all components using this hook.
let currencyState = {
  displayCurrency: "NGN",
  loading: true,
};

const listeners = new Set();
const rateCache = new Map();

let currencyRequest = null;

function notifyCurrencyChange() {
  listeners.forEach((listener) => listener());
}

function updateCurrencyState(updates) {
  currencyState = {
    ...currencyState,
    ...updates,
  };

  notifyCurrencyChange();
}

function subscribe(listener) {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

function getCurrencySnapshot() {
  return currencyState;
}

// Fetch the user's saved display currency.
async function fetchDisplayCurrency() {
  if (currencyRequest) return currencyRequest;

  currencyRequest = (async () => {
    try {
      const response = await api.get("/pages/currency");

      const savedCurrency =
        response.data?.currency ||
        response.data?.data?.currency;

      updateCurrencyState({
        displayCurrency: savedCurrency?.toUpperCase() || "NGN",
        loading: false,
      });

      return currencyState.displayCurrency;
    } catch (error) {
      console.error("Failed to fetch display currency:", error);

      updateCurrencyState({
        loading: false,
      });

      return currencyState.displayCurrency;
    } finally {
      currencyRequest = null;
    }
  })();

  return currencyRequest;
}

// Update the saved display currency.
async function saveDisplayCurrency(currency) {
  const nextCurrency = currency?.trim()?.toUpperCase();

  if (!nextCurrency) {
    throw new Error("A valid currency is required.");
  }

  if (nextCurrency === currencyState.displayCurrency) {
    return nextCurrency;
  }

  const response = await api.patch("/pages/currency", {
    currency: nextCurrency,
  });

  if (response.data?.success === false) {
    throw new Error(
      response.data?.message || "Failed to update currency."
    );
  }

  updateCurrencyState({
    displayCurrency: nextCurrency,
  });

  // Clear cached rates so the next conversion fetches fresh rates.
  rateCache.clear();

  return nextCurrency;
}

// Get and cache the exchange rate between two currencies.
export async function getCurrencyRate(from, to) {
  const source = from?.toUpperCase();
  const target = to?.toUpperCase();

  if (!source || !target) return null;
  if (source === target) return 1;

  const key = `${source}_${target}`;

  if (rateCache.has(key)) {
    return rateCache.get(key);
  }

  const request = (async () => {
    try {
      const response = await api.get("/pages/convert", {
        params: {
          from: source,
          to: target,
          amount: 1,
        },
      });

      const data = response.data;

      const rate = Number(
        data?.rate ?? data?.convertedAmount
      );

      if (
        data?.success &&
        Number.isFinite(rate) &&
        rate > 0
      ) {
        return rate;
      }

      return null;
    } catch (error) {
      console.error("Currency conversion failed:", error);
      return null;
    }
  })();

  rateCache.set(key, request);

  const rate = await request;

  if (rate === null) {
    rateCache.delete(key);
  } else {
    rateCache.set(key, rate);
  }

  return rate;
}

export default function useCurrency(baseCurrency = "NGN") {
  const state = useSyncExternalStore(
    subscribe,
    getCurrencySnapshot,
    getCurrencySnapshot
  );

  // console.log("useCurrency state:", state);

  const displayCurrency =
    state.displayCurrency || "NGN";

  const businessBaseCurrency =
    baseCurrency?.toUpperCase() || "NGN";

  useEffect(() => {
    if (state.loading) {
      fetchDisplayCurrency();
    }
  }, [state.loading]);

  const convertAmount = useCallback(
    async (
      amount,
      fromCurrency = businessBaseCurrency,
      toCurrency = displayCurrency
    ) => {
      const numericAmount = Number(amount);

      if (!Number.isFinite(numericAmount)) return 0;
      if (numericAmount === 0) return 0;

      const source = fromCurrency?.toUpperCase();
      const target = toCurrency?.toUpperCase();

      if (!source || !target || source === target) {
        return numericAmount;
      }

      const rate = await getCurrencyRate(source, target);

      // Fall back to the original amount if conversion fails.
      return rate === null
        ? numericAmount
        : numericAmount * rate;
    },
    [businessBaseCurrency, displayCurrency]
  );

  const formatAmount = useCallback(
    (amount, currency = displayCurrency) => {
      return formatCurrencyValue(amount, currency);
    },
    [displayCurrency]
  );

  const refreshCurrency = useCallback(async () => {
    updateCurrencyState({ loading: true });
    return fetchDisplayCurrency();
  }, []);

  const setDisplayCurrency = useCallback(
    async (currency) => {
      return saveDisplayCurrency(currency);
    },
    []
  );

  return useMemo(
    () => ({
      displayCurrency,
      baseCurrency: businessBaseCurrency,
      loading: state.loading,
      convertAmount,
      formatCurrency: formatAmount,
      setDisplayCurrency,
      refreshCurrency,
    }),
    [
      displayCurrency,
      businessBaseCurrency,
      state.loading,
      convertAmount,
      formatAmount,
      setDisplayCurrency,
      refreshCurrency,
    ]
  );
}
