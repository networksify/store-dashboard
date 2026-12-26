"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  type ReactNode,
} from "react";
import type { Lang } from "@/constants/interfaces";
import { LANGUAGES } from "@/libs/funcs/languageDetection";
import {
  dictionaries,
  translate,
  type TranslateFn,
  type TranslationKey,
  type TranslationVars,
} from "@/configs/translate/dictionary";
import {
  applyLanguage,
  setLanguage as persistLanguage,
} from "@/libs/funcs/languageDetection";
import { useLanguage } from "@/libs/funcs/useLanguage";

export interface I18nContextValue {
  lang: Lang;
  dir: "ltr" | "rtl";
  t: TranslateFn;
  setLang: (lang: Lang) => void;
  toggleLang: () => void;
  languages: readonly Lang[];
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const lang = useLanguage();

  useEffect(() => {
    applyLanguage(lang);
  }, [lang]);

  const t = useCallback<TranslateFn>(
    (key: TranslationKey, vars?: TranslationVars) =>
      translate(lang, key, vars),
    [lang],
  );

  const setLang = useCallback((nextLang: Lang) => {
    persistLanguage(nextLang);
  }, []);

  const toggleLang = useCallback(() => {
    const currentIndex = LANGUAGES.indexOf(lang);
    const nextLang =
      LANGUAGES[(currentIndex + 1) % LANGUAGES.length] ?? LANGUAGES[0];
    persistLanguage(nextLang);
  }, [lang]);

  const value = useMemo<I18nContextValue>(
    () => ({
      lang,
      dir: lang === "ar" ? "rtl" : "ltr",
      t,
      setLang,
      toggleLang,
      languages: Object.keys(dictionaries) as Lang[],
    }),
    [lang, t, setLang, toggleLang],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const context = useContext(I18nContext);

  if (!context) {
    throw new Error("useI18n must be used within an I18nProvider.");
  }

  return context;
}
