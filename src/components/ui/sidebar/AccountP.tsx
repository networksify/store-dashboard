"use client";

import { Icon } from "@/components/dashboard/icons";
import { useI18n } from "@/libs/i18n/I18nProvider";

// TODO: Wire Account to Supabase auth/profile once the account module is implemented.
export const AccountP = () => {
  const { t } = useI18n();

  return (
    <div className="flex items-center gap-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-[var(--border-color)] bg-[var(--surface-hover)] text-[var(--button-color)]">
        <Icon name="user" className="h-5 w-5" />
      </span>
      <div className="min-w-0">
        <p className="truncate text-sm font-bold text-[var(--text-default-color)]">
          {t("sidebar.account")}
        </p>
        <p className="truncate text-xs text-[var(--text-muted-color)]">
          {t("sidebar.role")}
        </p>
      </div>
    </div>
  );
};
