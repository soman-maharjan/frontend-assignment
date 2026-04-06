"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Database, Layers, LoaderCircle } from "lucide-react";

import { fetchInsightExpenses } from "@/services/api.mock";
import { InsightfulTransitionsPanel } from "@/app/insights";

const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

export default function InsightsPage() {
  const { data: expenses = [], isLoading } = useQuery({
    queryKey: ["expenses-insights"],
    queryFn: fetchInsightExpenses,
  });

  const summary = useMemo(() => {
    const years = new Set<number>();
    const categories = new Set<string>();
    const totalAmount = expenses.reduce((sum, expense) => {
      const year = new Date(expense.date).getFullYear();
      if (!Number.isNaN(year)) {
        years.add(year);
      }

      categories.add(expense.category);
      return sum + expense.amount;
    }, 0);

    return {
      points: expenses.length,
      years: years.size,
      categories: categories.size,
      totalAmount,
    };
  }, [expenses]);

  return (
    <div className="max-w-7xl mx-auto p-8 space-y-6">
      <header className="flex flex-wrap gap-4 justify-between items-start">
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-700 mb-3"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Expense Operations
          </Link>
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-slate-900">
            Spending Insights
          </h1>
          <p className="text-slate-500 mt-1">
            Dedicated analytics view with high-volume mock history.
          </p>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <article className="card py-4 px-5">
          <p className="text-xs uppercase tracking-wide text-slate-500 flex items-center gap-1.5">
            <Database className="w-3.5 h-3.5" />
            Data Points
          </p>
          <p className="text-2xl font-semibold text-slate-900 mt-1">
            {summary.points.toLocaleString()}
          </p>
        </article>
        <article className="card py-4 px-5">
          <p className="text-xs uppercase tracking-wide text-slate-500 flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5" />
            Years / Categories
          </p>
          <p className="text-2xl font-semibold text-slate-900 mt-1">
            {summary.years} / {summary.categories}
          </p>
        </article>
        <article className="card py-4 px-5">
          <p className="text-xs uppercase tracking-wide text-slate-500">
            Aggregate Spend
          </p>
          <p className="text-2xl font-semibold text-slate-900 mt-1">
            {currencyFormatter.format(summary.totalAmount)}
          </p>
        </article>
      </div>

      {isLoading ? (
        <div className="card h-[420px] flex flex-col items-center justify-center text-slate-500 gap-2">
          <LoaderCircle className="w-5 h-5 animate-spin text-indigo-500" />
          Loading insight dataset...
        </div>
      ) : (
        <InsightfulTransitionsPanel expenses={expenses} />
      )}
    </div>
  );
}
