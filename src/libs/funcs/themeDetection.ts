import type { Theme } from "@/constants/interfaces";

const DEFAULT_THEME: Theme = "dark";

export const THEMES: readonly Theme[] = ["dark", "light"];

export const THEME_CHANGE_EVENT = "themechange";

export function applyTheme(theme: Theme) {
  if (typeof document === "undefined") {
    return;
  }

  document.documentElement.setAttribute("data-theme", theme);
}

export function getTheme(): Theme {
  if (typeof window === "undefined") {
    return DEFAULT_THEME;
  }

  try {
    const theme = localStorage.getItem("theme");
    if (theme === "dark" || theme === "light") {
      return theme;
    }
    return DEFAULT_THEME;
  } catch (err) {
    console.error(err);
    return DEFAULT_THEME;
  }
}

export function setTheme(theme: Theme) {
  if (typeof window === "undefined") {
    return;
  }

  try {
    localStorage.setItem("theme", theme);
  } catch (err) {
    console.error(err);
  }

  applyTheme(theme);
  window.dispatchEvent(
    new CustomEvent<Theme>(THEME_CHANGE_EVENT, { detail: theme }),
  );
}

export function subscribeTheme(listener: (theme: Theme) => void) {
  if (typeof window === "undefined") {
    return () => {};
  }

  const handler = (event: Event) => {
    listener((event as CustomEvent<Theme>).detail);
  };

  window.addEventListener(THEME_CHANGE_EVENT, handler);
  return () => window.removeEventListener(THEME_CHANGE_EVENT, handler);
}
