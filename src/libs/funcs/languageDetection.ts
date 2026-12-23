export type Lang = "en" | "ar" | "tr";

const DEFAULT_LANGUAGE: Lang = "en";

export function getLanguage(): Lang {
  if (typeof window === "undefined") {
    return DEFAULT_LANGUAGE;
  }

  try {
    const language = localStorage.getItem("lang");
    if (language === "en" || language === "ar" || language === "tr") {
      return language;
    }
    setLanguage(DEFAULT_LANGUAGE);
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
}
