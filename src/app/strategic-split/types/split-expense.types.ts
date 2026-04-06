export type SplitRowInput = {
  costCenter: string;
  amount: string;
};

export type SplitExpenseFormValues = {
  title: string;
  parentAmount: string;
  splits: SplitRowInput[];
};

export type BalanceState = "balanced" | "underallocated" | "overallocated";
