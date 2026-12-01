export interface JapanDateTime {
  date: string;
  time: string;
}

const japanFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Tokyo",
  calendar: "gregory",
  numberingSystem: "latn",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

export function getJapanDateTime(now: Date): JapanDateTime {
  const parts = japanFormatter.formatToParts(now);

  function readPart(type: Intl.DateTimeFormatPartTypes): string {
    const part = parts.find((item) => item.type === type);
    if (!part) {
      throw new RangeError("日本時間を取得できませんでした。");
    }
    return part.value;
  }

  const year = readPart("year").padStart(4, "0");
  const month = readPart("month");
  const day = readPart("day");
  const hour = readPart("hour");
  const minute = readPart("minute");
  return { date: `${year}-${month}-${day}`, time: `${hour}:${minute}` };
}

export function isValidDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000")) {
    return false;
  }

  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(`${value}T`);
}

export function isValidTime(value: unknown): value is string {
  return typeof value === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

export function addDays(date: string, offset: number): string {
  if (!isValidDate(date) || !Number.isInteger(offset)) {
    throw new RangeError("日付または日数が正しくありません。");
  }

  const shifted = new Date(`${date}T00:00:00Z`);
  shifted.setUTCDate(shifted.getUTCDate() + offset);
  const result = shifted.toISOString().slice(0, 10);
  if (!isValidDate(result)) {
    throw new RangeError("指定された日付は扱えません。");
  }
  return result;
}

export function recentDates(date: string, count = 5): string[] {
  return Array.from({ length: count }, (_, index) => addDays(date, -index));
}
