import { Plus, RefreshCcw } from "lucide-react";

type SplitActionsProps = {
  onAddRow: () => void;
  onAddTenRows: () => void;
  onQuickSplit: () => void;
  onReallocate: () => void;
};

export const SplitActions = ({
  onAddRow,
  onAddTenRows,
  onQuickSplit,
  onReallocate,
}: SplitActionsProps) => {
  return (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        onClick={onAddRow}
        className="btn btn-outline text-sm flex items-center gap-1"
      >
        <Plus className="h-4 w-4" /> Add Row
      </button>
      <button
        type="button"
        onClick={onAddTenRows}
        className="btn btn-outline text-sm"
      >
        +10 Rows
      </button>
      <button
        type="button"
        onClick={onQuickSplit}
        className="btn btn-outline text-sm"
      >
        Quick Split
      </button>
      <button
        type="button"
        onClick={onReallocate}
        className="btn btn-outline text-sm flex items-center gap-1"
      >
        <RefreshCcw className="h-3.5 w-3.5" /> Re-allocate
      </button>
    </div>
  );
};
