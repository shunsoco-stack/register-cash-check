export const DENOMINATIONS = [10000, 5000, 2000, 1000, 500, 100, 50, 10, 5, 1] as const;
export const MAX_YEN = 999_999_999;
export const MAX_COUNT = 999_999;
export const MAX_NAME_LENGTH = 60;
export const MAX_NOTE_LENGTH = 120;
export const MAX_ID_LENGTH = 100;

export type Denomination = (typeof DENOMINATIONS)[number];
export type Counts = Record<Denomination, number>;
export type Phase = "opening" | "closing";

export interface Register {
  id: string;
  name: string;
  openingTarget: number;
  changeFloor: number;
  gapThreshold: number;
}

export interface CashCheck {
  id: string;
  registerId: string;
  date: string;
  phase: Phase;
  time: string;
  expected: number;
  counts: Counts;
  otherAmount: number;
  note: string;
}

export interface AppData {
  version: 1;
  storeName: string;
  registers: Register[];
  checks: CashCheck[];
}
