"use client";

import { useSyncExternalStore } from "react";
import type { Theme } from "@/constants/interfaces";
import {
  THEME_CHANGE_EVENT,
  getTheme,
} from "@/libs/funcs/themeDetection";

const SERVER_THEME: Theme = "light";

function subscribe(onStoreChange: () => void) {
  if (typeof window === "undefined") {
    return () => {};
  }

  const handleChange = () => onStoreChange();

  window.addEventListener(THEME_CHANGE_EVENT, handleChange);
  window.addEventListener("storage", handleChange);

  const media =
    typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-color-scheme: dark)")
      : null;
  media?.addEventListener("change", handleChange);

  return () => {
    window.removeEventListener(THEME_CHANGE_EVENT, handleChange);
    window.removeEventListener("storage", handleChange);
    media?.removeEventListener("change", handleChange);
  };
}

export function useTheme(): Theme {
  return useSyncExternalStore(subscribe, getTheme, () => SERVER_THEME);
}
