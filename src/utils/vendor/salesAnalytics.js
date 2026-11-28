
import {
  getSaleAmount,
  getSaleDate,
} from "./salesHelpers";

function roundTo(value, decimals = 2) {
  const factor = Math.pow(10, decimals);

  return Math.round(value * factor) / factor;
}

function isWithin(date, start, end) {
  return date >= start && date <= end;
}

function percentageChange(current, previous) {
  if (previous === 0 && current === 0) return 0;
  if (previous === 0) return current > 0 ? 100 : -100;

  return roundTo(((current - previous) / previous) * 100, 2);
}

export function calculateSalesAnalytics(salesData = []) {
  const now = new Date();

  const todayStart = new Date(now);
  todayStart.setHours(0, 0, 0, 0);

  const todayEnd = new Date(now);
  todayEnd.setHours(23, 59, 59, 999);

  const yesterdayStart = new Date(todayStart);
  yesterdayStart.setDate(yesterdayStart.getDate() - 1);

  const yesterdayEnd = new Date(todayStart);
  yesterdayEnd.setMilliseconds(-1);

  // Monday is the first day of the week.
  const day = (now.getDay() + 6) % 7;

  const weekStart = new Date(todayStart);
  weekStart.setDate(weekStart.getDate() - day);

  const prevWeekStart = new Date(weekStart);
  prevWeekStart.setDate(prevWeekStart.getDate() - 7);

  const prevWeekEnd = new Date(weekStart);
  prevWeekEnd.setMilliseconds(-1);

  const monthStart = new Date(
    now.getFullYear(),
    now.getMonth(),
    1
  );

  const prevMonthStart = new Date(
    now.getFullYear(),
    now.getMonth() - 1,
    1
  );

  const prevMonthEnd = new Date(monthStart);
  prevMonthEnd.setMilliseconds(-1);

  let dailyTotal = 0;
  let previousDailyTotal = 0;

  let weeklyTotal = 0;
  let previousWeeklyTotal = 0;

  let monthlyTotal = 0;
  let previousMonthlyTotal = 0;

  for (const sale of salesData) {
    const saleDate = getSaleDate(sale);

    if (!saleDate) continue;

    const amount = getSaleAmount(sale);

    if (isWithin(saleDate, todayStart, todayEnd)) {
      dailyTotal += amount;
    } else if (
      isWithin(saleDate, yesterdayStart, yesterdayEnd)
    ) {
      previousDailyTotal += amount;
    }

    if (isWithin(saleDate, weekStart, todayEnd)) {
      weeklyTotal += amount;
    } else if (
      isWithin(saleDate, prevWeekStart, prevWeekEnd)
    ) {
      previousWeeklyTotal += amount;
    }

    if (isWithin(saleDate, monthStart, todayEnd)) {
      monthlyTotal += amount;
    } else if (
      isWithin(saleDate, prevMonthStart, prevMonthEnd)
    ) {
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
