import { Control, FieldArrayWithId } from "react-hook-form";

import { SplitRow } from "./split-row";
import type { SplitExpenseFormValues } from "../types/split-expense.types";

type SplitRowsTableProps = {
  control: Control<SplitExpenseFormValues>;
  rows: FieldArrayWithId<SplitExpenseFormValues, "splits", "fieldId">[];
  onRemoveRow: (index: number) => void;
};

export const SplitRowsTable = ({
  control,
  rows,
  onRemoveRow,
}: SplitRowsTableProps) => {
  return (
    <div className="mt-4 max-h-85 min-h-85 overflow-auto rounded-lg border border-slate-200">
      <table className="w-full border-collapse">
        <thead>
          <tr className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
            <th className="px-3 py-2">#</th>
            <th className="px-3 py-2">Cost Center</th>
            <th className="px-3 py-2">Amount</th>
            <th className="px-3 py-2 text-right">Action</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <SplitRow
              key={row.fieldId}
              control={control}
              index={index}
              disableRemove={rows.length === 1}
              onRemove={onRemoveRow}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
};
