# Submission Notes

## Scope Completed

**Task 1: Strategic Split (Form State Orchestration)**.

Implemented:

- Strategic Split creation flow via a Radix Dialog from the dashboard
- Dynamic split rows (add, remove, add +10)
- Remaining balance panel with real-time balanced/under/over states
- Cross-field validation for split total vs parent total
- Quick Split utility (equal allocation across rows)
- Re-allocate utility (rebalance existing rows)
- Draft persistence and recovery via local storage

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

## Performance Considerations

- Split rows use `useController` for controlled per-field updates.
- `SplitRow` is memoized to reduce unnecessary re-renders.
- Balance calculations are memoized and operate on compact `bigint` arithmetic.
- Bulk row add (`+10 Rows`) is supported for larger form scenarios.

## Trade-offs

1. Virtualization is not implemented for very large row counts (50+). Current optimization relies on RHF + memoization, which is good but not maximal.
2. Submit gating is enforced by validation and submission guard rather than a strict always-disabled submit button.
3. Mock API `createExpense` accepts `any`; payload mapping is typed client-side, but API typing could be stricter.
4. Draft key is global; multi-user/session namespacing is not yet added.

## What I Would Do With More Time

1. Add automated tests:
   - Unit tests for currency parsing/splitting/reallocation
   - Integration tests for form validation and draft recovery
   - E2E tests for full split creation flow
2. Add row virtualization for extreme row counts and stress-test for input latency.
