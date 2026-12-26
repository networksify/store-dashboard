"use client";

import { useRef, useState } from "react";
import type { Lang } from "@/constants/interfaces";
import { cn } from "@/libs/cn";
import { useClickOutside } from "@/libs/hooks/useClickOutside";
import { useI18n } from "@/libs/i18n/I18nProvider";
import { Icon } from "@/components/dashboard/icons";

const LANGUAGE_OPTIONS: readonly {
  value: Lang;
  code: string;
  name: string;
}[] = [
  { value: "en", code: "EN", name: "English" },
  { value: "ar", code: "AR", name: "العربية" },
  { value: "tr", code: "TR", name: "Türkçe" },
];

export function LanguageButton() {
  const { lang, t, setLang } = useI18n();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  useClickOutside(containerRef, () => setOpen(false), open);

  const currentLabel = lang.toUpperCase();

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={t("header.languageLabel")}
        title={t("header.languageLabel")}
        className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--surface)] px-2.5 text-xs font-bold text-[var(--text-default-color)] transition-colors hover:bg-[var(--surface-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626]/40 sm:px-3"
      >
        <Icon name="globe" className="h-4 w-4" />
        <span>{currentLabel}</span>
        <Icon
          name="chevronDown"
          className={cn(
            "h-3 w-3 text-[var(--text-muted-color)] transition-transform",
            open && "rotate-180",
          )}
          strokeWidth={2.2}
        />
      </button>

      {open ? (
        <div
          role="menu"
          aria-label={t("header.languageLabel")}
          className="absolute end-0 top-full z-50 mt-2 w-44 overflow-hidden rounded-xl border border-[var(--border-color)] bg-[var(--surface)] p-1 shadow-xl"
        >
          {LANGUAGE_OPTIONS.map((option) => {
            const isActive = option.value === lang;
            return (
              <button
                key={option.value}
                type="button"
                role="menuitemradio"
                aria-checked={isActive}
                onClick={() => {
                  setLang(option.value);
                  setOpen(false);
                }}
                className={cn(
                  "flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-start text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626]/40",
                  isActive
                    ? "bg-[var(--surface-hover)] text-[var(--button-color)]"
                    : "text-[var(--text-default-color)] hover:bg-[var(--surface-hover)]",
                )}
              >
                <span lang={option.value} dir="auto">
                  {option.name}
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="text-[11px] font-bold text-[var(--text-muted-color)]">
                    {option.code}
                  </span>
                  {isActive ? (
                    <span
                      aria-hidden="true"
                      className="h-1.5 w-1.5 rounded-full bg-[#DC2626]"
                    />
                  ) : null}
                </span>
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
