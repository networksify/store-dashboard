"use client";

import type { IconName } from "@/constants/dashboard";
import { cn } from "@/libs/cn";
import { formatPercent } from "@/libs/format";
import { useI18n } from "@/libs/i18n/I18nProvider";
import { Icon } from "./icons";
import { SectionCard } from "./SectionCard";

export interface KpiCardProps {
  label: string;
  value: string;
  /** Percentage change compared with the previous period (e.g. 12.5). */
  delta: number;
  deltaLabel: string;
  icon: IconName;
  /** Set when a decrease is a good thing (e.g. low stock items). */
  invertDelta?: boolean;
  className?: string;
}

export function KpiCard({
  label,
  value,
  delta,
  deltaLabel,
  icon,
  invertDelta = false,
  className,
}: KpiCardProps) {
  const { lang } = useI18n();
  const isPositive = delta >= 0;
  const isGood = invertDelta ? !isPositive : isPositive;
  const DeltaIcon = isPositive ? "arrowUpRight" : "arrowDownRight";

  return (
    <SectionCard className={cn("h-full", className)} contentClassName="p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-[var(--text-muted-color)]">
            {label}
          </p>
          <p className="mt-2 truncate text-2xl font-extrabold tracking-tight text-[var(--text-default-color)] lg:text-3xl">
            {value}
          </p>
        </div>
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--border-color)] bg-[var(--surface-hover)] text-[var(--button-color)]">
          <Icon name={icon} className="h-5 w-5" />
        </span>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span
          className={cn(
            "inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-bold",
            isGood
              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400"
              : "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400",
          )}
        >
          <Icon name={DeltaIcon} className="h-3.5 w-3.5" strokeWidth={2.2} />
          {formatPercent(delta, lang)}
        </span>
        <span className="text-xs text-[var(--text-muted-color)]">
          {deltaLabel}
        </span>
      </div>
    </SectionCard>
  );
}
