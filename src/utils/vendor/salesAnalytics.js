
import {
  getSaleAmount,
  getSaleDate,
} from "./salesHelpers";

const DAY_MS = 86_400_000;

function percentageChange(current, previous) {
  if (previous === 0) {
    return current === 0 ? 0 : current > 0 ? 100 : -100;
  }

  return Math.round(
    ((current - previous) / previous) * 10_000
  ) / 100;
}

export function calculateSalesAnalytics(salesData = []) {
  const now = new Date();

  // Calculate period boundaries once.
  const todayStart = new Date(now);
  todayStart.setHours(0, 0, 0, 0);

  const todayStartMs = todayStart.getTime();

  const tomorrowStart = new Date(todayStart);
  tomorrowStart.setDate(tomorrowStart.getDate() + 1);

  const tomorrowStartMs = tomorrowStart.getTime();

  const yesterdayStart = new Date(todayStart);
  yesterdayStart.setDate(yesterdayStart.getDate() - 1);

  const yesterdayStartMs = yesterdayStart.getTime();

  // Monday-based week boundaries.
  const weekStart = new Date(todayStart);
  weekStart.setDate(
    weekStart.getDate() - ((now.getDay() + 6) % 7)
  );

  const weekStartMs = weekStart.getTime();

  const prevWeekStart = new Date(weekStart);
  prevWeekStart.setDate(prevWeekStart.getDate() - 7);

  const prevWeekStartMs = prevWeekStart.getTime();

  // Month boundaries.
  const monthStart = new Date(
    now.getFullYear(),
    now.getMonth(),
    1
  );

  const monthStartMs = monthStart.getTime();

  const prevMonthStart = new Date(
    now.getFullYear(),
    now.getMonth() - 1,
    1
  );

  const prevMonthStartMs = prevMonthStart.getTime();

  let dailyTotal = 0;
  let previousDailyTotal = 0;

  let weeklyTotal = 0;
  let previousWeeklyTotal = 0;

  let monthlyTotal = 0;
  let previousMonthlyTotal = 0;

  // Single-pass aggregation.
  for (let i = 0, length = salesData.length; i < length; i++) {
    const sale = salesData[i];

    const saleDate = getSaleDate(sale);
    if (!saleDate) continue;

    const timestamp = saleDate.getTime();

    if (
      !Number.isFinite(timestamp) ||
      timestamp >= tomorrowStartMs
    ) {
      continue;
    }

    const amount = getSaleAmount(sale);

    if (!Number.isFinite(amount)) continue;

    // Daily analytics.
    if (timestamp >= todayStartMs) {
      dailyTotal += amount;
    } else if (timestamp >= yesterdayStartMs) {
      previousDailyTotal += amount;
    }

    // Weekly analytics.
    if (timestamp >= weekStartMs) {
      weeklyTotal += amount;
    } else if (timestamp >= prevWeekStartMs) {
      previousWeeklyTotal += amount;
    }

    // Monthly analytics.
    if (timestamp >= monthStartMs) {
      monthlyTotal += amount;
    } else if (timestamp >= prevMonthStartMs) {
      previousMonthlyTotal += amount;
    }
  }

  return {
    dailyTotal,
    dailyChange: percentageChange(
      dailyTotal,
      previousDailyTotal
    ),

    weeklyTotal,
    weeklyChange: percentageChange(
      weeklyTotal,
      previousWeeklyTotal
    ),

    monthlyTotal,
    monthlyChange: percentageChange(
      monthlyTotal,
      previousMonthlyTotal
    ),
  };
}
