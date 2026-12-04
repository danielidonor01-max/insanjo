
export function toNumber(value) {
  if (value === null || value === undefined || value === "") {
    return 0;
  }

  const number = Number(value);

  return Number.isFinite(number) ? number : 0;
}

export function getSaleDate(sale) {
  const value =
    sale?.date ??
    sale?.saleDate ??
    sale?.sale_date ??
    sale?.returnDate ??
    sale?.return_date ??
    sale?.createdAt ??
    sale?.created_at ??
    null;

  if (!value) return null;

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? null : date;
}

export function getSaleAmount(sale) {
  const saleTotal =
    sale?.totalAmount ??
    sale?.total_amount ??
    sale?.amount ??
    null;

  let baseAmount;

  if (saleTotal !== null && saleTotal !== undefined) {
    baseAmount = toNumber(saleTotal);
  } else {
    const items = Array.isArray(sale?.items) ? sale.items : [];

    baseAmount = items.reduce((sum, item) => {
      const itemTotal =
        item?.totalAmount ??
        item?.total_amount ??
        item?.lineTotal ??
        item?.line_total ??
        item?.subtotal ??
        item?.total ??
        null;

      if (itemTotal !== null && itemTotal !== undefined) {
        return sum + toNumber(itemTotal);
      }

      // Fallback for records that only provide unit price and quantity.
      return (
        sum +
        toNumber(item?.price ?? item?.sellingPrice) *
          toNumber(item?.quantity ?? 1)
      );
    }, 0);
  }

  const amount = Math.abs(baseAmount);

  return sale?.type === "return" ? -amount : amount;
}

export function getSaleId(sale, index = 0) {
  return (
    sale?.saleId ??
    sale?.sale_id ??
    sale?.returnId ??
    sale?.return_id ??
    sale?.id ??
    sale?._id ??
    `sale-${index}`
  );
}

export function getSaleTitle(sale) {
  const items = Array.isArray(sale?.items) ? sale.items : [];

  if (!items.length) {
    return sale?.type === "return" ? "Returned items" : "Sale";
  }

  const names = items.map(
    (item) => item?.productName ?? item?.product_name ?? item?.name ?? "Item"
  );

  const title = names.join(", ");

  return title.length > 40
    ? `${title.slice(0, 37)}...`
    : title;
}

export function getSaleItemCount(sale) {
  const items = Array.isArray(sale?.items) ? sale.items : [];

  return items.reduce(
    (total, item) => total + toNumber(item?.quantity ?? 1),
    0
  );
}

export function isReturnSale(sale) {
  return sale?.type === "return";
}

export function getSalePaymentMethod(sale) {
  return (
    sale?.paymentType ??
    sale?.payment_type ??
    sale?.paymentMethod ??
    sale?.payment_method ??
    "Unknown"
  );
}

export function sortSalesByDate(sales = []) {
  return [...sales].sort((a, b) => {
    const dateA = getSaleDate(a)?.getTime() ?? 0;
    const dateB = getSaleDate(b)?.getTime() ?? 0;

    return dateB - dateA;
  });
}
