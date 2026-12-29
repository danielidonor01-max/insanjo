import api from "../webApi";

function unwrapResponse(response) {
  let result = response?.data ?? response;

  for (let i = 0; i < 5; i += 1) {
    if (
      result &&
      typeof result === "object" &&
      !Array.isArray(result) &&
      Object.prototype.hasOwnProperty.call(result, "data")
    ) {
      result = result.data;
    } else {
      break;
    }
  }

  return result;
}

function findArray(value, keys) {
  const data = unwrapResponse(value);

  if (Array.isArray(data)) {
    return data;
  }

  if (!data || typeof data !== "object") {
    return [];
  }

  for (const key of keys) {
    if (Array.isArray(data[key])) {
      return data[key];
    }
  }

  for (const key of ["result", "payload", "response", "data"]) {
    if (data[key] && typeof data[key] === "object") {
      const nested = findArray(data[key], keys);

      if (nested.length) {
        return nested;
      }
    }
  }

  return [];
}

function getNotificationCount(response) {
 
  const data = unwrapResponse(response);
  

  if (typeof data === "number") {
    return data;
  }

  const value =
    data?.unread ??
    data?.unread_count ??
    data?.count ??
    data?.total ??
    data?.notificationsCount ??
    0;

  const count = Number(value);

  return Number.isFinite(count) ? count : 0;
}

async function requestSafely(request, fallback) {
  try {
    const response = await request();

    return {
      success: true,
      data:
        fallback === "array"
          ? findArray(response, [])
          : unwrapResponse(response),
      error: null,
    };
  } catch (error) {
    return {
      success: false,
      data: fallback === "array" ? [] : null,
      error:
        error?.userMessage ||
        error?.response?.data?.message ||
        error?.message ||
        "Request failed",
    };
  }
}

export async function getVendorProfile() {
  return requestSafely(() => api.get("/pages/profile"), "object");
}

export async function getVendorBusinessProfile() {
  return requestSafely(() => api.get("/pages/business-profile"), "object");
}

export async function getVendorProducts() {
  try {
    const response = await api.get("/products");

    return {
      success: true,
      data: findArray(response, ["products", "inventory", "items"]),
      error: null,
    };
  } catch (error) {
    return {
      success: false,
      data: [],
      error:
        error?.userMessage ||
        error?.response?.data?.message ||
        error?.message ||
        "Unable to load products",
    };
  }
}

export async function getVendorSales(params = {}) {
  try {
    const [salesResponse, returnsResponse] = await Promise.all([
      api.get("/sales", { params }),
      api.get("/returnSales"),
    ]);

    const sales = findArray(salesResponse, ["sales", "transactions", "items"]);

    const returns = findArray(returnsResponse, [
      "returns",
      "returnSales",
      "items",
      "transactions",
    ]);

    const normalizedSales = sales.map((sale) => ({
      ...sale,
      id: sale.saleId ?? sale.id,
      type: "sale",
      date: sale.saleDate ?? sale.date,
    }));

    const normalizedReturns = returns.map((item) => ({
      ...item,
      id: item.returnId ?? item.id,
      type: "return",
      date: item.returnDate ?? item.date,
      paymentType: "return",
      items: [
        {
          name: item.productName || item.name || "Unknown product",
          productName: item.productName || item.name || "Unknown product",
          quantity: Number(item.quantity) || 0,
          price: Number(item.price) || 0,
          discount: 0,
          totalAmount: Number(item.totalAmount) || 0,
          productId: item.productId || "",
        },
      ],
    }));

    const combined = [...normalizedSales, ...normalizedReturns].sort((a, b) => {
      const dateA = new Date(a.date).getTime();
      const dateB = new Date(b.date).getTime();

      return (
        (Number.isFinite(dateB) ? dateB : 0) -
        (Number.isFinite(dateA) ? dateA : 0)
      );
    });

    return {
      success: true,
      data: combined,
      error: null,
    };
  } catch (error) {
    return {
      success: false,
      data: [],
      error:
        error?.userMessage ||
        error?.response?.data?.message ||
        error?.message ||
        "Unable to load sales",
    };
  }
}

export async function getVendorNotificationCount(userId) {
  if (!userId) {
    return {
      success: true,
      data: 0,
      error: null,
    };
  }

  try {
    const response = await api.get(
      `/notifications/count/${encodeURIComponent(String(userId))}`,
    );

    return {
      success: true,
      data: getNotificationCount(response),
      error: null,
    };
  } catch (error) {
    return {
      success: false,
      data: 0,
      error:
        error?.userMessage ||
        error?.response?.data?.message ||
        error?.message ||
        "Unable to load notifications",
    };
  }
}

export async function getVendorDashboardData(userId) {
  const [profile, business, products, sales, notifications] = await Promise.all(
    [
      getVendorProfile(),
      getVendorBusinessProfile(),
      getVendorProducts(),
      getVendorSales(),
      getVendorNotificationCount(userId),
    ],
  );

  

  const results = [profile, business, products, sales, notifications];

  return {
    profile: profile.data,
    business: business.data,
    products: products.data,
    sales: sales.data,
    notifications: notifications.data,

    errors: results
      .filter((result) => !result.success)
      .map((result) => result.error),

    success: results.every((result) => result.success),
  };
}
