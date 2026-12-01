"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { validateData } from "@/lib/backup";
import { getJapanDateTime } from "@/lib/dates";
import { loadStoredData, STORAGE_KEY } from "@/lib/storage";
import type { AppData } from "@/lib/types";

type StorageState = "loading" | "ready" | "invalid" | "unavailable";
type AppContextValue = {
  data: AppData | null;
  today: string;
  nowTime: string;
  storageState: StorageState;
  invalidCopy: string | null;
  saveError: string;
  updateData: (updater: (current: AppData) => AppData) => boolean;
  replaceData: (next: AppData) => boolean;
};

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData | null>(null);
  const [clock, setClock] = useState({ date: "", time: "" });
  const [storageState, setStorageState] = useState<StorageState>("loading");
  const [invalidCopy, setInvalidCopy] = useState<string | null>(null);
  const [saveError, setSaveError] = useState("");
  const currentData = useRef<AppData | null>(null);
  const currentRaw = useRef<string | null>(null);
  const preserveRaw = useRef(false);

  useEffect(() => {
    let active = true;

    function refreshClock() {
      setClock(getJapanDateTime(new Date()));
    }

    function readStorage(initialize: boolean) {
      const now = new Date();
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (!initialize && raw === null && currentData.current) {
          currentRaw.current = null;
          preserveRaw.current = false;
          setInvalidCopy(null);
          setStorageState("ready");
          return;
        }

        const result = loadStoredData(raw, now);
        preserveRaw.current = result.state === "invalid";
        currentRaw.current = raw;
        setInvalidCopy(result.state === "invalid" ? raw : null);
        setStorageState(result.state === "invalid" ? "invalid" : "ready");

        if (result.state !== "invalid" || !currentData.current) {
          currentData.current = result.data;
          setData(result.data);
        }

        if (initialize && result.state === "empty") {
          const initial = JSON.stringify(result.data);
          if (window.localStorage.getItem(STORAGE_KEY) === null) {
            window.localStorage.setItem(STORAGE_KEY, initial);
            currentRaw.current = initial;
          } else {
            readStorage(false);
          }
        }
      } catch {
        setStorageState("unavailable");
        if (!currentData.current) {
          const fallback = loadStoredData("", now).data;
          currentData.current = fallback;
          setData(fallback);
        }
      }
    }

    function synchronize(event: StorageEvent) {
      if (
        event.storageArea === window.localStorage &&
        (event.key === STORAGE_KEY || event.key === null)
      ) {
        readStorage(false);
      }
    }

    queueMicrotask(() => {
      if (active) {
        refreshClock();
        readStorage(true);
      }
    });

    const timer = window.setInterval(refreshClock, 15_000);
    window.addEventListener("focus", refreshClock);
    window.addEventListener("storage", synchronize);

    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener("focus", refreshClock);
      window.removeEventListener("storage", synchronize);
    };
  }, []);

  function persist(next: AppData) {
    setSaveError("");
    if (!validateData(next)) {
      setSaveError("入力内容を確認してください。保存データの形式に合わない項目があります。");
      return false;
    }

    try {
      if (window.localStorage.getItem(STORAGE_KEY) !== currentRaw.current) {
        setSaveError("別のタブで保存データが変わりました。画面を再読み込みして確認してください。");
        return false;
      }

      const raw = JSON.stringify(next);
      window.localStorage.setItem(STORAGE_KEY, raw);
      currentRaw.current = raw;
      preserveRaw.current = false;
      currentData.current = next;
      setData(next);
      setInvalidCopy(null);
      setStorageState("ready");
      return true;
    } catch {
      setSaveError("保存できませんでした。ブラウザの保存領域をご確認ください。");
      return false;
    }
  }

  function updateData(updater: (current: AppData) => AppData) {
    if (preserveRaw.current) {
      setSaveError("バックアップ画面から保存データを復元してください。");
      return false;
    }

    return currentData.current ? persist(updater(currentData.current)) : false;
  }

  return (
    <AppContext.Provider
      value={{
        data,
        today: clock.date,
        nowTime: clock.time,
        storageState,
        invalidCopy,
        saveError,
        updateData,
        replaceData: persist,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error("useApp must be used within AppProvider.");
  }
  return context;
}
