import { formatCurrency } from "../lib/currency";
import type { BalanceState } from "../types/split-expense.types";

type RemainingBalanceCardProps = {
  parentCents: bigint;
  splitTotalCents: bigint;
  remainingCents: bigint;
  balanceState: BalanceState;
};

const balanceClasses: Record<BalanceState, string> = {
  balanced: "border-emerald-300 bg-emerald-50",
  underallocated: "border-amber-300 bg-amber-50",
  overallocated: "border-rose-300 bg-rose-50",
};

const balanceMessages: Record<BalanceState, string> = {
  balanced: "Balanced. You can submit this split.",
  underallocated: "Unallocated amount remains. Add or rebalance split rows.",
  overallocated: "Over-allocated. Reduce split amounts or use Re-allocate.",
};

export const RemainingBalanceCard = ({
  parentCents,
  splitTotalCents,
  remainingCents,
  balanceState,
}: RemainingBalanceCardProps) => {
  return (
    <div className={`rounded-xl border p-4 ${balanceClasses[balanceState]}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            Remaining Balance
          </p>
          <p className="text-xl font-semibold font-mono">
            {formatCurrency(remainingCents)}
          </p>
        </div>
        <div className="text-sm text-slate-700">
          <p>Total: {formatCurrency(parentCents)}</p>
          <p>Split Total: {formatCurrency(splitTotalCents)}</p>
        </div>
      </div>
      <p className="mt-2 text-xs text-slate-600">
        {balanceMessages[balanceState]}
      </p>
    </div>
  );
};
