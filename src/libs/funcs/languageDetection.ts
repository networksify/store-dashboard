import type { Lang } from "@/constants/interfaces";

const DEFAULT_LANGUAGE: Lang = "en";

export const LANGUAGES: readonly Lang[] = ["en", "ar", "tr"];

export const LANGUAGE_CHANGE_EVENT = "languagechange";
export const LANGUAGE_STORAGE_KEY = "lang";

export function isLang(value: unknown): value is Lang {
  return value === "en" || value === "ar" || value === "tr";
}

export function applyLanguage(lang: Lang) {
  if (typeof document === "undefined") {
    return;
  }

  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
}

export function getLanguage(): Lang {
  if (typeof window === "undefined") {
    return DEFAULT_LANGUAGE;
  }

  try {
    const language = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (isLang(language)) {
      return language;
    }
    return DEFAULT_LANGUAGE;
  } catch {
    return DEFAULT_LANGUAGE;
  }
}

export function setLanguage(lang: Lang) {
  if (typeof window === "undefined") {
    return;
  }

  try {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
  } catch {
    // Ignore storage failures and still apply the language for this session.
  }

  applyLanguage(lang);
  window.dispatchEvent(
    new CustomEvent<Lang>(LANGUAGE_CHANGE_EVENT, { detail: lang }),
  );
}

export function subscribeLanguage(listener: (lang: Lang) => void) {
  if (typeof window === "undefined") {
    return () => {};
  }

  const handler = (event: Event) => {
    listener((event as CustomEvent<Lang>).detail);
  };

  window.addEventListener(LANGUAGE_CHANGE_EVENT, handler);
  return () => window.removeEventListener(LANGUAGE_CHANGE_EVENT, handler);
}
