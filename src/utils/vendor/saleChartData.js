
const PERIOD_CONFIG = {
  daily: { count: 7 },
  weekly: { count: 8 },
  monthly: { count: 6 },
};

const DAY_MS = 86_400_000;

const formatters = {
  daily: new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
  }),
  weekly: new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
  }),
  monthly: new Intl.DateTimeFormat("en-GB", {
    month: "short",
    year: "2-digit",
  }),
};

function startOfDay(date) {
  return new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate()
  );
}

function startOfWeek(date) {
  const result = startOfDay(date);
  const day = result.getDay();

  result.setDate(
    result.getDate() - ((day + 6) % 7)
  );

  return result;
}

function startOfMonth(date) {
  return new Date(
    date.getFullYear(),
    date.getMonth(),
    1
  );
}

function addDays(date, amount) {
  const result = new Date(date);
  result.setDate(result.getDate() + amount);
  return result;
}

function addMonths(date, amount) {
  return new Date(
    date.getFullYear(),
    date.getMonth() + amount,
    1
  );
}

function getNextBucket(date, period) {
  if (period === "daily") return addDays(date, 1);
  if (period === "weekly") return addDays(date, 7);

  return addMonths(date, 1);
}

function getBucketDate(date, period) {
  if (period === "daily") return startOfDay(date);
  if (period === "weekly") return startOfWeek(date);

  return startOfMonth(date);
}

function getDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function parseDate(value) {
  if (!value) return null;

  const date = value instanceof Date
    ? value
    : new Date(value);

  return Number.isFinite(date.getTime()) ? date : null;
}

/**
 * Normalize a sale or return into a signed monetary transaction.
 *
 * Sales  = positive
 * Returns = negative
 *
 * totalAmount is the authoritative transaction amount.
 */
function getTransaction(record) {
  if (!record || typeof record !== "object") {
    return null;
  }

  const isReturn =
    record.type === "return" ||
    record.paymentType === "return" ||
    record.returnId != null;

  const isSale =
    record.type === "sale" ||
    record.saleId != null;

  if (!isReturn && !isSale) return null;

  const date = parseDate(
    isReturn
      ? record.returnDate ?? record.date
      : record.saleDate ?? record.date
  );

  const amount = Number(record.totalAmount);

  if (
    !date ||
    !Number.isFinite(amount) ||
    amount < 0
  ) {
    return null;
  }

  // Work in integer kobo to avoid floating-point accumulation.
  const amountInKobo = Math.round(
    Math.abs(amount) * 100
  );

  return {
    date,
    amount: isReturn
      ? -amountInKobo
      : amountInKobo,
  };
}

function getPeriodLabel(date, period) {
  if (period === "daily") {
    return formatters.daily.format(date);
  }

  if (period === "monthly") {
    return formatters.monthly.format(date);
  }

  const weekEnd = addDays(date, 6);

  return `${formatters.weekly.format(date)} – ${formatters.weekly.format(weekEnd)}`;
}

function getChartStart(period, now, count) {
  if (period === "daily") {
    return addDays(startOfDay(now), -(count - 1));
  }

  if (period === "weekly") {
    return addDays(
      startOfWeek(now),
      -7 * (count - 1)
    );
  }

  return addMonths(
    startOfMonth(now),
    -(count - 1)
  );
}

function roundMoney(amount) {
  return amount / 100;
}

function percentageChange(current, previous) {
  if (previous === 0) return null;

  return Number(
    (
      ((current - previous) / Math.abs(previous)) *
      100
    ).toFixed(2)
  );
}

/**
 * Single authoritative aggregation engine.
 *
 * Calculates:
 * - Current period headline revenue
 * - Previous period revenue
 * - Percentage change
 * - Chart buckets
 * - Chart totals
 *
 * Each transaction is normalized and processed once.
 */
export function getSalesPeriodData(
  records = [],
  period = "daily",
  now = new Date()
) {
  const config = PERIOD_CONFIG[period];

  if (!config) {
    throw new Error(`Unsupported sales period: ${period}`);
  }

  const count = config.count;

  const currentStart = getChartStart(
    period,
    now,
    count
  );

  const previousStart =
    period === "daily"
      ? addDays(currentStart, -count)
      : period === "weekly"
        ? addDays(currentStart, -7 * count)
        : addMonths(currentStart, -count);

  // Build all previous and current chart buckets.
  const buckets = new Map();
  const allBuckets = [];

  let bucketDate = new Date(previousStart);

  for (let i = 0; i < count * 2; i++) {
    const key = getDateKey(bucketDate);

    const bucket = {
      date: new Date(bucketDate),
      label: getPeriodLabel(bucketDate, period),
      value: 0,
    };

    buckets.set(key, bucket);
    allBuckets.push(bucket);

    bucketDate = getNextBucket(
      bucketDate,
      period
    );
  }

  // Single pass through transaction records.
  if (Array.isArray(records)) {
    for (let i = 0, length = records.length; i < length; i++) {
      const transaction = getTransaction(records[i]);

      if (!transaction) continue;

      const transactionBucket = getBucketDate(
        transaction.date,
        period
      );

      const bucket = buckets.get(
        getDateKey(transactionBucket)
      );

      if (bucket) {
        bucket.value += transaction.amount;
      }
    }
  }

  // Previous and current chart datasets.
  const previousData = allBuckets.slice(0, count);
  const currentData = allBuckets.slice(count);

  // Headline comparison uses the current bucket and
  // immediately preceding bucket.
  const currentBucketKey = getDateKey(
    getBucketDate(now, period)
  );

  const previousBucketStart =
    period === "daily"
      ? addDays(getBucketDate(now, period), -1)
      : period === "weekly"
        ? addDays(getBucketDate(now, period), -7)
        : addMonths(getBucketDate(now, period), -1);

  const previousBucketKey = getDateKey(
    previousBucketStart
  );

  const currentBucket = buckets.get(currentBucketKey);
  const previousBucket = buckets.get(previousBucketKey);

  const headlineTotal = currentBucket?.value ?? 0;
  const headlinePreviousTotal = previousBucket?.value ?? 0;

  // Chart range totals.
  let chartTotal = 0;
  let chartPreviousTotal = 0;

  for (let i = 0; i < count; i++) {
    chartPreviousTotal += previousData[i].value;
    chartTotal += currentData[i].value;
  }

  // Convert kobo to naira only at the output boundary.
  const data = currentData.map((item) => ({
    ...item,
    value: roundMoney(item.value),
  }));

  return {
    headline: {
      total: roundMoney(headlineTotal),
      previousTotal: roundMoney(headlinePreviousTotal),
      change: percentageChange(
        headlineTotal,
        headlinePreviousTotal
      ),
      period,
    },

    chart: {
      data,
      total: roundMoney(chartTotal),
      previousTotal: roundMoney(chartPreviousTotal),
      change: percentageChange(
        chartTotal,
        chartPreviousTotal
      ),
      period,
    },
  };
}

// Backward-compatible exports.
export function getCurrentPeriodSales(
  records = [],
  period = "daily",
  now = new Date()
) {
  return getSalesPeriodData(records, period, now).headline;
}

export function buildSalesChartData(
  records = [],
  period = "daily",
  now = new Date()
) {
  return getSalesPeriodData(records, period, now).chart;
}
