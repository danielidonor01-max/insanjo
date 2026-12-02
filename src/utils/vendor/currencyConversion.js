
import  api  from "../../services/webApi";

const currencyRates = new Map();
const pendingRates = new Map();

export async function getCurrencyRate(from, to) {
  const source = String(from || "NGN").toUpperCase();
  const target = String(to || "NGN").toUpperCase();

  if (source === target) return 1;

  const key = `${source}_${target}`;

  if (currencyRates.has(key)) {
    return currencyRates.get(key);
  }

  if (pendingRates.has(key)) {
    return pendingRates.get(key);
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

      const data = response?.data;

      if (!data?.success) return 1;

      const rate = Number(data.rate ?? data.convertedAmount);

      if (!Number.isFinite(rate) || rate <= 0) return 1;

      currencyRates.set(key, rate);
      return rate;
    } catch (error) {
      console.error("Currency rate fetch failed:", error);
      return 1;
    } finally {
      pendingRates.delete(key);
    }
  })();

  pendingRates.set(key, request);
  return request;
}

export async function convertCurrency(amount, from, to) {
  const value = Number(amount);

  if (!Number.isFinite(value) || value === 0) {
    return Number.isFinite(value) ? value : 0;
  }

  const source = String(from || "NGN").toUpperCase();
  const target = String(to || "NGN").toUpperCase();

  if (source === target) return value;

  try {
    const rate = await getCurrencyRate(source, target);
    return value * rate;
  } catch {
    return value;
  }
}

export function clearCurrencyRateCache() {
  currencyRates.clear();
  pendingRates.clear();
}
