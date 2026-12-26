"use client";

import type { Lang } from "@/constants/interfaces";
import { LANGUAGES, setLanguage } from "@/libs/funcs/languageDetection";
import { useLanguage } from "@/libs/funcs/useLanguage";

const LANGUAGE_LABELS: Record<Lang, string> = {
  en: "EN",
  ar: "AR",
  tr: "TR",
};

export function LanguageButton() {
  const lang = useLanguage();
  const nextLanguage =
    LANGUAGES[(LANGUAGES.indexOf(lang) + 1) % LANGUAGES.length];

  return (
    <button
      type="button"
      onClick={() => setLanguage(nextLanguage)}
      aria-label={`Change language to ${LANGUAGE_LABELS[nextLanguage]}`}
      title={`Change language to ${LANGUAGE_LABELS[nextLanguage]}`}
      className="glass inline-flex cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-sm font-bold text-[color:var(--text-default-color)] transition-colors duration-200 hover:text-[color:var(--text-hove-color)]"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-4 w-4"
      >
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18" />
        <path d="M12 3a14 14 0 0 1 0 18" />
        <path d="M12 3a14 14 0 0 0 0 18" />
      </svg>
      <span>{LANGUAGE_LABELS[lang]}</span>
    </button>
  );
}
