import { PHASES } from "./registers";
import type { CashCheck, Phase, Register } from "./types";

export type CheckSlot = {
  register: Register;
  phase: Phase;
  check: CashCheck | undefined;
};

function slotKey(registerId: string, phase: Phase): string {
  return `${registerId}-${phase}`;
}

export function getCheckSlots(
  registers: readonly Register[],
  checks: readonly CashCheck[],
  date: string,
): CheckSlot[] {
  const bySlot = new Map<string, CashCheck>();
  for (const check of checks) {
    if (check.date === date) {
      bySlot.set(slotKey(check.registerId, check.phase), check);
    }
  }

  const slots = registers.flatMap((register) =>
    PHASES.map((phase) => ({
      register,
      phase,
      check: bySlot.get(slotKey(register.id, phase)),
    })),
  );

  return slots.sort((left, right) => Number(Boolean(left.check)) - Number(Boolean(right.check)));
}

export function groupChecksByDate(checks: readonly CashCheck[]): Map<string, CashCheck[]> {
  const days = new Map<string, CashCheck[]>();
  for (const check of checks) {
    const day = days.get(check.date);
    if (day) {
      day.push(check);
    } else {
      days.set(check.date, [check]);
    }
  }

  return days;
}
