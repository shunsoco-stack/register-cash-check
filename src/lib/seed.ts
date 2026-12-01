import { calculateTotal, CHANGE_DENOMINATIONS, createEmptyCounts, DENOMINATIONS } from "./counts";
import { addDays, getJapanDateTime } from "./dates";
import { PHASES } from "./registers";
import type { AppData, CashCheck, Counts, Register } from "./types";

export const DEMO_STORE_NAME = "（架空）西口ストア";

type RegisterNumber = 1 | 2 | 3;

const demoRegisters: Record<RegisterNumber, Register> = {
  1: {
    id: "register-1",
    name: "1番レジ",
    openingTarget: 30000,
    changeFloor: 10000,
    gapThreshold: 500,
  },
  2: {
    id: "register-2",
    name: "2番レジ",
    openingTarget: 25000,
    changeFloor: 8000,
    gapThreshold: 300,
  },
  3: {
    id: "register-3",
    name: "3番レジ",
    openingTarget: 20000,
    changeFloor: 6500,
    gapThreshold: 500,
  },
};

interface SeedRecord {
  register: RegisterNumber;
  time: string;
  actual: number;
  largeBills: number;
  gap?: number;
  note?: string;
}

interface SeedDay {
  opening: SeedRecord[];
  closing: SeedRecord[];
}

const seedDays: SeedDay[] = [
  {
    opening: [
      { register: 1, time: "08:41", actual: 30000, largeBills: 15000 },
      {
        register: 2,
        time: "08:56",
        actual: 24000,
        largeBills: 20000,
        note: "千円札が少ないため、開店前に補充する。",
      },
    ],
    closing: [{ register: 1, time: "20:19", actual: 82460, largeBills: 60000 }],
  },
  {
    opening: [
      { register: 1, time: "08:36", actual: 30000, largeBills: 17000 },
      { register: 2, time: "08:48", actual: 25000, largeBills: 15000 },
      { register: 3, time: "09:03", actual: 20000, largeBills: 12000 },
    ],
    closing: [
      {
        register: 1,
        time: "20:17",
        actual: 87240,
        largeBills: 65000,
        gap: 740,
        note: "釣銭用に足した分が想定残高に未反映。",
      },
      {
        register: 2,
        time: "20:28",
        actual: 53190,
        largeBills: 40000,
        gap: -810,
        note: "硬貨を数え直した。締め処理の入力を確認する。",
      },
      { register: 3, time: "19:47", actual: 41500, largeBills: 35000 },
    ],
  },
  {
    opening: [
      { register: 1, time: "08:55", actual: 30000, largeBills: 20000 },
      { register: 2, time: "08:51", actual: 25300, largeBills: 15000 },
      { register: 3, time: "09:12", actual: 20000, largeBills: 10000 },
    ],
    closing: [
      { register: 1, time: "20:29", actual: 79460, largeBills: 55000 },
      { register: 2, time: "20:06", actual: 57000, largeBills: 50000, note: "翌朝の釣銭を補充。" },
    ],
  },
  {
    opening: [
      { register: 1, time: "08:45", actual: 30000, largeBills: 15000 },
      { register: 2, time: "08:53", actual: 25000, largeBills: 15000 },
      {
        register: 3,
        time: "09:04",
        actual: 19500,
        largeBills: 15000,
        note: "釣銭不足で補充。",
      },
    ],
    closing: [
      { register: 1, time: "20:34", actual: 92510, largeBills: 70000 },
      { register: 2, time: "20:09", actual: 46850, largeBills: 34000, gap: -150 },
      { register: 3, time: "19:52", actual: 35890, largeBills: 25000 },
    ],
  },
  {
    opening: [
      { register: 1, time: "08:32", actual: 30000, largeBills: 17000 },
      { register: 2, time: "08:47", actual: 25000, largeBills: 17000 },
      { register: 3, time: "09:06", actual: 20000, largeBills: 12000 },
    ],
    closing: [
      { register: 1, time: "20:14", actual: 80673, largeBills: 60000, gap: 123 },
      { register: 2, time: "20:22", actual: 61040, largeBills: 45000 },
      {
        register: 3,
        time: "19:58",
        actual: 42800,
        largeBills: 30000,
        gap: -700,
        note: "閉店後の現金を再確認。想定残高の転記を確認する。",
      },
    ],
  },
];

const coinProfiles: Partial<Counts>[] = [
  { 500: 3, 100: 6, 50: 2, 10: 3, 5: 2, 1: 8 },
  { 500: 2, 100: 8, 50: 3, 10: 6, 5: 5, 1: 4 },
  { 500: 4, 100: 9, 50: 1, 10: 12, 5: 1, 1: 13 },
  { 500: 1, 100: 12, 50: 6, 10: 4, 5: 3, 1: 2 },
  { 500: 5, 100: 1, 50: 4, 10: 9, 5: 7, 1: 11 },
];

const largeDenominations = DENOMINATIONS.filter((denomination) => denomination > 1000);

function createCounts(record: SeedRecord, profileIndex: number): Counts {
  const coins = coinProfiles[profileIndex % coinProfiles.length];
  const counts = { ...createEmptyCounts(), ...coins };

  let remainingLargeBills = record.largeBills;
  for (const denomination of largeDenominations) {
    counts[denomination] = Math.floor(remainingLargeBills / denomination);
    remainingLargeBills %= denomination;
  }

  let remainingChange = record.actual - calculateTotal(counts);
  for (const denomination of CHANGE_DENOMINATIONS) {
    counts[denomination] += Math.floor(remainingChange / denomination);
    remainingChange %= denomination;
  }

  return counts;
}

export function createSeedData(now: Date): AppData {
  const japanNow = getJapanDateTime(now);
  const registers = Object.values(demoRegisters).map((register) => ({ ...register }));
  const checks: CashCheck[] = [];

  for (const [dayOffset, day] of seedDays.entries()) {
    const date = addDays(japanNow.date, -dayOffset);
    for (const phase of PHASES) {
      for (const [index, record] of day[phase].entries()) {
        const firstOpening = phase === "opening" && index === 0;
        const isLaterToday = dayOffset === 0 && record.time > japanNow.time;
        if (isLaterToday && !firstOpening) {
          continue;
        }

        const register = demoRegisters[record.register];
        const profileIndex = dayOffset + record.register + (phase === "closing" ? 2 : 0);
        checks.push({
          id: `${register.id}-${date}-${phase}`,
          registerId: register.id,
          date,
          phase,
          time: isLaterToday ? japanNow.time : record.time,
          expected:
            phase === "opening" ? register.openingTarget : record.actual - (record.gap ?? 0),
          counts: createCounts(record, profileIndex),
          otherAmount: 0,
          note: record.note ?? "",
        });
      }
    }
  }

  return { version: 1, storeName: DEMO_STORE_NAME, registers, checks };
}
