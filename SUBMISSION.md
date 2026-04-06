# Submission Notes

## Scope Completed

**Task 1: Strategic Split (Form State Orchestration)** and **Task 2: Insightful Transitions (Data Visualization & Animation)**.

Implemented:

- Strategic Split creation flow via a Radix Dialog from the dashboard
- Dynamic split rows (add, remove, add +10)
- Remaining balance panel with real-time balanced/under/over states
- Cross-field validation for split total vs parent total
- Quick Split utility (equal allocation across rows)
- Re-allocate utility (rebalance existing rows)
- Draft persistence and recovery via local storage

Implemented (Task 2):

- Dedicated insights route at `/insights` opened from dashboard `View Insights`
- Annual-to-monthly pivot chart with Framer Motion morph transition
- Contextual tooltip insights with YoY and MoM growth
- Multi-series monthly overlay (top categories) on top of total spend bars
- Gap-aware monthly continuity (all 12 months rendered, including zero-spend periods)
- Memoized and chunked analytics aggregation by year, month, and category
- High-volume mock analytics endpoint (`fetchInsightExpenses`) with multi-year, multi-category history (1000+ points)

## Technical Choices

### 1) Feature-oriented architecture

I implemented Task 1 in a dedicated module:

- `src/app/strategic-split/components/*`
- `src/app/strategic-split/hooks/use-strategic-split-form.ts`
- `src/app/strategic-split/schema/*`
- `src/app/strategic-split/lib/*`
- `src/app/strategic-split/types/*`

This keeps UI, domain logic, validation, and mapping separated and easier to scale.

### 2) Form orchestration with React Hook Form + Zod

- `react-hook-form` manages field state and dynamic rows via `useFieldArray`.
- `splitExpenseSchema` uses `zod.superRefine` for cross-field constraints:
  - `sum(splits) === parentAmount`
- Submit path validates through schema and surfaces cross-field mismatch on the parent amount field.

### 3) Currency precision strategy

Currency values are normalized to **minor units (`bigint` cents)** for all calculations:

- parse/sanitize helpers in `lib/currency.ts`
- totals/balance logic in `lib/split-balance.ts`

This avoids floating-point precision issues during split math.

### 4) Rebalancing behavior

When a row is removed, widowed balance is intentionally left unallocated (explicit UX signal).
The user can then:

- manually edit rows, or
- click **Re-allocate** to distribute delta across existing rows

I chose this behavior to keep user intent explicit and avoid hidden amount shifts.

### 5) Draft persistence

Draft state is auto-saved to `localStorage` (debounced), and recovered on mount if schema-valid.
This protects against accidental dialog close or refresh.

### 6) Insight aggregation pipeline

Task 2 uses a typed analytics layer in `src/app/insights/lib/expense-insights.ts`:

- single-pass grouping into `year -> month -> category`
- YoY and MoM growth calculations
- top-category extraction for contextual tooltips
- 12-month continuity per year (fills empty months with zeroes)

For large datasets, `useExpenseInsights` chunk-processes data (`setTimeout(0)` yields between chunks) and caches results via a content hash to avoid redundant recomputation.

### 7) Transition strategy (morph, not swap)

Implemented a custom SVG chart animated with Framer Motion in `insightful-transitions-panel.tsx`:

- annual view renders aggregated year bars
- monthly view animates in from the selected annual bar geometry (origin x/y/width/height)
- monthly bars then settle into final positions while category lines animate by path length

This gives a visible visual continuity between abstraction levels instead of replacing one chart with another.

## Performance Considerations

- Split rows use `useController` for controlled per-field updates.
- `SplitRow` is memoized to reduce unnecessary re-renders.
- Balance calculations are memoized and operate on compact `bigint` arithmetic.
- Bulk row add (`+10 Rows`) is supported for larger form scenarios.
- Insights pipeline avoids monolithic recompute for large arrays by chunked processing.

## Trade-offs

1. Virtualization is not implemented for very large row counts (50+). Current optimization relies on RHF + memoization, which is good but not maximal.
2. Submit gating is enforced by validation and submission guard rather than a strict always-disabled submit button.
3. Mock API `createExpense` accepts `any`; payload mapping is typed client-side, but API typing could be stricter.
4. Draft key is global; multi-user/session namespacing is not yet added.
5. Insights chart is a custom SVG implementation for transition control; using Recharts primitives would be faster to build but less precise for bar morph choreography.
6. Growth signals are period-over-period and category-share focused; no anomaly detection model is included.

## What I Would Do With More Time

1. Add automated tests:
   - Unit tests for currency parsing/splitting/reallocation
   - Integration tests for form validation and draft recovery
   - E2E tests for full split creation flow
2. Add row virtualization for extreme row counts and stress-test for input latency.
3. Add worker-based off-main-thread aggregation for very large datasets (50k+ points).
