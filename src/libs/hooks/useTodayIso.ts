"use client";

import { useSyncExternalStore } from "react";

const DAY_REFRESH_MS = 60_000;

let cachedDayKey = "";
let cachedIso = "";
let refreshTimer: ReturnType<typeof setInterval> | null = null;
const listeners = new Set<() => void>();

function computeTodayIso(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const day = now.getDate();
  const dayKey = `${year}-${month}-${day}`;

  if (dayKey !== cachedDayKey) {
    cachedDayKey = dayKey;
    cachedIso = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}T12:00:00`;
  }

  return cachedIso;
}

function subscribe(onStoreChange: () => void) {
  listeners.add(onStoreChange);

  if (!refreshTimer) {
    refreshTimer = setInterval(() => {
      const previousDayKey = cachedDayKey;
      computeTodayIso();
      if (cachedDayKey !== previousDayKey) {
        listeners.forEach((listener) => listener());
      }
    }, DAY_REFRESH_MS);
  }

  return () => {
    listeners.delete(onStoreChange);
    if (listeners.size === 0 && refreshTimer) {
      clearInterval(refreshTimer);
      refreshTimer = null;
    }
  };
}

/**
 * Returns today's local date as `YYYY-MM-DDT12:00:00` on the client, and an
 * empty string during prerender/hydration so the build never evaluates the
 * current time while prerendering. Updates automatically at midnight.
 */
export function useTodayIso(): string {
  return useSyncExternalStore(subscribe, computeTodayIso, () => "");
}
