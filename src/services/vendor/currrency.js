import api from "../webApi";

export const currencyOverrides = {
  // — Africa / existing ones —
  NGN: { name: "Nigerian Naira", symbol: "₦" },
  GHS: { name: "Ghanaian Cedi", symbol: "₵" },
  ZAR: { name: "South African Rand", symbol: "R" },
  KES: { name: "Kenyan Shilling", symbol: "Sh" },
  UGX: { name: "Ugandan Shilling", symbol: "USh" },
  TZS: { name: "Tanzanian Shilling", symbol: "TSh" },
  EGP: { name: "Egyptian Pound", symbol: "£" },
  DZD: { name: "Algerian Dinar", symbol: "د.ج" },
  MAD: { name: "Moroccan Dirham", symbol: "د.م." },
  SDG: { name: "Sudanese Pound", symbol: "£" },
  ETB: { name: "Ethiopian Birr", symbol: "Br" },
  XOF: { name: "West African CFA Franc", symbol: "CFA Fr" },
  XAF: { name: "Central African CFA Franc", symbol: "CFA Fr" },
  BWP: { name: "Botswana Pula", symbol: "P" },
  MZN: { name: "Mozambican Metical", symbol: "MT" },
  ZMW: { name: "Zambian Kwacha", symbol: "ZK" },
  LRD: { name: "Liberian Dollar", symbol: "$" },
  SLL: { name: "Sierra Leonean Leone", symbol: "Le" },
  GMD: { name: "Gambian Dalasi", symbol: "D" },
  RWF: { name: "Rwandan Franc", symbol: "FRw" },
  MWK: { name: "Malawian Kwacha", symbol: "MK" },
  SCR: { name: "Seychellois Rupee", symbol: "₨" },
  MUR: { name: "Mauritian Rupee", symbol: "₨" },
  NAD: { name: "Namibian Dollar", symbol: "$" },
  SOS: { name: "Somali Shilling", symbol: "Sh" },
  LSL: { name: "Lesotho Loti", symbol: "L" },
  SZL: { name: "Eswatini Lilangeni", symbol: "E" },
  DJF: { name: "Djiboutian Franc", symbol: "Fdj" },

  // — Common Global / Major Currencies —
  USD: { name: "United States Dollar", symbol: "$" },
  EUR: { name: "Euro", symbol: "€" },
  GBP: { name: "British Pound", symbol: "£" },
  JPY: { name: "Japanese Yen", symbol: "¥" },
  CNY: { name: "Chinese Yuan", symbol: "¥" },
  INR: { name: "Indian Rupee", symbol: "₹" },
  CAD: { name: "Canadian Dollar", symbol: "$" },
  AUD: { name: "Australian Dollar", symbol: "$" },
  NZD: { name: "New Zealand Dollar", symbol: "$" },
  CHF: { name: "Swiss Franc", symbol: "Fr" },
  SEK: { name: "Swedish Krona", symbol: "kr" },
  NOK: { name: "Norwegian Krone", symbol: "kr" },
  DKK: { name: "Danish Krone", symbol: "kr" },
  SGD: { name: "Singapore Dollar", symbol: "$" },
  HKD: { name: "Hong Kong Dollar", symbol: "$" },
  KRW: { name: "South Korean Won", symbol: "₩" },
  MXN: { name: "Mexican Peso", symbol: "$" },
  BRL: { name: "Brazilian Real", symbol: "R$" },
  ARS: { name: "Argentine Peso", symbol: "$" },
  TRY: { name: "Turkish Lira", symbol: "₺" },
  RUB: { name: "Russian Ruble", symbol: "₽" },
  AED: { name: "United Arab Emirates Dirham", symbol: "د.إ" },
  SAR: { name: "Saudi Riyal", symbol: "ر.س" },
  THB: { name: "Thai Baht", symbol: "฿" },
  IDR: { name: "Indonesian Rupiah", symbol: "Rp" },
  MYR: { name: "Malaysian Ringgit", symbol: "RM" },
  PHP: { name: "Philippine Peso", symbol: "₱" },
  VND: { name: "Vietnamese Dong", symbol: "₫" },
  PKR: { name: "Pakistani Rupee", symbol: "₨" },
  BDT: { name: "Bangladeshi Taka", symbol: "৳" },
  LKR: { name: "Sri Lankan Rupee", symbol: "Rs" },
  NPR: { name: "Nepalese Rupee", symbol: "₨" },
  // ensure duplicate key removed earlier

  // You can continue adding more as you need...
};

// Fetch available currencies from backend rates
export const fetchCurrencies = async (base = "NGN") => {
  try {
    const res = await api.get("/pages/currency/rates", {
      params: { base: base.toUpperCase() },
    });

    const rates = res.data?.rates || {};

    const list = Object.entries(currencyOverrides).map(([code, meta]) => ({
      label: `(${meta.symbol || code})  ${meta.name}`,
      value: code.toUpperCase(),
      rate: rates[code] ?? rates[code.toUpperCase()] ?? 1,
    }));

    return list.sort((a, b) => a.label.localeCompare(b.label));
  } catch (error) {
    console.error("Error fetching currency rates:", error);

    return Object.entries(currencyOverrides).map(([code, meta]) => ({
      label: `(${meta.symbol || code})  ${meta.name}`,
      value: code.toUpperCase(),
      rate: 1,
    }));
  }
};

// Get user currency preference
export const getUserCurrency = async () => {
  try {
    const res = await api.get("/pages/currency");
    return res.data;
  } catch (error) {
    console.error("Error fetching user currency:", error);
    return { success: false, currency: "NGN" };
  }
};

// Update user currency preference
export const updateUserCurrency = async (currency) => {
  try {
    const res = await api.patch("/pages/currency", {
      currency: currency.toUpperCase(),
    });

    return res.data;
  } catch (error) {
    console.error("Error updating currency:", error);
    return {
      success: false,
      message: "Failed to update currency",
    };
  }
};

// Convert amount from one currency to another
export const convertCurrency = async (from, to, amount) => {
  if (!amount || from.toUpperCase() === to.toUpperCase()) {
    return amount;
  }

  try {
    const res = await api.get("/pages/convert", {
      params: {
        from: from.toUpperCase(),
        to: to.toUpperCase(),
        amount,
      },
    });

    if (res.data?.success && typeof res.data.convertedAmount === "number") {
      return res.data.convertedAmount;
    }

    return amount;
  } catch (error) {
    console.error("Error converting currency:", error);
    return amount;
  }
};

// Get conversion rate only
export const convertCurrencyRate = async (from, to) => {
  try {
    if (from.toUpperCase() === to.toUpperCase()) return 1;

    const res = await api.get("/pages/convert", {
      params: {
        from: from.toUpperCase(),
        to: to.toUpperCase(),
        amount: 1,
      },
    });

    if (res.data?.success) return res.data.rate;

    return 1;
  } catch (error) {
    console.error("Error fetching conversion rate:", error);
    return 1;
  }
};
