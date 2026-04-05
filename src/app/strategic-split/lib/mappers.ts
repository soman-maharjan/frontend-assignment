import { fromCents, toCents } from "./currency";
import type { SplitExpenseInput } from "../schema/split-expense.schema";

export const mapSplitExpenseToCreatePayload = (values: SplitExpenseInput) => {
  const amountMinor = toCents(values.parentAmount);

  return {
    title: values.title,
    amount: fromCents(amountMinor),
    amountMinor: amountMinor.toString(),
    category: "Strategic Split",
    employee: "Current User",
    status: "pending" as const,
    splits: values.splits.map((split) => {
      const splitMinor = toCents(split.amount);

      return {
        costCenter: split.costCenter,
        amount: fromCents(splitMinor),
        amountMinor: splitMinor.toString(),
      };
    }),
  };
};
