"use client";

import { usePathname } from "next/navigation";
import { navItems } from "@/configs/dashboard/mockData";
import { useI18n } from "@/libs/i18n/I18nProvider";
import { Icon } from "./icons";
import { SectionCard } from "./SectionCard";

export function PlaceholderPage() {
  const pathname = usePathname();
  const { t } = useI18n();
  const navItem = navItems.find((item) => item.href === pathname) ?? navItems[0];

  return (
    <SectionCard contentClassName="p-6">
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--border-color)] bg-[var(--surface-hover)] text-[var(--button-color)]">
          <Icon name={navItem.icon} className="h-6 w-6" />
        </span>
        <h2 className="text-lg font-bold text-[var(--text-default-color)]">
          {t(navItem.labelKey)} · {t("placeholder.title")}
        </h2>
        <p className="max-w-md text-sm text-[var(--text-muted-color)]">
          {t("placeholder.body")}
        </p>
      </div>
    </SectionCard>
  );
}
