"use client";

import { useSyncExternalStore } from "react";
import type { Theme } from "@/constants/interfaces";
import {
  THEME_CHANGE_EVENT,
  getTheme,
} from "@/libs/funcs/themeDetection";

const SERVER_THEME: Theme = "dark";

function subscribe(onStoreChange: () => void) {
  if (typeof window === "undefined") {
    return () => {};
  }

  const handleChange = () => onStoreChange();

  window.addEventListener(THEME_CHANGE_EVENT, handleChange);
  window.addEventListener("storage", handleChange);

  return () => {
    window.removeEventListener(THEME_CHANGE_EVENT, handleChange);
    window.removeEventListener("storage", handleChange);
  };
}

export function useTheme(): Theme {
  return useSyncExternalStore(subscribe, getTheme, () => SERVER_THEME);
}
