"use client";

import { useSyncExternalStore } from "react";
import type { Lang } from "@/constants/interfaces";
import {
  LANGUAGE_CHANGE_EVENT,
  getLanguage,
} from "@/libs/funcs/languageDetection";

const SERVER_LANGUAGE: Lang = "en";

function subscribe(onStoreChange: () => void) {
  if (typeof window === "undefined") {
    return () => {};
  }

  const handleChange = () => onStoreChange();

  window.addEventListener(LANGUAGE_CHANGE_EVENT, handleChange);
  window.addEventListener("storage", handleChange);

  return () => {
    window.removeEventListener(LANGUAGE_CHANGE_EVENT, handleChange);
    window.removeEventListener("storage", handleChange);
  };
}

export function useLanguage(): Lang {
  return useSyncExternalStore(subscribe, getLanguage, () => SERVER_LANGUAGE);
}
