"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import {
  buildExpenseInsights,
  buildExpenseInsightsInChunks,
  EMPTY_EXPENSE_INSIGHTS,
  hashExpenses,
} from "@/app/insights/lib/expense-insights";
import { ExpenseInsights } from "@/app/insights/types";

import { Expense } from "@/services/api.mock";

interface UseExpenseInsightsResult {
  insights: ExpenseInsights;
  isProcessing: boolean;
}

export const useExpenseInsights = (
  expenses: Expense[],
): UseExpenseInsightsResult => {
  const [insights, setInsights] = useState<ExpenseInsights>(
    EMPTY_EXPENSE_INSIGHTS,
  );
  const [isProcessing, setIsProcessing] = useState(false);
  const cacheRef = useRef<Map<string, ExpenseInsights>>(new Map());

  const dataHash = useMemo(() => hashExpenses(expenses), [expenses]);

  useEffect(() => {
    let isCancelled = false;

    const cached = cacheRef.current.get(dataHash);
    if (cached) {
      setInsights(cached);
      setIsProcessing(false);
      return () => {
        isCancelled = true;
      };
    }

    const compute = async () => {
      setIsProcessing(true);

      const next =
        expenses.length > 1000
          ? await buildExpenseInsightsInChunks(expenses, 600)
          : buildExpenseInsights(expenses);

      if (isCancelled) {
        return;
      }

      cacheRef.current.set(dataHash, next);
      setInsights(next);
      setIsProcessing(false);
    };

    void compute();

    return () => {
      isCancelled = true;
    };
  }, [dataHash, expenses]);

  return { insights, isProcessing };
};
