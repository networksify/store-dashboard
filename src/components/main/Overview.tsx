"use client";

import { useEffect, useRef, useState } from "react";
import {
  kpiData,
  lowStockItems,
  recentOrders,
  salesSeries,
} from "@/configs/dashboard/mockData";
import { formatCurrency, formatNumber } from "@/libs/format";
import { useI18n } from "@/libs/i18n/I18nProvider";
import { KpiCard } from "@/components/dashboard/KpiCard";
import { LowStockCard } from "@/components/dashboard/LowStockCard";
import { RecentOrdersTable } from "@/components/dashboard/RecentOrdersTable";
import { SalesTrendCard } from "@/components/dashboard/SalesTrendCard";

const REFRESH_DELAY_MS = 700;

// TODO: Wire Overview to Supabase once KPI, low-stock and recent-order queries are implemented.
export default function OverviewPart() {
  const { t, lang } = useI18n();
  const [ordersLoading, setOrdersLoading] = useState(false);
  const refreshTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (refreshTimer.current) {
        clearTimeout(refreshTimer.current);
      }
    };
  }, []);

  const handleRefreshOrders = () => {
    if (ordersLoading) {
      return;
    }

    setOrdersLoading(true);
    refreshTimer.current = setTimeout(() => {
      setOrdersLoading(false);
      refreshTimer.current = null;
    }, REFRESH_DELAY_MS);
  };

  return (
    <div className="space-y-4 md:space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpiData.map((item) => (
          <KpiCard
            key={item.id}
            label={t(item.labelKey)}
            value={
              item.format === "currency"
                ? formatCurrency(item.value, lang)
                : formatNumber(item.value, lang)
            }
            delta={item.delta}
            deltaLabel={t("overview.vsLastMonth")}
            icon={item.icon}
            invertDelta={item.invertDelta}
          />
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <SalesTrendCard series={salesSeries} className="xl:col-span-2" />
        <LowStockCard items={lowStockItems} />
      </div>

      <RecentOrdersTable
        orders={recentOrders}
        loading={ordersLoading}
        onRefresh={handleRefreshOrders}
      />
    </div>
  );
}
