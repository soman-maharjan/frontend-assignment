import { Expense } from "@/services/api.mock";

import {
  AnnualInsightPoint,
  ExpenseInsights,
  MonthlyInsightPoint,
} from "@/app/insights/types";

const MONTH_LABELS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export const EMPTY_EXPENSE_INSIGHTS: ExpenseInsights = {
  annual: [],
  monthlyByYear: {},
  topCategories: [],
  years: [],
  maxAnnualCents: 0,
  maxMonthlyCents: 0,
};

interface AggregationState {
  yearTotals: Map<number, number>;
  yearCategoryTotals: Map<number, Map<string, number>>;
  yearMonthTotals: Map<number, Int32Array>;
  yearMonthCategoryTotals: Map<number, Map<number, Map<string, number>>>;
  categoryTotals: Map<string, number>;
}

const toCents = (amount: number): number => Math.round(amount * 100);

const createState = (): AggregationState => ({
  yearTotals: new Map<number, number>(),
  yearCategoryTotals: new Map<number, Map<string, number>>(),
  yearMonthTotals: new Map<number, Int32Array>(),
  yearMonthCategoryTotals: new Map<number, Map<number, Map<string, number>>>(),
  categoryTotals: new Map<string, number>(),
});

const addByCategory = (
  categoryMap: Map<string, number>,
  category: string,
  amountCents: number,
) => {
  categoryMap.set(category, (categoryMap.get(category) ?? 0) + amountCents);
};

const processExpense = (state: AggregationState, expense: Expense) => {
  const parsedDate = new Date(expense.date);
  if (Number.isNaN(parsedDate.getTime())) {
    return;
  }

  const year = parsedDate.getFullYear();
  const month = parsedDate.getMonth();
  const amountCents = toCents(expense.amount);

  state.yearTotals.set(year, (state.yearTotals.get(year) ?? 0) + amountCents);

  const yearlyCategoryMap =
    state.yearCategoryTotals.get(year) ?? new Map<string, number>();
  addByCategory(yearlyCategoryMap, expense.category, amountCents);
  state.yearCategoryTotals.set(year, yearlyCategoryMap);

  const monthlyTotals = state.yearMonthTotals.get(year) ?? new Int32Array(12);
  monthlyTotals[month] += amountCents;
  state.yearMonthTotals.set(year, monthlyTotals);

  const monthCategoryMap =
    state.yearMonthCategoryTotals.get(year) ??
    new Map<number, Map<string, number>>();
  const categoryMap = monthCategoryMap.get(month) ?? new Map<string, number>();
  addByCategory(categoryMap, expense.category, amountCents);
  monthCategoryMap.set(month, categoryMap);
  state.yearMonthCategoryTotals.set(year, monthCategoryMap);

  addByCategory(state.categoryTotals, expense.category, amountCents);
};

const toObject = (input: Map<string, number>): Record<string, number> =>
  Object.fromEntries(input.entries());

const toAnnualPoints = (state: AggregationState, years: number[]) => {
  return years.map<AnnualInsightPoint>((year) => {
    const totalCents = state.yearTotals.get(year) ?? 0;
    const baseline = state.yearTotals.get(year - 1) ?? 0;
    const growthYoY = baseline > 0 ? (totalCents - baseline) / baseline : null;

    return {
      year,
      label: String(year),
      totalCents,
      growthYoY,
      byCategory: toObject(state.yearCategoryTotals.get(year) ?? new Map()),
    };
  });
};

const toMonthlyPoints = (
  state: AggregationState,
  years: number[],
): Record<number, MonthlyInsightPoint[]> => {
  return years.reduce<Record<number, MonthlyInsightPoint[]>>((acc, year) => {
    const monthlyTotals = state.yearMonthTotals.get(year) ?? new Int32Array(12);
    const previousYearTotals =
      state.yearMonthTotals.get(year - 1) ?? new Int32Array(12);
    const monthlyCategories =
      state.yearMonthCategoryTotals.get(year) ??
      new Map<number, Map<string, number>>();

    acc[year] = Array.from({ length: 12 }, (_, month) => {
      const totalCents = monthlyTotals[month];
      const previousMonth = month > 0 ? monthlyTotals[month - 1] : null;
      const previousYearMonth = previousYearTotals[month];

      return {
        year,
        month,
        label: MONTH_LABELS[month],
        totalCents,
        growthMoM:
          previousMonth && previousMonth > 0
            ? (totalCents - previousMonth) / previousMonth
            : null,
        growthYoY:
          previousYearMonth > 0
            ? (totalCents - previousYearMonth) / previousYearMonth
            : null,
        byCategory: toObject(monthlyCategories.get(month) ?? new Map()),
        isGap: totalCents === 0,
      };
    });

    return acc;
  }, {});
};

const finalize = (state: AggregationState): ExpenseInsights => {
  const years = [...state.yearTotals.keys()].sort((a, b) => a - b);
  if (!years.length) {
    return EMPTY_EXPENSE_INSIGHTS;
  }

  const annual = toAnnualPoints(state, years);
  const monthlyByYear = toMonthlyPoints(state, years);
  const topCategories = [...state.categoryTotals.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([category]) => category);

  const maxAnnualCents = Math.max(
    ...annual.map((point) => point.totalCents),
    0,
  );
  const maxMonthlyCents = Math.max(
    ...Object.values(monthlyByYear).flatMap((points) =>
      points.map((point) => point.totalCents),
    ),
    0,
  );

  return {
    annual,
    monthlyByYear,
    topCategories,
    years,
    maxAnnualCents,
    maxMonthlyCents,
  };
};

export const buildExpenseInsights = (expenses: Expense[]): ExpenseInsights => {
  if (!expenses.length) {
    return EMPTY_EXPENSE_INSIGHTS;
  }

  const state = createState();
  for (const expense of expenses) {
    processExpense(state, expense);
  }

  return finalize(state);
};

const yieldToMainThread = (): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(() => resolve(), 0);
  });

export const buildExpenseInsightsInChunks = async (
  expenses: Expense[],
  chunkSize = 500,
): Promise<ExpenseInsights> => {
  if (!expenses.length) {
    return EMPTY_EXPENSE_INSIGHTS;
  }

  const state = createState();

  for (let index = 0; index < expenses.length; index += chunkSize) {
    const end = Math.min(index + chunkSize, expenses.length);

    for (let offset = index; offset < end; offset += 1) {
      processExpense(state, expenses[offset]);
    }

    if (end < expenses.length) {
      await yieldToMainThread();
    }
  }

  return finalize(state);
};

const fnvUpdateString = (seed: number, value: string): number => {
  let hash = seed;

  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }

  return hash >>> 0;
};

export const hashExpenses = (expenses: Expense[]): string => {
  let hash = 2166136261;

  for (const expense of expenses) {
    hash = fnvUpdateString(hash, expense.id);
    hash = fnvUpdateString(hash, expense.date);
    hash = fnvUpdateString(hash, expense.category);
    hash = Math.imul(hash ^ toCents(expense.amount), 16777619) >>> 0;
  }

  return `${expenses.length}:${hash}`;
};
