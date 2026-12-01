import { calculateChange, DENOMINATIONS } from "./counts";
import { compareCheckTimes, getCheckStatus } from "./discrepancies";
import { PHASE_LABELS } from "./registers";
import type { AppData } from "./types";

const headers = [
  "日付",
  "時刻",
  "レジ",
  "区分",
  "想定残高",
  "実残高",
  "過不足",
  "釣銭",
  "釣銭不足",
  ...DENOMINATIONS.map((denomination) => `${denomination}円`),
  "その他",
  "メモ",
];

function csvField(value: string | number): string {
  const startsWithFormula = typeof value === "string" && /^\s*[=+\-@]/.test(value);
  const startsWithControl = typeof value === "string" && /^\s/.test(value) && value[0] !== " ";
  const field = startsWithFormula || startsWithControl ? `'${value}` : String(value);
  return /[",\r\n]/.test(field) ? `"${field.replaceAll('"', '""')}"` : field;
}

export function createCsv(data: AppData): string {
  const registers = new Map(data.registers.map((register) => [register.id, register]));
  const lines = [headers.join(",")];

  for (const check of [...data.checks].sort(compareCheckTimes)) {
    const register = registers.get(check.registerId);
    if (!register) {
      continue;
    }
    const status = getCheckStatus(check, register);
    const fields = [
      check.date,
      check.time,
      register.name,
      PHASE_LABELS[check.phase],
      check.expected,
      status.total,
      status.gap,
      calculateChange(check.counts),
      status.changeShortfall,
      ...DENOMINATIONS.map((denomination) => check.counts[denomination]),
      check.otherAmount,
      check.note,
    ];
    lines.push(fields.map(csvField).join(","));
  }

  return `\uFEFF${lines.join("\r\n")}\r\n`;
}

export function csvFilename(date: string): string {
  return `レジ現金点検-${date}.csv`;
}
