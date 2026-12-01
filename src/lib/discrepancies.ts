import { calculateChange, calculateTotal } from "./counts";
import { getPendingChecks } from "./registers";
import type { AppData, CashCheck, Register } from "./types";

export interface CheckStatus {
  total: number;
  gap: number;
  isGap: boolean;
  changeShortfall: number;
}

export interface CheckIssue extends CheckStatus {
  check: CashCheck;
  register: Register;
}

export interface DailySummary {
  date: string;
  pending: number;
  gaps: number;
  changeShortages: number;
}

export function getCheckStatus(check: CashCheck, register: Register): CheckStatus {
  const total = calculateTotal(check.counts, check.otherAmount);
  const gap = total - check.expected;
  return {
    total,
    gap,
    isGap: Math.abs(gap) > register.gapThreshold,
    changeShortfall: Math.max(0, register.changeFloor - calculateChange(check.counts)),
  };
}

export function getIssues(data: AppData, date?: string): CheckIssue[] {
  const registers = new Map(data.registers.map((register) => [register.id, register]));
  const issues: CheckIssue[] = [];

  for (const check of data.checks) {
    if (date && check.date !== date) {
      continue;
    }
    const register = registers.get(check.registerId);
    if (!register) {
      continue;
    }
    const status = getCheckStatus(check, register);
    if (status.isGap || status.changeShortfall > 0) {
      issues.push({ check, register, ...status });
    }
  }

  return issues.sort((first, second) => compareCheckTimes(first.check, second.check));
}

export function compareCheckTimes(first: CashCheck, second: CashCheck): number {
  return second.date.localeCompare(first.date) || second.time.localeCompare(first.time);
}

export function getDailySummary(data: AppData, date: string): DailySummary {
  const issues = getIssues(data, date);
  return {
    date,
    pending: getPendingChecks(data, date).length,
    gaps: issues.filter((issue) => issue.isGap).length,
    changeShortages: issues.filter((issue) => issue.changeShortfall > 0).length,
  };
}
