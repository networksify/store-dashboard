"use client";

import { useI18n } from "@/libs/i18n/I18nProvider";
import { Icon } from "@/components/dashboard/icons";

export function LanguageButton() {
  const { lang, t, toggleLang } = useI18n();
  const nextLang = lang === "ar" ? "en" : "ar";
  const nextLabel = nextLang === "ar" ? "العربية" : "English";
  const currentLabel = lang === "ar" ? "AR" : lang === "en" ? "EN" : "TR";

  return (
    <button
      type="button"
      onClick={toggleLang}
      aria-label={t("header.switchLanguage", { language: nextLabel })}
      title={t("header.switchLanguage", { language: nextLabel })}
      className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--surface)] px-2.5 text-xs font-bold text-[var(--text-default-color)] transition-colors hover:bg-[var(--surface-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626]/40 sm:px-3"
    >
      <Icon name="globe" className="h-4 w-4" />
      <span>{currentLabel}</span>
    </button>
  );
}
