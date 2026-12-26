import type { Lang } from "@/constants/interfaces";

const DEFAULT_LANGUAGE: Lang = "en";

export const LANGUAGES: readonly Lang[] = ["en", "ar", "tr"];

export const LANGUAGE_CHANGE_EVENT = "languagechange";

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
    const language = localStorage.getItem("lang");
    if (language === "en" || language === "ar" || language === "tr") {
      return language;
    }
    return DEFAULT_LANGUAGE;
  } catch (err) {
    console.error(err);
    return DEFAULT_LANGUAGE;
  }
}

export function setLanguage(lang: Lang) {
  if (typeof window === "undefined") {
    return;
  }

  try {
    localStorage.setItem("lang", lang);
  } catch (err) {
    console.error(err);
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


