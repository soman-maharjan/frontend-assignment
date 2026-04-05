import { toast } from "sonner";
import { useCallback, useEffect, useMemo, useState } from "react";
import { FieldPath, useFieldArray, useForm, useWatch } from "react-hook-form";

import {
  SPLIT_DRAFT_STORAGE_KEY,
  createDefaultSplitExpenseValues,
} from "../constants";
import {
  calculateRemainingCents,
  getBalanceState,
  rebalanceExistingSplits,
  splitEqually,
} from "../lib/split-balance";
import {
  splitDraftSchema,
  splitExpenseSchema,
} from "../schema/split-expense.schema";
import type {
  BalanceState,
  SplitExpenseFormValues,
  SplitRowInput,
} from "../types/split-expense.types";
import { fromCents, toCents } from "../lib/currency";
import { clearDraft, readDraft, saveDraft } from "../lib/draft-storage";

const normalizeSplits = (
  splits: SplitRowInput[] | undefined,
): SplitRowInput[] =>
  (splits ?? []).map((split) => ({
    costCenter: split?.costCenter ?? "",
    amount: split?.amount ?? "",
  }));

export const useStrategicSplitForm = () => {
  const [isDraftHydrated, setIsDraftHydrated] = useState(false);

  const form = useForm<SplitExpenseFormValues>({
    mode: "onTouched",
    reValidateMode: "onChange",
    defaultValues: createDefaultSplitExpenseValues(),
  });

  const {
    control,
    clearErrors,
    getValues,
    reset,
    setError,
    setValue,
    trigger,
    formState: { isSubmitting },
  } = form;

  const fieldArray = useFieldArray({
    control,
    name: "splits",
    keyName: "fieldId",
  });

  const title = useWatch({ control, name: "title" }) ?? "";
  const parentAmount = useWatch({ control, name: "parentAmount" }) ?? "";
  const watchedSplits = useWatch({ control, name: "splits" });

  const splits = useMemo(() => normalizeSplits(watchedSplits), [watchedSplits]);

  const values = useMemo<SplitExpenseFormValues>(
    () => ({
      title,
      parentAmount,
      splits,
    }),
    [parentAmount, splits, title],
  );

  const { parentCents, splitTotalCents, remainingCents } = useMemo(
    () => calculateRemainingCents(parentAmount, splits),
    [parentAmount, splits],
  );

  const balanceState: BalanceState = useMemo(
    () => getBalanceState(remainingCents),
    [remainingCents],
  );

  const focusFieldByName = useCallback((name: string) => {
    const selector = `[data-field-name="${name}"]`;
    const element = document.querySelector<HTMLElement>(selector);

    if (!element) return;

    const scrollContainer = (() => {
      let current = element.parentElement;
      while (current) {
        const style = window.getComputedStyle(current);
        const canScrollY =
          (style.overflowY === "auto" || style.overflowY === "scroll") &&
          current.scrollHeight > current.clientHeight;
        if (canScrollY) return current;
        current = current.parentElement;
      }
      return null;
    })();

    const animateScroll = (
      getCurrent: () => number,
      setCurrent: (value: number) => void,
      target: number,
      durationMs = 900,
    ) => {
      const start = getCurrent();
      const delta = target - start;
      const startTime = performance.now();

      const easeInOut = (t: number) =>
        t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

      const tick = (now: number) => {
        const elapsed = now - startTime;
        const progress = Math.min(elapsed / durationMs, 1);
        const next = start + delta * easeInOut(progress);
        setCurrent(next);

        if (progress < 1) {
          requestAnimationFrame(tick);
          return;
        }

        element.focus();
      };

      requestAnimationFrame(tick);
    };

    if (scrollContainer) {
      const containerRect = scrollContainer.getBoundingClientRect();
      const elementRect = element.getBoundingClientRect();
      const currentScroll = scrollContainer.scrollTop;
      const targetScroll =
        currentScroll +
        (elementRect.top - containerRect.top) -
        scrollContainer.clientHeight / 2 +
        element.clientHeight / 2;

      animateScroll(
        () => scrollContainer.scrollTop,
        (value) => {
          scrollContainer.scrollTop = value;
        },
        targetScroll,
      );
      return;
    }

    const windowTarget =
      window.scrollY +
      element.getBoundingClientRect().top -
      window.innerHeight / 2 +
      element.clientHeight / 2;

    animateScroll(
      () => window.scrollY,
      (value) => window.scrollTo({ top: value }),
      windowTarget,
    );
  }, []);

  const validateOnSubmit = useCallback(async () => {
    clearErrors("parentAmount");
    const fieldsValid = await trigger();

    const currentValues = getValues();
    const validation = splitExpenseSchema.safeParse(currentValues);
    const splitMismatchIssue = validation.success
      ? null
      : validation.error.issues.find(
          (issue) => issue.path.length === 1 && issue.path[0] === "splits",
        );

    if (splitMismatchIssue) {
      setError("parentAmount", {
        type: "manual",
        message: splitMismatchIssue.message,
      });
    }

    const orderedFields: FieldPath<SplitExpenseFormValues>[] = [
      "title",
      "parentAmount",
      ...currentValues.splits.flatMap((_, index) => [
        `splits.${index}.costCenter` as FieldPath<SplitExpenseFormValues>,
        `splits.${index}.amount` as FieldPath<SplitExpenseFormValues>,
      ]),
    ];

    const firstErrorField =
      orderedFields.find(
        (fieldName) => !!form.getFieldState(fieldName).error,
      ) ?? null;

    if (firstErrorField) {
      const targetField = firstErrorField;
      window.setTimeout(() => focusFieldByName(targetField), 0);
    }

    return fieldsValid && !splitMismatchIssue;
  }, [clearErrors, focusFieldByName, form, getValues, setError, trigger]);

  useEffect(() => {
    try {
      const savedDraft = readDraft(SPLIT_DRAFT_STORAGE_KEY);
      if (!savedDraft) return;

      const parsedDraft = splitDraftSchema.safeParse(savedDraft);
      if (parsedDraft.success) {
        reset(parsedDraft.data);
        toast.info("Recovered split draft from local storage.");
      }
    } catch {
      toast.error("Unable to recover draft. Starting with defaults.");
    } finally {
      setIsDraftHydrated(true);
    }
  }, [reset]);

  useEffect(() => {
    if (!isDraftHydrated) return;

    const timeoutId = window.setTimeout(() => {
      saveDraft(SPLIT_DRAFT_STORAGE_KEY, values);
    }, 250);

    return () => window.clearTimeout(timeoutId);
  }, [isDraftHydrated, values]);

  useEffect(() => {
    const parentAmountError = form.getFieldState("parentAmount").error;
    const isManualCrossFieldError = parentAmountError?.type === "manual";

    if (!isManualCrossFieldError) return;
    if (remainingCents !== 0n) return;

    clearErrors("parentAmount");
  }, [clearErrors, form, remainingCents]);

  const addRow = useCallback(() => {
    fieldArray.append({ costCenter: "", amount: "" });
  }, [fieldArray]);

  const addBulkRows = useCallback(
    (count: number) => {
      if (count <= 0) return;

      const nextRows = Array.from({ length: count }, () => ({
        costCenter: "",
        amount: "",
      }));

      fieldArray.append(nextRows);
    },
    [fieldArray],
  );

  const removeRow = useCallback(
    (index: number) => {
      if (fieldArray.fields.length <= 1) {
        toast.error("At least one split row is required.");
        return;
      }

      fieldArray.remove(index);
      toast.message("Split row removed. Remaining balance is now unallocated.");
    },
    [fieldArray],
  );

  const quickSplit = useCallback(() => {
    const rows = getValues("splits");
    const parentValue = getValues("parentAmount");
    const parent = toCents(parentValue);

    if (rows.length === 0 || parent <= 0n) {
      toast.error("Add at least one row and a valid total amount first.");
      return;
    }

    const equallySplitCents = splitEqually(parent, rows.length);

    equallySplitCents.forEach((cents, index) => {
      setValue(`splits.${index}.amount`, fromCents(cents), {
        shouldDirty: true,
        shouldTouch: true,
        shouldValidate: true,
      });
    });

    toast.success("Quick split applied equally across rows.");
  }, [getValues, setValue]);

  const reallocate = useCallback(() => {
    const rows = getValues("splits");
    const parent = toCents(getValues("parentAmount"));

    if (!rows.length) {
      toast.error("At least one split row is required.");
      return;
    }

    const currentAmounts = rows.map((row) => toCents(row.amount));
    const rebalanced = rebalanceExistingSplits(parent, currentAmounts);

    if (!rebalanced) {
      toast.error(
        "Unable to rebalance without creating negative split amounts.",
      );
      return;
    }

    rebalanced.forEach((amount, index) => {
      setValue(`splits.${index}.amount`, fromCents(amount), {
        shouldDirty: true,
        shouldTouch: true,
        shouldValidate: true,
      });
    });

    toast.success("Remaining balance re-allocated across existing rows.");
  }, [getValues, setValue]);

  const resetDraft = useCallback(() => {
    clearDraft(SPLIT_DRAFT_STORAGE_KEY);
    reset(createDefaultSplitExpenseValues());
    toast.message("Draft cleared.");
  }, [reset]);

  const clearPersistedDraft = useCallback(() => {
    clearDraft(SPLIT_DRAFT_STORAGE_KEY);
  }, []);

  return {
    form,
    fieldArray,
    values,
    parentCents,
    splitTotalCents,
    remainingCents,
    balanceState,
    isSubmitting,
    validateOnSubmit,
    actions: {
      addRow,
      addBulkRows,
      removeRow,
      quickSplit,
      reallocate,
      resetDraft,
      clearPersistedDraft,
    },
  };
};
