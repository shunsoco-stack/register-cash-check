import { validateData } from "./backup";
import { createSeedData, DEMO_STORE_NAME } from "./seed";
import type { AppData } from "./types";

export const STORAGE_KEY = "rcc:v1";

export interface StoredData {
  data: AppData;
  state: "empty" | "saved" | "invalid";
}

function readSavedData(raw: string): AppData | null {
  try {
    return validateData(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function loadStoredData(raw: string | null, now: Date): StoredData {
  if (raw === null) {
    return { data: createSeedData(now), state: "empty" };
  }

  const data = readSavedData(raw);
  if (data) {
    return { data, state: "saved" };
  }

  return {
    data: { version: 1, storeName: DEMO_STORE_NAME, registers: [], checks: [] },
    state: "invalid",
  };
}
