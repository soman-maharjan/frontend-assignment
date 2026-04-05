import { z } from "zod";

import { formatCurrency, isValidCurrencyInput, toCents } from "../lib/currency";

const splitRowSchema = z.object({
  costCenter: z.string().trim().min(1, ""),
  amount: z
    .string()
    .trim()
    .refine(
      (value) => isValidCurrencyInput(value),
      "Amount must be valid currency.",
    ),
});

export const splitDraftSchema = z.object({
  title: z.string(),
  parentAmount: z.string(),
  splits: z.array(splitRowSchema).min(1),
});

export const splitExpenseSchema = z
  .object({
    title: z.string().trim().min(2, "Expense title is required."),
    parentAmount: z
      .string()
      .trim()
      .refine(
        (value) => isValidCurrencyInput(value) && toCents(value) > 0n,
        "Total amount must be greater than $0.",
      ),
    splits: z.array(splitRowSchema).min(1, "At least one split is required."),
  })
  .superRefine((values, ctx) => {
    const parentCents = toCents(values.parentAmount);
    const splitTotalCents = values.splits.reduce(
      (sum, split) => sum + toCents(split.amount),
      0n,
    );

    if (splitTotalCents !== parentCents) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["splits"],
        message: `Split total (${formatCurrency(splitTotalCents)}) must equal total amount (${formatCurrency(parentCents)}).`,
      });
    }
  });

export type SplitExpenseInput = z.infer<typeof splitExpenseSchema>;
