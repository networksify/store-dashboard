"use client";

import { useEffect, useRef, useState } from "react";
import type { LowStockItem } from "@/constants/dashboard";
import { cn } from "@/libs/cn";
import { formatNumber } from "@/libs/format";
import { useI18n } from "@/libs/i18n/I18nProvider";
import { Icon } from "./icons";
import { SectionCard } from "./SectionCard";

type RestockStatus = "idle" | "restocking" | "restocked";

const RESTOCK_DELAY_MS = 1400;

export interface LowStockCardProps {
  items: LowStockItem[];
  className?: string;
}

export function LowStockCard({ items, className }: LowStockCardProps) {
  const { t, lang } = useI18n();
  const [stocks, setStocks] = useState<Record<string, number>>(() =>
    Object.fromEntries(items.map((item) => [item.id, item.stock])),
  );
  const [statuses, setStatuses] = useState<Record<string, RestockStatus>>({});
  const timers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  useEffect(() => {
    const pendingTimers = timers.current;
    return () => {
      pendingTimers.forEach((timer) => clearTimeout(timer));
      pendingTimers.clear();
    };
  }, []);

  const handleRestock = (item: LowStockItem) => {
    if ((statuses[item.id] ?? "idle") !== "idle") {
      return;
    }

    setStatuses((current) => ({ ...current, [item.id]: "restocking" }));

    const timer = setTimeout(() => {
      setStocks((current) => ({
        ...current,
        [item.id]: (current[item.id] ?? item.stock) + item.restockQuantity,
      }));
      setStatuses((current) => ({ ...current, [item.id]: "restocked" }));
      timers.current.delete(item.id);
    }, RESTOCK_DELAY_MS);

    timers.current.set(item.id, timer);
  };

  const remainingLow = items.filter(
    (item) =>
      (statuses[item.id] ?? "idle") !== "restocked" &&
      (stocks[item.id] ?? item.stock) < item.threshold,
  ).length;

  return (
    <SectionCard
      className={cn("h-full", className)}
      title={t("overview.lowStock.title")}
      subtitle={t("overview.lowStock.subtitle")}
      action={
        remainingLow > 0 ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-1 text-xs font-bold text-red-700 dark:bg-red-500/10 dark:text-red-400">
            <Icon name="alert" className="h-3.5 w-3.5" />
            {t("overview.lowStock.count", {
              count: formatNumber(remainingLow, lang),
            })}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400">
            <Icon name="check" className="h-3.5 w-3.5" />
            {t("overview.lowStock.restocked")}
          </span>
        )
      }
      contentClassName="p-4"
    >
      {items.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--border-color)] px-4 py-8 text-center">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
            <Icon name="check" className="h-5 w-5" />
          </span>
          <p className="text-sm font-bold text-[var(--text-default-color)]">
            {t("overview.lowStock.allGood")}
          </p>
          <p className="text-xs text-[var(--text-muted-color)]">
            {t("overview.lowStock.allGoodBody")}
          </p>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {items.map((item) => {
            const stock = stocks[item.id] ?? item.stock;
            const status = statuses[item.id] ?? "idle";
            const isRestocked = status === "restocked";
            const isLow = !isRestocked && stock < item.threshold;
            const progress = Math.min(
              100,
              Math.round((stock / Math.max(item.threshold, 1)) * 100),
            );

            return (
              <li
                key={item.id}
                className="rounded-xl border border-[var(--border-color)] bg-[var(--bg)] p-3"
              >
                <div className="flex items-start gap-3">
                  <span
                    className={cn(
                      "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
                      isLow
                        ? "bg-red-50 text-[#DC2626] dark:bg-red-500/10 dark:text-red-400"
                        : "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400",
                    )}
                  >
                    <Icon name={isRestocked ? "check" : "box"} className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-[var(--text-default-color)]">
                      {t(item.nameKey)}
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--text-muted-color)]">
                      {item.sku} · {t("overview.lowStock.threshold")}:{" "}
                      {formatNumber(item.threshold, lang)}
                    </p>
                  </div>
                  <span
                    className={cn(
                      "shrink-0 whitespace-nowrap rounded-full px-2 py-1 text-xs font-bold",
                      isLow
                        ? "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400"
                        : "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400",
                    )}
                  >
                    {t("overview.lowStock.units", {
                      count: formatNumber(stock, lang),
                    })}
                  </span>
                </div>

                <div className="mt-3 flex items-center gap-3">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--surface-hover)]">
                    <div
                      className={cn(
                        "h-full rounded-full transition-all duration-500",
                        isLow ? "bg-[#DC2626]" : "bg-emerald-500",
                      )}
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRestock(item)}
                    disabled={status !== "idle"}
                    className={cn(
                      "inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626]/40 disabled:cursor-default",
                      status === "restocked"
                        ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400"
                        : status === "restocking"
                          ? "bg-[var(--surface-hover)] text-[var(--text-muted-color)]"
                          : "bg-[#DC2626] text-white hover:bg-[#B91C1C]",
                    )}
                  >
                    <Icon
                      name={
                        status === "restocked"
                          ? "check"
                          : status === "restocking"
                            ? "refresh"
                            : "refresh"
                      }
                      className={cn(
                        "h-3.5 w-3.5",
                        status === "restocking" && "animate-spin",
                      )}
                      strokeWidth={2.2}
                    />
                    {status === "restocked"
                      ? t("overview.lowStock.restocked")
                      : status === "restocking"
                        ? t("overview.lowStock.restocking")
                        : t("overview.lowStock.restock")}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {items.length > 0 && remainingLow === 0 ? (
        <p className="mt-3 flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400">
          <Icon name="check" className="h-4 w-4" />
          {t("overview.lowStock.allGood")}
        </p>
      ) : null}
    </SectionCard>
  );
}
