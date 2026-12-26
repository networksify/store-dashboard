"use client";

import { Icon } from "@/components/dashboard/icons";
import { useI18n } from "@/libs/i18n/I18nProvider";

export function SidebarHeader() {
  const { t } = useI18n();

  return (
    <div className="flex min-w-0 items-center gap-3">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#DC2626] text-white shadow-[0_8px_20px_rgba(220,38,38,0.28)]">
        <Icon name="store" className="h-5 w-5" strokeWidth={2} />
      </span>
      <div className="min-w-0">
        <h1 className="truncate text-lg font-extrabold tracking-tight text-[var(--text-default-color)]">
          {t("app.name")}
        </h1>
        <p className="text-[11px] font-semibold text-[#DC2626] dark:text-red-400">
          {t("app.tagline")}
        </p>
      </div>
    </div>
  );
}
