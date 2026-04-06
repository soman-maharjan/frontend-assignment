import { memo } from "react";
import { Control, useController } from "react-hook-form";

import type { SplitExpenseFormValues } from "../types/split-expense.types";
import { isValidCurrencyInput, sanitizeCurrencyInput } from "../lib/currency";

type SplitRowProps = {
  control: Control<SplitExpenseFormValues>;
  index: number;
  disableRemove: boolean;
  onRemove: (index: number) => void;
};

export const SplitRow = memo(function SplitRow({
  control,
  index,
  disableRemove,
  onRemove,
}: SplitRowProps) {
  const costCenter = useController({
    control,
    name: `splits.${index}.costCenter` as const,
    rules: {
      validate: (value) => value.trim().length > 0 || "",
    },
  });

  const amount = useController({
    control,
    name: `splits.${index}.amount` as const,
    rules: {
      validate: (value) =>
        isValidCurrencyInput(value) || "Amount must be valid currency.",
    },
  });

  return (
    <tr className="border-b border-slate-100">
      <td className="px-3 py-2 text-sm text-slate-500 w-12">{index + 1}</td>
      <td className="px-3 py-2">
        <div className="space-y-1">
          <input
            data-field-name={`splits.${index}.costCenter`}
            aria-invalid={costCenter.fieldState.error ? "true" : "false"}
            value={costCenter.field.value ?? ""}
            onChange={costCenter.field.onChange}
            onBlur={costCenter.field.onBlur}
            placeholder="Cost center"
            className={`w-full rounded-md border px-3 py-2 text-sm focus:outline-none focus:ring-2 ${
              costCenter.fieldState.error
                ? "border-rose-300 bg-rose-50/40 focus:ring-rose-300"
                : "border-slate-300 focus:ring-indigo-500"
            }`}
          />
          {costCenter.fieldState.error?.message ? (
            <p className="mt-1 text-[11px] leading-4 text-rose-600">
              {costCenter.fieldState.error.message}
            </p>
          ) : null}
        </div>
      </td>
      <td className="px-3 py-2 w-44">
        <div className="space-y-1">
          <div className="relative">
            <span className="absolute left-3 top-2.5 text-sm text-slate-500">
              $
            </span>
            <input
              data-field-name={`splits.${index}.amount`}
              aria-invalid={amount.fieldState.error ? "true" : "false"}
              inputMode="decimal"
              value={amount.field.value ?? ""}
              onChange={(event) => {
                const sanitized = sanitizeCurrencyInput(event.target.value);
                amount.field.onChange(sanitized);
              }}
              onBlur={amount.field.onBlur}
              placeholder="0.00"
              className={`w-full rounded-md border pl-7 pr-3 py-2 text-sm text-right font-mono focus:outline-none focus:ring-2 ${
                amount.fieldState.error
                  ? "border-rose-300 bg-rose-50/40 focus:ring-rose-300"
                  : "border-slate-300 focus:ring-indigo-500"
              }`}
            />
          </div>
          {amount.fieldState.error?.message ? (
            <p className="mt-1 text-[11px] leading-4 text-rose-600">
              {amount.fieldState.error.message}
            </p>
          ) : null}
        </div>
      </td>
      <td className="px-3 py-2 w-24 text-right">
        <button
          type="button"
          disabled={disableRemove}
          onClick={() => onRemove(index)}
          className="rounded-md border border-slate-300 px-2.5 py-1 text-xs text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Remove
        </button>
      </td>
    </tr>
  );
});
