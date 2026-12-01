import { DENOMINATIONS, type CashCheck, type Counts, type Denomination } from "./types";

export { DENOMINATIONS } from "./types";

export const CHANGE_DENOMINATIONS = DENOMINATIONS.filter((denomination) => denomination <= 1000);
const yenFormatter = new Intl.NumberFormat("ja-JP");

export function createEmptyCounts(): Counts {
  return Object.fromEntries(DENOMINATIONS.map((denomination) => [denomination, 0])) as Counts;
}

export function calculateTotal(counts: Partial<Counts>, otherAmount = 0): number {
  return DENOMINATIONS.reduce(
    (total, denomination) => total + denomination * (counts[denomination] ?? 0),
    otherAmount,
  );
}

export function calculateChange(counts: Partial<Counts>): number {
  return CHANGE_DENOMINATIONS.reduce(
    (total, denomination) => total + denomination * (counts[denomination] ?? 0),
    0,
  );
}

export function calculateGap(
  check: Pick<CashCheck, "counts" | "otherAmount" | "expected">,
): number {
  return calculateTotal(check.counts, check.otherAmount) - check.expected;
}

export function formatYen(amount: number): string {
  return `${yenFormatter.format(amount)}円`;
}

export function formatDenomination(denomination: Denomination): string {
  const unit = denomination >= 1000 ? "札" : "玉";
  return `${formatYen(denomination)}${unit}`;
}
