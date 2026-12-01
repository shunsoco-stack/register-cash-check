import {
  DENOMINATIONS,
  type AppData,
  type CashCheck,
  type Counts,
  type Phase,
  type Register,
} from "./types";

export const PHASES = ["opening", "closing"] as const;
export const PHASE_LABELS: Record<Phase, string> = { opening: "開店前", closing: "閉店後" };

export interface PendingCheck {
  register: Register;
  phase: Phase;
}

export function upsertRegister(data: AppData, register: Register): AppData {
  const exists = data.registers.some((item) => item.id === register.id);
  const registers = exists
    ? data.registers.map((item) => (item.id === register.id ? register : item))
    : [...data.registers, register];
  return { ...data, registers };
}

export function removeRegister(data: AppData, id: string): AppData {
  if (data.checks.some((check) => check.registerId === id)) {
    throw new Error("点検記録が残っているため、このレジを削除できません。");
  }

  return { ...data, registers: data.registers.filter((register) => register.id !== id) };
}

export function findCheck(
  data: AppData,
  registerId: string,
  date: string,
  phase: Phase,
): CashCheck | undefined {
  return data.checks.find(
    (check) => check.registerId === registerId && check.date === date && check.phase === phase,
  );
}

export function sameCheckContent(
  left: CashCheck | undefined,
  right: CashCheck | undefined,
): boolean {
  if (!left || !right) {
    return left === right;
  }

  return (
    left.id === right.id &&
    left.registerId === right.registerId &&
    left.date === right.date &&
    left.phase === right.phase &&
    left.time === right.time &&
    left.expected === right.expected &&
    left.otherAmount === right.otherAmount &&
    left.note === right.note &&
    sameCounts(left.counts, right.counts)
  );
}

function sameCounts(left: Counts, right: Counts): boolean {
  return DENOMINATIONS.every((denomination) => left[denomination] === right[denomination]);
}

export function sameRegisterContent(
  left: Register | undefined,
  right: Register | undefined,
): boolean {
  if (!left || !right) {
    return left === right;
  }

  return (
    left.id === right.id &&
    left.name === right.name &&
    left.openingTarget === right.openingTarget &&
    left.changeFloor === right.changeFloor &&
    left.gapThreshold === right.gapThreshold
  );
}

export function upsertCheck(data: AppData, check: CashCheck): AppData {
  const current = findCheck(data, check.registerId, check.date, check.phase);
  const checks = current
    ? data.checks.map((item) => (item.id === current.id ? { ...check, id: current.id } : item))
    : [...data.checks, check];
  return { ...data, checks };
}

export function applyCheckNote(
  data: AppData,
  checkId: string,
  note: string,
  expectedPreviousNote: string,
): AppData | null {
  const latest = data.checks.find((entry) => entry.id === checkId);
  if (!latest || latest.note !== expectedPreviousNote) {
    return null;
  }

  return {
    ...data,
    checks: data.checks.map((entry) => (entry.id === checkId ? { ...entry, note } : entry)),
  };
}

export function getPendingChecks(data: AppData, date: string): PendingCheck[] {
  const completed = new Set(
    data.checks
      .filter((check) => check.date === date)
      .map((check) => `${check.registerId}:${check.phase}`),
  );

  return data.registers.flatMap((register) =>
    PHASES.filter((phase) => !completed.has(`${register.id}:${phase}`)).map((phase) => ({
      register,
      phase,
    })),
  );
}
