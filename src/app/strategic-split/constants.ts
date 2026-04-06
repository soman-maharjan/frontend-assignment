import type { SplitExpenseFormValues } from "./types/split-expense.types";

export const SPLIT_DRAFT_STORAGE_KEY = "__vt_draft_storage";

export const createDefaultSplitExpenseValues = (): SplitExpenseFormValues => ({
  title: "Annual SaaS Subscription",
  parentAmount: "5000.00",
  splits: [
    { costCenter: "Engineering", amount: "2000.00" },
    { costCenter: "Sales", amount: "1500.00" },
    { costCenter: "Operations", amount: "1500.00" },
  ],
});
