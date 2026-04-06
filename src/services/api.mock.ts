/**
 * Simulated backend for the Velorona Interview Assignment.
 * These functions have intentional random failures and delays to
 * test handling of real-world networking scenarios.
 */

export interface Expense {
  id: string;
  title: string;
  amount: number;
  status: "pending" | "approved" | "rejected" | "archived";
  category: string;
  employee: string;
  date: string;
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const INITIAL_DATA: Expense[] = Array.from({ length: 20 }, (_, i) => ({
  id: `exp-${i + 1}`,
  title: [
    "Dinner with Client",
    "Uber to Airport",
    "Coworking Pass",
    "Figma Subscription",
    "Cloud Hosting",
    "Office Snacks",
  ][i % 6],
  amount: Number((85 + ((i * 37) % 420) + (i % 3) * 0.45).toFixed(2)),
  status: "pending",
  category: ["Travel", "Software", "Meals", "Office Supplies"][i % 4],
  employee: ["Jane Doe", "John Smith", "Alice Johnson"][i % 3],
  date: new Date(Date.now() - i * 86400000).toISOString(),
}));

const MONTH_SEASONALITY = [
  0.92, 0.88, 0.97, 1.03, 1.12, 1.2, 1.18, 1.11, 1.05, 1.08, 1.16, 1.29,
];

const GAP_MONTHS_BY_YEAR: Record<number, number[]> = {
  2021: [1],
  2022: [4, 8],
  2023: [2],
  2024: [6],
  2025: [0, 9],
  2026: [5],
};

const INSIGHT_CATEGORIES = [
  { name: "Software", title: "SaaS Billing", weight: 1.42 },
  { name: "Infrastructure", title: "Cloud Usage", weight: 1.34 },
  { name: "Travel", title: "Field Travel", weight: 0.93 },
  { name: "Meals", title: "Team Meals", weight: 0.64 },
  { name: "Office Supplies", title: "Operations Supplies", weight: 0.58 },
  { name: "Marketing", title: "Growth Campaign", weight: 1.14 },
  { name: "Training", title: "Certification Program", weight: 0.71 },
  { name: "Compliance", title: "Audit & Compliance", weight: 0.79 },
];

const INSIGHT_EMPLOYEES = [
  "Jane Doe",
  "John Smith",
  "Alice Johnson",
  "Arun Shrestha",
  "Mina Parker",
  "Leo Hwang",
  "Priya Das",
  "Carlos Ruiz",
];

const buildInsightExpenses = (): Expense[] => {
  const result: Expense[] = [];
  let idCounter = 1;

  for (let year = 2021; year <= 2026; year += 1) {
    for (let month = 0; month < 12; month += 1) {
      if (GAP_MONTHS_BY_YEAR[year]?.includes(month)) {
        continue;
      }

      const annualTrend = 1 + (year - 2021) * 0.085;
      const seasonalFactor = MONTH_SEASONALITY[month];

      for (
        let categoryIndex = 0;
        categoryIndex < INSIGHT_CATEGORIES.length;
        categoryIndex += 1
      ) {
        const category = INSIGHT_CATEGORIES[categoryIndex];
        const repetitions = 1 + ((year + month + categoryIndex) % 3);

        for (let rep = 0; rep < repetitions; rep += 1) {
          const base = 170 + month * 8 + categoryIndex * 14;
          const variability =
            ((year + month * 11 + categoryIndex * 17 + rep * 23) % 41) - 12;
          const amount = Number(
            (
              base * category.weight * annualTrend * seasonalFactor +
              variability
            ).toFixed(2),
          );

          const day = ((categoryIndex * 3 + rep * 5 + 9) % 27) + 1;
          const date = new Date(Date.UTC(year, month, day)).toISOString();

          const recent = year >= 2025;
          const status: Expense["status"] = recent
            ? rep === 0 && categoryIndex % 4 === 0
              ? "pending"
              : "approved"
            : (categoryIndex + rep + month) % 8 === 0
              ? "archived"
              : "approved";

          result.push({
            id: `ins-${idCounter++}`,
            title: `${category.title} · ${year}`,
            amount: Math.max(amount, 20),
            status,
            category: category.name,
            employee:
              INSIGHT_EMPLOYEES[
                (year + month + categoryIndex + rep) % INSIGHT_EMPLOYEES.length
              ],
            date,
          });
        }
      }
    }
  }

  return result.sort((a, b) => b.date.localeCompare(a.date));
};

const INSIGHT_DATA: Expense[] = buildInsightExpenses();

export const fetchExpenses = async (): Promise<Expense[]> => {
  await wait(600); // Network delay
  return [...INITIAL_DATA];
};

export const fetchInsightExpenses = async (): Promise<Expense[]> => {
  await wait(750); // Slightly heavier analytical endpoint
  return [...INSIGHT_DATA];
};

export const updateExpenseStatus = async (
  id: string,
  status: Expense["status"],
): Promise<{ success: boolean; id: string }> => {
  await wait(800); // Processing delay

  // Intentional failure rate (20%) to test rollback/error handling
  if (Math.random() < 0.2) {
    throw new Error(`Failed to update expense ${id}`);
  }

  return { success: true, id };
};

export const createExpense = async (data: any) => {
  await wait(1000);

  return { id: `exp-${Date.now()}`, ...data };
};
