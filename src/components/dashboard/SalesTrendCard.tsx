"use client";

import { useId, useMemo, useState } from "react";
import type { SalesRange, SalesSeriesMap } from "@/constants/dashboard";
import type { TranslationKey } from "@/configs/translate/dictionary";
import { cn } from "@/libs/cn";
import {
  formatChartLabel,
  formatCompactCurrency,
  formatCurrency,
  formatPercent,
} from "@/libs/format";
import { useI18n } from "@/libs/i18n/I18nProvider";
import { useTodayIso } from "@/libs/hooks/useTodayIso";
import { Icon } from "./icons";
import { SectionCard } from "./SectionCard";

const RANGES: readonly SalesRange[] = ["7d", "30d", "90d"];

const RANGE_LABEL_KEYS: Record<SalesRange, TranslationKey> = {
  "7d": "overview.sales.range.7d",
  "30d": "overview.sales.range.30d",
  "90d": "overview.sales.range.90d",
};

const RANGE_STEP_DAYS: Record<SalesRange, number> = {
  "7d": 1,
  "30d": 2,
  "90d": 5,
};

const CHART = {
  width: 640,
  height: 260,
  paddingX: 56,
  paddingTop: 18,
  paddingBottom: 36,
} as const;

export interface SalesTrendCardProps {
  series: SalesSeriesMap;
  defaultRange?: SalesRange;
  className?: string;
}

export function SalesTrendCard({
  series,
  defaultRange = "7d",
  className,
}: SalesTrendCardProps) {
  const { t, lang, dir } = useI18n();
  const todayIso = useTodayIso();
  const [range, setRange] = useState<SalesRange>(defaultRange);
  const gradientId = useId().replace(/[^a-zA-Z0-9]/g, "");

  const values = series[range];

  const labels = useMemo(() => {
    if (!todayIso) {
      return values.map(() => "");
    }

    const stepDays = RANGE_STEP_DAYS[range];
    const today = new Date(todayIso);
    today.setHours(12, 0, 0, 0);

    return values.map((_, index) => {
      const offset = (values.length - 1 - index) * stepDays;
      const date = new Date(today);
      date.setDate(today.getDate() - offset);
      return formatChartLabel(date, range, lang);
    });
  }, [values, range, lang, todayIso]);

  const stats = useMemo(() => {
    const total = values.reduce((sum, value) => sum + value, 0);
    const average = total / Math.max(values.length, 1);
    const peak = Math.max(...values);
    const min = Math.min(...values);
    const first = values[0] ?? 0;
    const last = values[values.length - 1] ?? 0;
    const delta = first === 0 ? 0 : ((last - first) / first) * 100;

    const rawMin = Math.min(...values);
    const rawMax = Math.max(...values);
    const span = Math.max(rawMax - rawMin, rawMax * 0.1, 1);
    const axisMin = Math.max(0, Math.floor((rawMin - span * 0.35) / 500) * 500);
    const axisMax = Math.ceil((rawMax + span * 0.15) / 500) * 500;

    return { total, average, peak, min, delta, axisMin, axisMax };
  }, [values]);

  const chartBottom = CHART.height - CHART.paddingBottom;
  const chartAreaWidth = CHART.width - CHART.paddingX * 2;
  const chartAreaHeight = chartBottom - CHART.paddingTop;
  const count = values.length;

  const points = values.map((value, index) => {
    const ratioX = count > 1 ? index / (count - 1) : 0;
    const x =
      dir === "rtl"
        ? CHART.width - CHART.paddingX - ratioX * chartAreaWidth
        : CHART.paddingX + ratioX * chartAreaWidth;
    const valueRatio =
      stats.axisMax === stats.axisMin
        ? 0.5
        : (value - stats.axisMin) / (stats.axisMax - stats.axisMin);
    const y =
      chartBottom - Math.max(0, Math.min(1, valueRatio)) * chartAreaHeight;
    return { x, y, value, index };
  });

  const linePath = points
    .map(
      (point, index) =>
        `${index === 0 ? "M" : "L"} ${point.x.toFixed(1)} ${point.y.toFixed(1)}`,
    )
    .join(" ");

  const firstPoint = points[0];
  const lastPoint = points[points.length - 1];
  const areaPath =
    firstPoint && lastPoint
      ? `${linePath} L ${lastPoint.x.toFixed(1)} ${chartBottom} L ${firstPoint.x.toFixed(1)} ${chartBottom} Z`
      : "";

  const yTicks = Array.from({ length: 4 }, (_, index) => {
    const ratio = index / 3;
    const value = stats.axisMin + ratio * (stats.axisMax - stats.axisMin);
    const y = chartBottom - ratio * chartAreaHeight;
    return { value, y };
  });

  const xTickCount = Math.min(5, count);
  const xTickIndices = Array.from({ length: xTickCount }, (_, index) =>
    xTickCount === 1 ? 0 : Math.round((index * (count - 1)) / (xTickCount - 1)),
  );
  const uniqueXTicks = Array.from(new Set(xTickIndices));

  const deltaIsUp = stats.delta >= 0;

  return (
    <SectionCard
      className={className}
      title={t("overview.sales.title")}
      subtitle={t("overview.sales.subtitle")}
      action={
        <div
          role="group"
          aria-label={t("overview.sales.rangeLabel")}
          className="inline-flex rounded-xl border border-[var(--border-color)] bg-[var(--bg)] p-1"
        >
          {RANGES.map((option) => {
            const isActive = option === range;
            return (
              <button
                key={option}
                type="button"
                aria-pressed={isActive}
                onClick={() => setRange(option)}
                className={cn(
                  "cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626]/40 sm:px-3",
                  isActive
                    ? "bg-[#DC2626] text-white shadow-sm"
                    : "text-[var(--text-muted-color)] hover:text-[var(--text-default-color)]",
                )}
              >
                {option.toUpperCase()}
              </button>
            );
          })}
        </div>
      }
    >
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div>
          <p className="text-sm font-medium text-[var(--text-muted-color)]">
            {t("overview.sales.total")} · {t(RANGE_LABEL_KEYS[range])}
          </p>
          <p className="mt-1 text-2xl font-extrabold tracking-tight text-[var(--text-default-color)] sm:text-3xl">
            {formatCurrency(stats.total, lang)}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-bold",
                deltaIsUp
                  ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400"
                  : "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400",
              )}
            >
              <Icon
                name={deltaIsUp ? "arrowUpRight" : "arrowDownRight"}
                className="h-3.5 w-3.5"
                strokeWidth={2.2}
              />
              {formatPercent(stats.delta, lang)}
            </span>
            <span className="text-xs text-[var(--text-muted-color)]">
              {t("overview.sales.vsPrevious")}
            </span>
          </div>
        </div>

        <dl className="flex items-center gap-5 sm:gap-8">
          <div>
            <dt className="text-xs font-medium text-[var(--text-muted-color)]">
              {t("overview.sales.average")}
            </dt>
            <dd className="mt-0.5 text-sm font-bold text-[var(--text-default-color)]">
              {formatCurrency(stats.average, lang)}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-[var(--text-muted-color)]">
              {t("overview.sales.peak")}
            </dt>
            <dd className="mt-0.5 text-sm font-bold text-[var(--text-default-color)]">
              {formatCurrency(stats.peak, lang)}
            </dd>
          </div>
        </dl>
      </div>

      <div className="mt-5 overflow-hidden">
        <svg
          key={range}
          viewBox={`0 0 ${CHART.width} ${CHART.height}`}
          role="img"
          aria-label={`${t("overview.sales.title")} — ${t(RANGE_LABEL_KEYS[range])}`}
          className="h-auto w-full"
        >
          <title>
            {t("overview.sales.title")} — {t(RANGE_LABEL_KEYS[range])}
          </title>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#DC2626" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#DC2626" stopOpacity="0" />
            </linearGradient>
          </defs>

          {yTicks.map((tick) => (
            <g key={tick.value}>
              <line
                x1={CHART.paddingX}
                x2={CHART.width - CHART.paddingX}
                y1={tick.y}
                y2={tick.y}
                stroke="var(--border-color)"
                strokeWidth="1"
                strokeDasharray="4 6"
              />
              <text
                x={
                  dir === "rtl"
                    ? CHART.width - CHART.paddingX + 8
                    : CHART.paddingX - 8
                }
                y={tick.y + 4}
                textAnchor={dir === "rtl" ? "start" : "end"}
                fontSize="11"
                fontWeight="600"
                fill="var(--text-muted-color)"
              >
                {formatCompactCurrency(tick.value, lang)}
              </text>
            </g>
          ))}

          {areaPath ? <path d={areaPath} fill={`url(#${gradientId})`} /> : null}

          {linePath ? (
            <path
              d={linePath}
              fill="none"
              stroke="#DC2626"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ) : null}

          {points.map((point) => {
            const isLatest = point.index === points.length - 1;
            return (
              <g key={`${point.index}-${point.value}`}>
                <circle
                  cx={point.x}
                  cy={point.y}
                  r={isLatest ? 5.5 : 3.5}
                  fill={isLatest ? "#DC2626" : "var(--surface)"}
                  stroke="#DC2626"
                  strokeWidth={isLatest ? 3 : 2}
                >
                  <title>
                    {labels[point.index]}: {formatCurrency(point.value, lang)}
                  </title>
                </circle>
              </g>
            );
          })}

          {uniqueXTicks.map((tickIndex) => {
            const point = points[tickIndex];
            if (!point) {
              return null;
            }
            return (
              <text
                key={tickIndex}
                x={point.x}
                y={CHART.height - 10}
                textAnchor="middle"
                fontSize="11"
                fontWeight="600"
                fill="var(--text-muted-color)"
              >
                {labels[tickIndex]}
              </text>
            );
          })}
        </svg>
      </div>
    </SectionCard>
  );
}
