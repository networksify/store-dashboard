"use client";

import { useEffect, useMemo, useState } from "react";
import type {
  IconName,
  Order,
  OrderStatus,
  PaymentMethod,
} from "@/constants/dashboard";
import type { TranslationKey } from "@/configs/translate/dictionary";
import { cn } from "@/libs/cn";
import {
  formatCurrency,
  formatOrderDate,
  getIntlLocale,
} from "@/libs/format";
import { useI18n } from "@/libs/i18n/I18nProvider";
import { Icon } from "./icons";
import { SectionCard } from "./SectionCard";
import { StatusPill } from "./StatusPill";

type StatusFilter = "all" | OrderStatus;
type SortKey = "id" | "customer" | "date" | "amount";
type SortDirection = "asc" | "desc";

const STATUS_FILTERS: readonly { value: StatusFilter; labelKey: TranslationKey }[] =
  [
    { value: "all", labelKey: "overview.orders.filterAll" },
    { value: "pending", labelKey: "status.pending" },
    { value: "processing", labelKey: "status.processing" },
    { value: "shipped", labelKey: "status.shipped" },
    { value: "delivered", labelKey: "status.delivered" },
    { value: "cancelled", labelKey: "status.cancelled" },
  ];

const PAYMENT_ICONS: Record<PaymentMethod, IconName> = {
  card: "creditCard",
  cash: "banknote",
  wallet: "smartphone",
};

const PAYMENT_LABEL_KEYS: Record<PaymentMethod, TranslationKey> = {
  card: "overview.orders.payment.card",
  cash: "overview.orders.payment.cash",
  wallet: "overview.orders.payment.wallet",
};

const COLUMN_LABELS: Record<SortKey, TranslationKey> = {
  id: "overview.orders.col.order",
  customer: "overview.orders.col.customer",
  date: "overview.orders.col.date",
  amount: "overview.orders.col.amount",
};

export interface RecentOrdersTableProps {
  orders: Order[];
  loading?: boolean;
  onRefresh?: () => void;
  className?: string;
}

export function RecentOrdersTable({
  orders,
  loading = false,
  onRefresh,
  className,
}: RecentOrdersTableProps) {
  const { t, lang } = useI18n();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [sortKey, setSortKey] = useState<SortKey>("date");
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  const hasActiveFilters = query.trim().length > 0 || statusFilter !== "all";

  const filteredOrders = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase(getIntlLocale(lang));
    const collator = new Intl.Collator(getIntlLocale(lang), {
      sensitivity: "base",
      numeric: true,
    });

    const filtered = orders.filter((order) => {
      if (statusFilter !== "all" && order.status !== statusFilter) {
        return false;
      }

      if (!normalizedQuery) {
        return true;
      }

      const haystack = [
        order.id,
        order.customer,
        t(order.productKey),
        t(`status.${order.status}` as TranslationKey),
      ]
        .join(" ")
        .toLocaleLowerCase(getIntlLocale(lang));

      return haystack.includes(normalizedQuery);
    });

    const compare = (a: Order, b: Order): number => {
      switch (sortKey) {
        case "id":
          return collator.compare(a.id, b.id);
        case "customer":
          return collator.compare(a.customer, b.customer);
        case "amount":
          return a.amount - b.amount;
        case "date":
          return new Date(a.date).getTime() - new Date(b.date).getTime();
      }
    };

    return [...filtered].sort((a, b) =>
      sortDirection === "asc" ? compare(a, b) : -compare(a, b),
    );
  }, [orders, query, statusFilter, sortKey, sortDirection, lang, t]);

  const handleSort = (key: SortKey) => {
    if (key === sortKey) {
      setSortDirection((current) => (current === "asc" ? "desc" : "asc"));
      return;
    }
    setSortKey(key);
    setSortDirection(key === "date" || key === "amount" ? "desc" : "asc");
  };

  const clearFilters = () => {
    setQuery("");
    setStatusFilter("all");
  };

  useEffect(() => {
    if (!selectedOrder) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSelectedOrder(null);
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [selectedOrder]);

  const sortableHeader = (key: SortKey, className?: string) => {
    const isActive = sortKey === key;
    return (
      <th
        scope="col"
        aria-sort={
          isActive
            ? sortDirection === "asc"
              ? "ascending"
              : "descending"
            : "none"
        }
        className={cn("px-4 py-3 font-semibold", className)}
      >
        <button
          type="button"
          onClick={() => handleSort(key)}
          aria-label={t("overview.orders.sortBy", {
            column: t(COLUMN_LABELS[key]),
          })}
          className={cn(
            "inline-flex cursor-pointer items-center gap-1 rounded-md transition-colors hover:text-[var(--text-default-color)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626]/40",
            isActive && "text-[var(--text-default-color)]",
          )}
        >
          {t(COLUMN_LABELS[key])}
          <Icon
            name="chevronDown"
            className={cn(
              "h-3.5 w-3.5 transition-transform",
              isActive ? "opacity-100" : "opacity-30",
              isActive && sortDirection === "asc" && "rotate-180",
            )}
            strokeWidth={2.2}
          />
        </button>
      </th>
    );
  };

  return (
    <>
      <SectionCard
        className={className}
        title={t("overview.orders.title")}
        subtitle={t("overview.orders.subtitle")}
        action={
          onRefresh ? (
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-xl border border-[var(--border-color)] bg-[var(--surface)] px-3 text-xs font-bold text-[var(--text-default-color)] transition-colors hover:bg-[var(--surface-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626]/40 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Icon
                name="refresh"
                className={cn("h-4 w-4", loading && "animate-spin")}
              />
              {loading
                ? t("overview.orders.refreshing")
                : t("overview.orders.refresh")}
            </button>
          ) : undefined
        }
      >
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-xs">
            <Icon
              name="search"
              className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted-color)]"
            />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t("overview.orders.searchPlaceholder")}
              aria-label={t("overview.orders.searchPlaceholder")}
              className="h-10 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg)] ps-9 pe-9 text-sm text-[var(--text-default-color)] outline-none transition-colors placeholder:text-[var(--text-muted-color)] focus:border-[#DC2626] focus:ring-2 focus:ring-[#DC2626]/15 [&::-webkit-search-cancel-button]:hidden"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label={t("header.searchClear")}
                className="absolute end-2.5 top-1/2 -translate-y-1/2 cursor-pointer rounded-md p-1 text-[var(--text-muted-color)] transition-colors hover:text-[var(--text-default-color)]"
              >
                <Icon name="close" className="h-3.5 w-3.5" strokeWidth={2.2} />
              </button>
            ) : null}
          </div>

          <div
            role="group"
            aria-label={t("overview.orders.filterLabel")}
            className="no-scrollbar flex items-center gap-1 overflow-x-auto rounded-xl border border-[var(--border-color)] bg-[var(--bg)] p-1"
          >
            {STATUS_FILTERS.map((filter) => {
              const isActive = statusFilter === filter.value;
              return (
                <button
                  key={filter.value}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setStatusFilter(filter.value)}
                  className={cn(
                    "shrink-0 cursor-pointer whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626]/40",
                    isActive
                      ? "bg-[#DC2626] text-white shadow-sm"
                      : "text-[var(--text-muted-color)] hover:text-[var(--text-default-color)]",
                  )}
                >
                  {t(filter.labelKey)}
                </button>
              );
            })}
          </div>
        </div>

        <div className="relative mt-4 overflow-x-auto rounded-xl border border-[var(--border-color)]">
          <table
            className="w-full min-w-[560px] border-collapse text-start text-sm md:min-w-[720px]"
            aria-busy={loading}
          >
            <thead className="bg-[var(--bg)] text-xs text-[var(--text-muted-color)]">
              <tr>
                {sortableHeader("id", "text-start")}
                {sortableHeader("customer", "text-start")}
                <th
                  scope="col"
                  className="hidden px-4 py-3 text-start font-semibold lg:table-cell"
                >
                  {t("overview.orders.col.product")}
                </th>
                {sortableHeader("date", "hidden text-start md:table-cell")}
                {sortableHeader("amount", "text-end")}
                <th scope="col" className="px-4 py-3 text-start font-semibold">
                  {t("overview.orders.col.status")}
                </th>
                <th scope="col" className="w-12 px-3 py-3">
                  <span className="sr-only">
                    {t("overview.orders.detailsTitle")}
                  </span>
                </th>
              </tr>
            </thead>
            <tbody>
              {loading
                ? Array.from({ length: 6 }, (_, index) => (
                    <tr
                      key={`skeleton-${index}`}
                      className="border-t border-[var(--border-color)]"
                    >
                      {Array.from({ length: 7 }, (_, cellIndex) => (
                        <td
                          key={`skeleton-cell-${cellIndex}`}
                          className={cn(
                            "px-4 py-3.5",
                            cellIndex === 2 && "hidden lg:table-cell",
                            cellIndex === 3 && "hidden md:table-cell",
                          )}
                        >
                          <span className="block h-4 w-full max-w-[120px] animate-pulse rounded-md bg-[var(--surface-hover)]" />
                        </td>
                      ))}
                    </tr>
                  ))
                : null}

              {!loading && filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12">
                    <div className="flex flex-col items-center justify-center gap-2 text-center">
                      <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--border-color)] bg-[var(--bg)] text-[var(--text-muted-color)]">
                        <Icon name="receipt" className="h-6 w-6" />
                      </span>
                      <p className="mt-1 text-sm font-bold text-[var(--text-default-color)]">
                        {t("overview.orders.emptyTitle")}
                      </p>
                      <p className="max-w-sm text-xs text-[var(--text-muted-color)]">
                        {t("overview.orders.emptyBody")}
                      </p>
                      {hasActiveFilters ? (
                        <button
                          type="button"
                          onClick={clearFilters}
                          className="mt-2 cursor-pointer rounded-lg border border-[var(--border-color)] px-3 py-1.5 text-xs font-bold text-[var(--button-color)] transition-colors hover:bg-[var(--surface-hover)]"
                        >
                          {t("overview.orders.clearFilters")}
                        </button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ) : null}

              {!loading
                ? filteredOrders.map((order) => (
                    <tr
                      key={order.id}
                      tabIndex={0}
                      onClick={() => setSelectedOrder(order)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          setSelectedOrder(order);
                        }
                      }}
                      aria-label={t("overview.orders.viewDetails", {
                        id: order.id,
                      })}
                      className="cursor-pointer border-t border-[var(--border-color)] transition-colors hover:bg-[var(--surface-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#DC2626]/40"
                    >
                      <td className="whitespace-nowrap px-4 py-3.5 font-bold text-[var(--text-default-color)]">
                        {order.id}
                      </td>
                      <td className="px-4 py-3.5 text-[var(--text-default-color)]">
                        {order.customer}
                      </td>
                      <td className="hidden px-4 py-3.5 text-[var(--text-muted-color)] lg:table-cell">
                        {t(order.productKey)}
                      </td>
                      <td className="hidden whitespace-nowrap px-4 py-3.5 text-[var(--text-muted-color)] md:table-cell">
                        {formatOrderDate(order.date, lang)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-end font-bold text-[var(--text-default-color)]">
                        {formatCurrency(order.amount, lang)}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusPill status={order.status} />
                      </td>
                      <td className="px-3 py-3.5 text-end text-[var(--text-muted-color)]">
                        <Icon
                          name="chevronDown"
                          className="h-4 w-4 -rotate-90 rtl:rotate-90"
                        />
                      </td>
                    </tr>
                  ))
                : null}
            </tbody>
          </table>
        </div>
      </SectionCard>

      {selectedOrder ? (
        <div className="fixed inset-0 z-50">
          <div
            className="absolute inset-0 bg-[var(--overlay)] backdrop-blur-[1px]"
            onClick={() => setSelectedOrder(null)}
            aria-hidden="true"
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-labelledby="order-details-title"
            className="absolute inset-y-0 end-0 flex h-full w-full max-w-md flex-col border-s border-[var(--border-color)] bg-[var(--surface)] shadow-2xl"
          >
            <header className="flex items-start justify-between gap-3 border-b border-[var(--border-color)] px-5 py-4">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border-color)] bg-[var(--surface-hover)] text-[var(--button-color)]">
                  <Icon name="receipt" className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <h2
                    id="order-details-title"
                    className="truncate text-base font-bold text-[var(--text-default-color)]"
                  >
                    {t("overview.orders.detailsTitle")}
                  </h2>
                  <p className="text-sm font-semibold text-[var(--text-muted-color)]">
                    {selectedOrder.id}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                aria-label={t("overview.orders.closeDetails")}
                autoFocus
                className="cursor-pointer rounded-xl border border-[var(--border-color)] p-2 text-[var(--text-muted-color)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--text-default-color)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626]/40"
              >
                <Icon name="close" className="h-4 w-4" strokeWidth={2.2} />
              </button>
            </header>

            <div className="flex-1 overflow-y-auto p-5">
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-color)] bg-[var(--bg)] p-4">
                <div>
                  <p className="text-xs font-medium text-[var(--text-muted-color)]">
                    {t("overview.orders.amount")}
                  </p>
                  <p className="mt-1 text-2xl font-extrabold text-[var(--text-default-color)]">
                    {formatCurrency(selectedOrder.amount, lang)}
                  </p>
                </div>
                <StatusPill status={selectedOrder.status} />
              </div>

              <dl className="mt-4 divide-y divide-[var(--border-color)] text-sm">
                <div className="flex items-start justify-between gap-4 py-3">
                  <dt className="text-[var(--text-muted-color)]">
                    {t("overview.orders.customer")}
                  </dt>
                  <dd className="text-end font-semibold text-[var(--text-default-color)]">
                    {selectedOrder.customer}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-4 py-3">
                  <dt className="text-[var(--text-muted-color)]">
                    {t("overview.orders.product")}
                  </dt>
                  <dd className="text-end font-semibold text-[var(--text-default-color)]">
                    {t(selectedOrder.productKey)}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-4 py-3">
                  <dt className="text-[var(--text-muted-color)]">
                    {t("overview.orders.col.items")}
                  </dt>
                  <dd className="text-end font-semibold text-[var(--text-default-color)]">
                    {t(`overview.orders.items`, { count: selectedOrder.items })}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-4 py-3">
                  <dt className="text-[var(--text-muted-color)]">
                    {t("overview.orders.date")}
                  </dt>
                  <dd className="text-end font-semibold text-[var(--text-default-color)]">
                    {formatOrderDate(selectedOrder.date, lang)}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-4 py-3">
                  <dt className="text-[var(--text-muted-color)]">
                    {t("overview.orders.payment")}
                  </dt>
                  <dd className="inline-flex items-center gap-2 text-end font-semibold text-[var(--text-default-color)]">
                    <Icon
                      name={PAYMENT_ICONS[selectedOrder.payment]}
                      className="h-4 w-4 text-[var(--text-muted-color)]"
                    />
                    {t(PAYMENT_LABEL_KEYS[selectedOrder.payment])}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-4 py-3">
                  <dt className="text-[var(--text-muted-color)]">
                    {t("overview.orders.channel")}
                  </dt>
                  <dd className="text-end font-semibold text-[var(--text-default-color)]">
                    {t(
                      `overview.orders.channel.${selectedOrder.channel}` as TranslationKey,
                    )}
                  </dd>
                </div>
              </dl>
            </div>
          </aside>
        </div>
      ) : null}
    </>
  );
}
