import type { Theme } from "@/constants/interfaces";

export const THEMES: readonly Theme[] = ["dark", "light"];

export const THEME_CHANGE_EVENT = "themechange";
export const THEME_STORAGE_KEY = "theme";

function getSystemTheme(): Theme {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return "light";
  }

  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

export function applyTheme(theme: Theme) {
  if (typeof document === "undefined") {
    return;
  }

  const root = document.documentElement;
  root.classList.toggle("dark", theme === "dark");
  root.setAttribute("data-theme", theme);
}

export function getTheme(): Theme {
  if (typeof window === "undefined") {
    return "light";
  }

  try {
    const theme = localStorage.getItem(THEME_STORAGE_KEY);
    if (theme === "dark" || theme === "light") {
      return theme;
    }
  } catch {
    // Storage can be unavailable in private mode; fall back to the OS setting.
  }

  return getSystemTheme();
}

export function setTheme(theme: Theme) {
  if (typeof window === "undefined") {
    return;
  }

  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore storage failures and still apply the theme for this session.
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
