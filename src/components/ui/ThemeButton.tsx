"use client";

import { setTheme } from "@/libs/funcs/themeDetection";
import { useTheme } from "@/libs/funcs/useTheme";
import { useI18n } from "@/libs/i18n/I18nProvider";
import { Icon } from "@/components/dashboard/icons";

export function ThemeButton() {
  const theme = useTheme();
  const { t } = useI18n();
  const isDark = theme === "dark";
  const nextTheme = isDark ? "light" : "dark";
  const label = isDark
    ? t("header.switchToLight")
    : t("header.switchToDark");

  return (
    <button
      type="button"
      onClick={() => setTheme(nextTheme)}
      aria-label={label}
      title={label}
      className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-[var(--border-color)] bg-[var(--surface)] text-[var(--text-default-color)] transition-colors hover:bg-[var(--surface-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626]/40"
    >
      <Icon name={isDark ? "sun" : "moon"} className="h-5 w-5" />
    </button>
  );
}
