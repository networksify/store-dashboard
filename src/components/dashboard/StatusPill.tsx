"use client";

import type { OrderStatus } from "@/constants/dashboard";
import type { TranslationKey } from "@/configs/translate/dictionary";
import { cn } from "@/libs/cn";
import { useI18n } from "@/libs/i18n/I18nProvider";

const STATUS_LABEL_KEYS: Record<OrderStatus, TranslationKey> = {
  pending: "status.pending",
  processing: "status.processing",
  shipped: "status.shipped",
  delivered: "status.delivered",
  cancelled: "status.cancelled",
};

const STATUS_STYLES: Record<OrderStatus, string> = {
  pending:
    "bg-amber-50 text-amber-700 ring-amber-600/15 dark:bg-amber-500/10 dark:text-amber-400 dark:ring-amber-400/20",
  processing:
    "bg-sky-50 text-sky-700 ring-sky-600/15 dark:bg-sky-500/10 dark:text-sky-400 dark:ring-sky-400/20",
  shipped:
    "bg-violet-50 text-violet-700 ring-violet-600/15 dark:bg-violet-500/10 dark:text-violet-400 dark:ring-violet-400/20",
  delivered:
    "bg-emerald-50 text-emerald-700 ring-emerald-600/15 dark:bg-emerald-500/10 dark:text-emerald-400 dark:ring-emerald-400/20",
  cancelled:
    "bg-red-50 text-red-700 ring-red-600/15 dark:bg-red-500/10 dark:text-red-400 dark:ring-red-400/20",
};

const STATUS_DOT_STYLES: Record<OrderStatus, string> = {
  pending: "bg-amber-500",
  processing: "bg-sky-500",
  shipped: "bg-violet-500",
  delivered: "bg-emerald-500",
  cancelled: "bg-red-500",
};

export function StatusPill({
  status,
  className,
}: {
  status: OrderStatus;
  className?: string;
}) {
  const { t } = useI18n();

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold ring-1 ring-inset",
        STATUS_STYLES[status],
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn("h-1.5 w-1.5 rounded-full", STATUS_DOT_STYLES[status])}
      />
      {t(STATUS_LABEL_KEYS[status])}
    </span>
  );
}
