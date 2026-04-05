import { toast } from "sonner";
import type { FormEvent } from "react";
import { ReceiptText, X } from "lucide-react";
import { useController } from "react-hook-form";
import * as Dialog from "@radix-ui/react-dialog";
import { useMutation } from "@tanstack/react-query";

import { createExpense } from "@/services/api.mock";

import {
  toCents,
  isValidCurrencyInput,
  sanitizeCurrencyInput,
} from "../lib/currency";
import { SplitActions } from "./split-actions";
import { SplitRowsTable } from "./split-rows-table";
import { createDefaultSplitExpenseValues } from "../constants";
import { mapSplitExpenseToCreatePayload } from "../lib/mappers";
import { RemainingBalanceCard } from "./remaining-balance-card";
import { splitExpenseSchema } from "../schema/split-expense.schema";
import { useStrategicSplitForm } from "../hooks/use-strategic-split-form";

type StrategicSplitDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export const StrategicSplitDialog = ({
  open,
  onOpenChange,
}: StrategicSplitDialogProps) => {
  const {
    form,
    fieldArray,
    parentCents,
    splitTotalCents,
    remainingCents,
    balanceState,
    isSubmitting,
    validateOnSubmit,
    actions,
  } = useStrategicSplitForm();

  const createSplitExpenseMutation = useMutation({
    mutationFn: createExpense,
  });

  const titleField = useController({
    control: form.control,
    name: "title",
    rules: {
      validate: (value) =>
        value.trim().length >= 2 || "Expense title is required.",
    },
  });
  const parentAmountField = useController({
    control: form.control,
    name: "parentAmount",
    rules: {
      validate: (value) =>
        (isValidCurrencyInput(value) && toCents(value) > 0n) ||
        "Total amount must be greater than $0.",
    },
  });

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!(await validateOnSubmit())) return;

    const formValues = form.getValues();
    const parsed = splitExpenseSchema.safeParse(formValues);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Split form is invalid.");
      return;
    }

    try {
      await createSplitExpenseMutation.mutateAsync(
        mapSplitExpenseToCreatePayload(parsed.data),
      );

      actions.clearPersistedDraft();
      form.reset(createDefaultSplitExpenseValues());
      onOpenChange(false);
      toast.success("Split expense saved successfully.");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to save split.",
      );
    }
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Trigger asChild>
        <button className="btn btn-primary flex items-center gap-2 shadow-indigo-100">
          <ReceiptText className="w-4 h-4" /> New Expense
        </button>
      </Dialog.Trigger>

      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-slate-950/40 backdrop-blur-[1px]" />
        <Dialog.Content className="fixed left-1/2 top-1/2 w-[min(94vw,980px)] max-h-[90vh] -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-slate-200 bg-white shadow-2xl">
          <form onSubmit={handleSubmit} className="flex flex-col max-h-[90vh]">
            <div className="flex items-start justify-between border-b border-slate-200 px-6 py-5">
              <div>
                <Dialog.Title className="text-xl font-semibold text-slate-900">
                  Strategic Split
                </Dialog.Title>
              </div>
              <Dialog.Close asChild>
                <button
                  type="button"
                  className="rounded-md p-2 text-slate-500 hover:bg-slate-100"
                  aria-label="Close"
                >
                  <X className="h-4 w-4" />
                </button>
              </Dialog.Close>
            </div>

            <div className="overflow-y-auto px-6 py-5 space-y-5">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <label className="space-y-1.5">
                  <span className="text-sm font-medium text-slate-700">
                    Expense title
                  </span>
                  <input
                    data-field-name="title"
                    aria-invalid={
                      titleField.fieldState.error ? "true" : "false"
                    }
                    value={titleField.field.value ?? ""}
                    onChange={titleField.field.onChange}
                    onBlur={titleField.field.onBlur}
                    className={`w-full rounded-md border px-3 py-2 text-sm focus:outline-none focus:ring-2 ${
                      titleField.fieldState.error
                        ? "border-rose-300 bg-rose-50/40 focus:ring-rose-300"
                        : "border-slate-300 focus:ring-indigo-500"
                    }`}
                    placeholder="Annual SaaS Subscription"
                  />
                  {titleField.fieldState.error?.message ? (
                    <p className="mt-1 text-[11px] leading-4 text-rose-600">
                      {titleField.fieldState.error.message}
                    </p>
                  ) : null}
                </label>

                <label className="space-y-1.5">
                  <span className="text-sm font-medium text-slate-700">
                    Total amount
                  </span>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-sm text-slate-500">
                      $
                    </span>
                    <input
                      data-field-name="parentAmount"
                      aria-invalid={
                        parentAmountField.fieldState.error ? "true" : "false"
                      }
                      inputMode="decimal"
                      value={parentAmountField.field.value ?? ""}
                      onChange={(event) => {
                        const sanitized = sanitizeCurrencyInput(
                          event.target.value,
                        );
                        parentAmountField.field.onChange(sanitized);
                      }}
                      onBlur={parentAmountField.field.onBlur}
                      className={`w-full rounded-md border pl-7 pr-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 ${
                        parentAmountField.fieldState.error
                          ? "border-rose-300 bg-rose-50/40 focus:ring-rose-300"
                          : "border-slate-300 focus:ring-indigo-500"
                      }`}
                      placeholder="5000.00"
                    />
                  </div>
                  {parentAmountField.fieldState.error?.message ? (
                    <p className="mt-1 text-[11px] leading-4 text-rose-600">
                      {parentAmountField.fieldState.error.message}
                    </p>
                  ) : null}
                </label>
              </div>

              <div className="rounded-xl border border-slate-200 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="text-sm font-semibold text-slate-700">
                    Split rows
                  </h3>
                  <SplitActions
                    onAddRow={actions.addRow}
                    onAddTenRows={() => actions.addBulkRows(10)}
                    onQuickSplit={actions.quickSplit}
                    onReallocate={actions.reallocate}
                  />
                </div>

                <SplitRowsTable
                  control={form.control}
                  rows={fieldArray.fields}
                  onRemoveRow={actions.removeRow}
                />
              </div>

              <RemainingBalanceCard
                parentCents={parentCents}
                splitTotalCents={splitTotalCents}
                remainingCents={remainingCents}
                balanceState={balanceState}
              />
            </div>

            <div className="flex items-center justify-between border-t border-slate-200 px-6 py-4">
              <p className="text-xs text-slate-500"></p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={actions.resetDraft}
                  className="btn btn-outline"
                >
                  Reset Draft
                </button>
                <button
                  type="submit"
                  disabled={
                    isSubmitting || createSplitExpenseMutation.isPending
                  }
                  className="btn btn-primary disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {createSplitExpenseMutation.isPending
                    ? "Saving..."
                    : "Submit Split"}
                </button>
              </div>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
