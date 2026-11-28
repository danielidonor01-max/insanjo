
export function getCurrencyCode(...sources) {
  for (const source of sources) {
    if (!source) continue;

    const value =
      typeof source === "string"
        ? source
        : source?.code ??
          source?.currencyCode ??
          source?.currency_code ??
          source?.currency ??
          null;

    if (typeof value === "string" && value.trim()) {
      return value.trim().toUpperCase();
    }
  }

  return "NGN";
}

export function formatCurrency(amount, currency = "NGN") {
  const value = Number(amount);

  const safeAmount = Number.isFinite(value) ? value : 0;

  try {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: currency || "NGN",
      maximumFractionDigits: 2,
    }).format(safeAmount);
  } catch {
    return `${currency || "NGN"} ${safeAmount.toLocaleString("en-NG")}`;
  }
}

export function formatCompactCurrency(amount, currency = "NGN") {
  const value = Number(amount);

  const safeAmount = Number.isFinite(value) ? value : 0;

  try {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: currency || "NGN",
      notation: "compact",
      maximumFractionDigits: 1,
    }).format(safeAmount);
  } catch {
    return formatCurrency(safeAmount, currency);
  }
}
