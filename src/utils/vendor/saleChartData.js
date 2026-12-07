
const PERIOD_CONFIG = {
  daily: { count: 7 },
  weekly: { count: 8 },
  monthly: { count: 6 },
};

function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function startOfWeek(date) {
  const result = startOfDay(date);
  const day = result.getDay();
  result.setDate(result.getDate() - (day === 0 ? 6 : day - 1));
  return result;
}

function startOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function addDays(date, amount) {
  const result = new Date(date);
  result.setDate(result.getDate() + amount);
  return result;
}

function addMonths(date, amount) {
  return new Date(date.getFullYear(), date.getMonth() + amount, 1);
}

function getDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function getBucketDate(date, period) {
  if (period === "daily") return startOfDay(date);
  if (period === "weekly") return startOfWeek(date);
  return startOfMonth(date);
}

function getNextBucket(date, period) {
  if (period === "daily") return addDays(date, 1);
  if (period === "weekly") return addDays(date, 7);
  return addMonths(date, 1);
}

function getPeriodLabel(date, period) {
  if (period === "daily") {
    return new Intl.DateTimeFormat("en-GB", {
      day: "numeric",
      month: "short",
    }).format(date);
  }

  if (period === "weekly") {
    const weekEnd = addDays(date, 6);

    const startLabel = new Intl.DateTimeFormat("en-GB", {
      day: "numeric",
      month: "short",
    }).format(date);

    const endLabel = new Intl.DateTimeFormat("en-GB", {
      day: "numeric",
      month: "short",
    }).format(weekEnd);

    return `${startLabel} – ${endLabel}`;
  }

  return new Intl.DateTimeFormat("en-GB", {
    month: "short",
    year: "2-digit",
  }).format(date);
}

function getTransaction(record) {
  if (record?.saleId != null) {
    const date = new Date(record.saleDate);
    const amount = Number(record.totalAmount);

    if (
      Number.isNaN(date.getTime()) ||
      !Number.isFinite(amount)
    ) {
      return null;
    }

    return { date, amount };
  }

  if (record?.returnId != null) {
    const date = new Date(record.returnDate);
    const quantity = Number(record.quantity);
    const price = Number(record.price);

    if (
      Number.isNaN(date.getTime()) ||
      !Number.isFinite(quantity) ||
      !Number.isFinite(price)
    ) {
      return null;
    }

    return {
      date,
      amount: -(Math.abs(quantity) * Math.abs(price)),
    };
  }

  return null;
}

function sumTransactionsInRange(records, start, end) {
  if (!Array.isArray(records)) return 0;

  const total = records.reduce((sum, record) => {
    const transaction = getTransaction(record);

    if (!transaction) return sum;

    if (transaction.date < start || transaction.date >= end) {
      return sum;
    }

    return sum + transaction.amount;
  }, 0);

  return Number(total.toFixed(2));
}

function getCurrentPeriodRange(period, now) {
  if (period === "daily") {
    const start = startOfDay(now);

    return {
      start,
      end: addDays(start, 1),
      previousStart: addDays(start, -1),
      previousEnd: start,
    };
  }

  if (period === "weekly") {
    const start = startOfWeek(now);

    return {
      start,
      end: addDays(start, 7),
      previousStart: addDays(start, -7),
      previousEnd: start,
    };
  }

  const start = startOfMonth(now);

  return {
    start,
    end: addMonths(start, 1),
    previousStart: addMonths(start, -1),
    previousEnd: start,
  };
}

export function getCurrentPeriodSales(
  records = [],
  period = "daily",
  now = new Date()
) {
  if (!PERIOD_CONFIG[period]) {
    throw new Error(`Unsupported sales period: ${period}`);
  }

  const {
    start,
    end,
    previousStart,
    previousEnd,
  } = getCurrentPeriodRange(period, now);

  const total = sumTransactionsInRange(records, start, end);

  const previousTotal = sumTransactionsInRange(
    records,
    previousStart,
    previousEnd
  );

  const change =
    previousTotal === 0
      ? null
      : ((total - previousTotal) / Math.abs(previousTotal)) * 100;

  return {
    total,
    previousTotal,
    change: change === null ? null : Number(change.toFixed(2)),
    period,
  };
}

function getRangeEnd(start, period, count) {
  let end = new Date(start);

  for (let index = 0; index < count; index += 1) {
    end = getNextBucket(end, period);
  }

  return end;
}

function aggregateTransactions(records, period, start, count) {
  const buckets = new Map();
  const end = getRangeEnd(start, period, count);

  let bucketDate = new Date(start);

  for (let index = 0; index < count; index += 1) {
    const key = getDateKey(bucketDate);

    buckets.set(key, {
      date: new Date(bucketDate),
      label: getPeriodLabel(bucketDate, period),
      value: 0,
    });

    bucketDate = getNextBucket(bucketDate, period);
  }

  records.forEach((record) => {
    const transaction = getTransaction(record);

    if (!transaction) return;
    if (transaction.date < start || transaction.date >= end) return;

    const transactionBucket = getBucketDate(
      transaction.date,
      period
    );

    const bucket = buckets.get(getDateKey(transactionBucket));

    if (bucket) {
      bucket.value += transaction.amount;
    }
  });

  return Array.from(buckets.values()).map((item) => ({
    ...item,
    value: Number(item.value.toFixed(2)),
  }));
}

export function buildSalesChartData(
  records = [],
  period = "daily",
  now = new Date()
) {
  const config = PERIOD_CONFIG[period];

  if (!config) {
    throw new Error(`Unsupported sales period: ${period}`);
  }

  const count = config.count;

  const currentStart =
    period === "daily"
      ? addDays(startOfDay(now), -(count - 1))
      : period === "weekly"
        ? addDays(startOfWeek(now), -7 * (count - 1))
        : addMonths(startOfMonth(now), -(count - 1));

  const previousStart =
    period === "daily"
      ? addDays(currentStart, -count)
      : period === "weekly"
        ? addDays(currentStart, -7 * count)
        : addMonths(currentStart, -count);

  const currentData = aggregateTransactions(
    records,
    period,
    currentStart,
    count
  );

  const previousData = aggregateTransactions(
    records,
    period,
    previousStart,
    count
  );

  const total = currentData.reduce(
    (sum, item) => sum + item.value,
    0
  );

  const previousTotal = previousData.reduce(
    (sum, item) => sum + item.value,
    0
  );

  const change =
    previousTotal === 0
      ? null
      : ((total - previousTotal) / Math.abs(previousTotal)) * 100;

  return {
    data: currentData,
    total: Number(total.toFixed(2)),
    previousTotal: Number(previousTotal.toFixed(2)),
    change: change === null ? null : Number(change.toFixed(2)),
    period,
  };
}
