import { toCents } from "./currency";
import type { BalanceState, SplitRowInput } from "../types/split-expense.types";

export const calculateSplitTotalCents = (splits: SplitRowInput[]): bigint =>
  splits.reduce((sum, split) => sum + toCents(split.amount), 0n);

export const calculateRemainingCents = (
  parentAmount: string,
  splits: SplitRowInput[],
): { parentCents: bigint; splitTotalCents: bigint; remainingCents: bigint } => {
  const parentCents = toCents(parentAmount);
  const splitTotalCents = calculateSplitTotalCents(splits);

  return {
    parentCents,
    splitTotalCents,
    remainingCents: parentCents - splitTotalCents,
  };
};

export const getBalanceState = (remainingCents: bigint): BalanceState => {
  if (remainingCents === 0n) {
    return "balanced";
  }

  if (remainingCents > 0n) {
    return "underallocated";
  }

  return "overallocated";
};

export const splitEqually = (
  parentCents: bigint,
  rowCount: number,
): bigint[] => {
  if (rowCount <= 0 || parentCents < 0n) return [];

  const divisor = BigInt(rowCount);
  const baseCents = parentCents / divisor;
  const residualCents = parentCents % divisor;

  return Array.from(
    { length: rowCount },
    (_, index) => baseCents + (BigInt(index) < residualCents ? 1n : 0n),
  );
};

export const rebalanceExistingSplits = (
  parentCents: bigint,
  currentAmounts: bigint[],
): bigint[] | null => {
  if (currentAmounts.length === 0) {
    return null;
  }

  const nextAmounts = [...currentAmounts];
  const currentTotal = nextAmounts.reduce((sum, amount) => sum + amount, 0n);
  const delta = parentCents - currentTotal;

  if (delta === 0n) {
    return nextAmounts;
  }

  if (delta > 0n) {
    const increments = splitEqually(delta, nextAmounts.length);

    return nextAmounts.map((amount, index) => amount + increments[index]);
  }

  let remainingToRemove = -delta;
  const sortedIndices = nextAmounts
    .map((amount, index) => ({ amount, index }))
    .sort((a, b) => {
      if (a.amount === b.amount) {
        return 0;
      }

      return a.amount > b.amount ? -1 : 1;
    })
    .map((entry) => entry.index);

  for (const index of sortedIndices) {
    if (remainingToRemove === 0n) {
      break;
    }

    const reduction =
      nextAmounts[index] < remainingToRemove
        ? nextAmounts[index]
        : remainingToRemove;

    nextAmounts[index] -= reduction;
    remainingToRemove -= reduction;
  }

  if (remainingToRemove > 0n) {
    return null;
  }

  return nextAmounts;
};
