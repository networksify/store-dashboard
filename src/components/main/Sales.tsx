"use client";

import { useEffect, useState } from "react";
import type {
  DataSource,
  SalesBreakdownItem,
  SalesDashboardData,
  SalesProductBreakdown,
} from "@/constants/orders";
import { getApiError } from "@/libs/api";
import { cn } from "@/libs/cn";
import {
  formatCurrencyPrecise,
  formatNumber,
  formatPercent,
} from "@/libs/format";
import { useI18n } from "@/libs/i18n/I18nProvider";
import { Icon } from "@/components/dashboard/icons";
import { KpiCard } from "@/components/dashboard/KpiCard";
import { SalesTrendCard } from "@/components/dashboard/SalesTrendCard";
import { SectionCard } from "@/components/dashboard/SectionCard";

const CHANNEL_LABELS: Record<string, string> = {
  online: "overview.orders.channel.online",
  in_store: "overview.orders.channel.inStore",
  phone: "overview.orders.channel.phone",
};

const PAYMENT_LABELS: Record<string, string> = {
  card: "overview.orders.payment.card",
  cash: "overview.orders.payment.cash",
  wallet: "overview.orders.payment.wallet",
};

export default function SalesPart() {
  const { t, lang } = useI18n();
  const [data, setData] = useState<SalesDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadSales() {
      try {
        const response = await fetch("/api/sales", {
          signal: controller.signal,
          cache: "no-store",
        });
        const payload: unknown = await response.json().catch(() => null);

        if (!response.ok) {
          throw new Error(getApiError(payload, t("sales.error.body")));
        }

        if (controller.signal.aborted) {
          return;
        }

        setData(payload as SalesDashboardData);
        setError(null);
      } catch (loadError) {
        if (controller.signal.aborted) {
          return;
        }
        setError(
          loadError instanceof Error
            ? loadError.message
            : t("sales.error.body"),
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadSales();
    return () => controller.abort();
  }, [nonce, t]);

  const handleRefresh = () => {
    setLoading(true);
    setError(null);
    setNonce((current) => current + 1);
  };

  if (loading && !data) {
    return <SalesLoading />;
  }

  if (error && !data) {
    return <SalesError message={error} onRetry={handleRefresh} />;
  }

  if (!data) {
    return null;
  }

  const { kpis, series, breakdown, source } = data;
  const hasSales = kpis.completedSales > 0;

  const channelLabel = (key: string) => {
    const labelKey = CHANNEL_LABELS[key];
    return labelKey ? t(labelKey as Parameters<typeof t>[0]) : t("sales.breakdown.unknown");
  };

  const paymentLabel = (key: string) => {
    const labelKey = PAYMENT_LABELS[key];
    return labelKey ? t(labelKey as Parameters<typeof t>[0]) : t("sales.breakdown.unknown");
  };

  return (
    <div className="space-y-4 md:space-y-5">
      {error ? (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-400"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={handleRefresh}
            className="shrink-0 cursor-pointer rounded-lg border border-current/20 px-2.5 py-1 font-bold transition-colors hover:bg-red-100 dark:hover:bg-red-500/20"
          >
            {t("sales.retry")}
          </button>
        </div>
      ) : null}

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg font-bold text-[var(--text-default-color)]">
            {t("sales.title")}
          </h2>
          <p className="mt-0.5 text-sm text-[var(--text-muted-color)]">
            {t("sales.subtitle")}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <SourceBadge source={source} />
          <button
            type="button"
            onClick={handleRefresh}
            disabled={loading}
            className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-xl border border-[var(--border-color)] bg-[var(--surface)] px-3 text-xs font-bold text-[var(--text-default-color)] transition-colors hover:bg-[var(--surface-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626]/40 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Icon
              name="refresh"
              className={cn("h-4 w-4", loading && "animate-spin")}
            />
            <span className="hidden sm:inline">
              {loading
                ? t("overview.orders.refreshing")
                : t("overview.orders.refresh")}
            </span>
          </button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label={t("sales.kpi.revenue")}
          value={formatCurrencyPrecise(kpis.revenue, lang)}
          delta={kpis.revenueDelta}
          deltaLabel={t("sales.kpi.vsPrevious")}
          icon="wallet"
        />
        <KpiCard
          label={t("sales.kpi.completedSales")}
          value={formatNumber(kpis.completedSales, lang)}
          delta={kpis.completedSalesDelta}
          deltaLabel={t("sales.kpi.vsPrevious")}
          icon="receipt"
        />
        <KpiCard
          label={t("sales.kpi.averageOrderValue")}
          value={formatCurrencyPrecise(kpis.averageOrderValue, lang)}
          delta={kpis.averageOrderValueDelta}
          deltaLabel={t("sales.kpi.vsPrevious")}
          icon="trending"
        />
        <KpiCard
          label={t("sales.kpi.itemsSold")}
          value={formatNumber(kpis.itemsSold, lang)}
          delta={kpis.itemsSoldDelta}
          deltaLabel={t("sales.kpi.vsPrevious")}
          icon="box"
        />
      </div>

      {hasSales ? (
        <>
          <SalesTrendCard series={series} defaultRange="30d" />

          <SectionCard
            title={t("sales.breakdown.title")}
            subtitle={t("sales.breakdown.subtitle")}
            action={
              <span className="inline-flex h-8 items-center rounded-full border border-[var(--border-color)] bg-[var(--bg)] px-2.5 text-xs font-bold text-[var(--text-muted-color)]">
                {t("sales.breakdown.period")}
              </span>
            }
          >
            <div className="grid gap-4 xl:grid-cols-3">
              <BreakdownList
                title={t("sales.breakdown.byChannel")}
                items={breakdown.byChannel}
                labelFor={channelLabel}
                emptyLabel={t("sales.breakdown.empty")}
              />
              <BreakdownList
                title={t("sales.breakdown.byPayment")}
                items={breakdown.byPayment}
                labelFor={paymentLabel}
                emptyLabel={t("sales.breakdown.empty")}
              />
              <TopProductsList
                products={breakdown.topProducts}
                emptyLabel={t("sales.breakdown.emptyProducts")}
              />
            </div>
          </SectionCard>
        </>
      ) : (
        <SectionCard contentClassName="p-8">
          <div className="flex flex-col items-center justify-center gap-2 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--border-color)] bg-[var(--bg)] text-[var(--text-muted-color)]">
              <Icon name="trending" className="h-6 w-6" />
            </span>
            <p className="mt-1 text-sm font-bold text-[var(--text-default-color)]">
              {t("sales.empty.title")}
            </p>
            <p className="max-w-md text-xs text-[var(--text-muted-color)]">
              {t("sales.empty.body")}
            </p>
          </div>
        </SectionCard>
      )}
    </div>
  );
}

function SourceBadge({ source }: { source: DataSource }) {
  const { t } = useI18n();
  return (
    <span
      title={t("sales.demoHint")}
      className={cn(
        "inline-flex h-9 items-center gap-1.5 rounded-full px-2.5 text-xs font-bold",
        source === "mock"
          ? "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400"
          : "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400",
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "h-1.5 w-1.5 rounded-full",
          source === "mock" ? "bg-amber-500" : "bg-emerald-500",
        )}
      />
      {source === "mock" ? t("sales.demo") : t("sales.live")}
    </span>
  );
}

function BreakdownList({
  title,
  items,
  labelFor,
  emptyLabel,
}: {
  title: string;
  items: SalesBreakdownItem[];
  labelFor: (key: string) => string;
  emptyLabel: string;
}) {
  const { t, lang } = useI18n();
  const visible = items.filter((item) => item.revenue > 0 || item.count > 0);

  return (
    <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg)] p-4">
      <h3 className="text-sm font-bold text-[var(--text-default-color)]">
        {title}
      </h3>
      {visible.length === 0 ? (
        <p className="mt-3 rounded-lg border border-dashed border-[var(--border-color)] px-3 py-6 text-center text-xs text-[var(--text-muted-color)]">
          {emptyLabel}
        </p>
      ) : (
        <ul className="mt-3 space-y-3">
          {visible.map((item) => (
            <li key={item.key}>
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="font-semibold text-[var(--text-default-color)]">
                  {labelFor(item.key)}
                </span>
                <span className="font-bold text-[var(--text-default-color)]">
                  {formatCurrencyPrecise(item.revenue, lang)}
                </span>
              </div>
              <div className="mt-1.5 flex items-center justify-between gap-3 text-xs text-[var(--text-muted-color)]">
                <span>
                  {t("sales.breakdown.salesCount", {
                    count: formatNumber(item.count, lang),
                  })}
                </span>
                <span>
                  {t("sales.breakdown.share", {
                    share: formatPercent(item.share, lang),
                  })}
                </span>
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[var(--surface-hover)]">
                <div
                  className="h-full rounded-full bg-[#DC2626]"
                  style={{
                    width: `${Math.min(100, Math.max(0, item.share))}%`,
                  }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function TopProductsList({
  products,
  emptyLabel,
}: {
  products: SalesProductBreakdown[];
  emptyLabel: string;
}) {
  const { t, lang } = useI18n();

  return (
    <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg)] p-4">
      <h3 className="text-sm font-bold text-[var(--text-default-color)]">
        {t("sales.breakdown.topProducts")}
      </h3>
      {products.length === 0 ? (
        <p className="mt-3 rounded-lg border border-dashed border-[var(--border-color)] px-3 py-6 text-center text-xs text-[var(--text-muted-color)]">
          {emptyLabel}
        </p>
      ) : (
        <ul className="mt-3 space-y-3">
          {products.map((product) => (
            <li
              key={product.productName}
              className="flex items-start justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[var(--text-default-color)]">
                  {product.productName}
                </p>
                <p className="mt-0.5 text-xs text-[var(--text-muted-color)]">
                  {t("sales.breakdown.units", {
                    count: formatNumber(product.quantity, lang),
                  })}
                </p>
              </div>
              <span className="shrink-0 text-sm font-bold text-[var(--text-default-color)]">
                {formatCurrencyPrecise(product.revenue, lang)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function SalesLoading() {
  const { t } = useI18n();

  return (
    <div
      className="space-y-4 md:space-y-5"
      aria-busy="true"
      aria-label={t("sales.loading")}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="space-y-2">
          <div className="h-6 w-48 animate-pulse rounded-lg bg-[var(--surface-hover)]" />
          <div className="h-4 w-72 max-w-full animate-pulse rounded-lg bg-[var(--surface-hover)]" />
        </div>
        <div className="h-9 w-24 animate-pulse rounded-xl bg-[var(--surface-hover)]" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <SectionCard key={index} contentClassName="p-5">
            <div className="h-4 w-24 animate-pulse rounded-md bg-[var(--surface-hover)]" />
            <div className="mt-3 h-8 w-32 animate-pulse rounded-md bg-[var(--surface-hover)]" />
            <div className="mt-4 h-5 w-20 animate-pulse rounded-full bg-[var(--surface-hover)]" />
          </SectionCard>
        ))}
      </div>
      <SectionCard contentClassName="p-5">
        <div className="h-5 w-40 animate-pulse rounded-md bg-[var(--surface-hover)]" />
        <div className="mt-4 h-64 w-full animate-pulse rounded-xl bg-[var(--surface-hover)]" />
      </SectionCard>
    </div>
  );
}

function SalesError({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  const { t } = useI18n();

  return (
    <SectionCard contentClassName="p-8">
      <div className="flex flex-col items-center justify-center gap-2 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-600 dark:bg-red-500/10 dark:text-red-400">
          <Icon name="alert" className="h-6 w-6" />
        </span>
        <p className="mt-1 text-sm font-bold text-[var(--text-default-color)]">
          {t("sales.error.title")}
        </p>
        <p className="max-w-md text-xs text-[var(--text-muted-color)]">
          {message}
        </p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-2 inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#DC2626] px-3 py-1.5 text-xs font-bold text-white transition-colors hover:bg-[#B91C1C]"
        >
          <Icon name="refresh" className="h-3.5 w-3.5" />
          {t("sales.retry")}
        </button>
      </div>
    </SectionCard>
  );
}
