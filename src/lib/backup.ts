import { getJapanDateTime, isValidDate, isValidTime, type JapanDateTime } from "./dates";
import { PHASES } from "./registers";
import {
  DENOMINATIONS,
  MAX_COUNT,
  MAX_ID_LENGTH,
  MAX_NAME_LENGTH,
  MAX_NOTE_LENGTH,
  MAX_YEN,
  type AppData,
  type CashCheck,
  type Counts,
  type Register,
} from "./types";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isText(value: unknown, maxLength: number, multiline = false): value is string {
  if (typeof value !== "string" || value.length > maxLength || (!multiline && !value.trim())) {
    return false;
  }
  for (const character of value) {
    const code = character.charCodeAt(0);
    const whitespace = character === "\t" || character === "\n" || character === "\r";
    if ((code < 32 || code === 127) && !(multiline && whitespace)) {
      return false;
    }
  }
  return true;
}

function isAmount(value: unknown, max: number): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0 && value <= max;
}

function isCounts(value: unknown): value is Counts {
  return (
    isRecord(value) &&
    Object.keys(value).length === DENOMINATIONS.length &&
    DENOMINATIONS.every((denomination) => isAmount(value[denomination], MAX_COUNT))
  );
}

function isRegister(value: unknown): value is Register {
  return (
    isRecord(value) &&
    isText(value.id, MAX_ID_LENGTH) &&
    isText(value.name, MAX_NAME_LENGTH) &&
    isAmount(value.openingTarget, MAX_YEN) &&
    isAmount(value.changeFloor, MAX_YEN) &&
    isAmount(value.gapThreshold, MAX_YEN)
  );
}

function isCheck(value: unknown): value is CashCheck {
  return (
    isRecord(value) &&
    isText(value.id, MAX_ID_LENGTH) &&
    isText(value.registerId, MAX_ID_LENGTH) &&
    isValidDate(value.date) &&
    isValidTime(value.time) &&
    PHASES.some((phase) => phase === value.phase) &&
    isAmount(value.expected, MAX_YEN) &&
    isCounts(value.counts) &&
    isAmount(value.otherAmount, MAX_YEN) &&
    isText(value.note, MAX_NOTE_LENGTH, true)
  );
}

export function validateData(value: unknown, cutoff?: JapanDateTime): AppData | null {
  if (
    !isRecord(value) ||
    value.version !== 1 ||
    !isText(value.storeName, MAX_NAME_LENGTH) ||
    !Array.isArray(value.registers) ||
    !Array.isArray(value.checks)
  ) {
    return null;
  }

  const registers: unknown[] = Array.from(value.registers);
  const checks: unknown[] = Array.from(value.checks);
  if (!registers.every(isRegister) || !checks.every(isCheck)) {
    return null;
  }

  const registerIds = new Set(registers.map((register) => register.id));
  if (registerIds.size !== registers.length) {
    return null;
  }

  const checkIds = new Set<string>();
  const checkSlots = new Set<string>();
  for (const check of checks) {
    const slot = JSON.stringify([check.registerId, check.date, check.phase]);
    if (!registerIds.has(check.registerId) || checkIds.has(check.id) || checkSlots.has(slot)) {
      return null;
    }
    if (
      cutoff &&
      (check.date > cutoff.date || (check.date === cutoff.date && check.time > cutoff.time))
    ) {
      return null;
    }
    checkIds.add(check.id);
    checkSlots.add(slot);
  }

  return { version: 1, storeName: value.storeName, registers, checks };
}

export function serializeBackup(data: AppData): string {
  return `${JSON.stringify(data, null, 2)}\n`;
}

export function parseBackup(raw: string, now: Date): AppData {
  let value: unknown;
  try {
    value = JSON.parse(raw.replace(/^\uFEFF/, ""));
  } catch {
    throw new Error("JSONファイルを読み込めませんでした。");
  }

  const data = validateData(value, getJapanDateTime(now));
  if (!data) {
    throw new Error("バックアップの形式、点検日時、または点検内容を確認してください。");
  }
  return data;
}
