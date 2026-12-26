"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import type { OrderStatus, PaymentMethod } from "@/constants/dashboard";
import {
  ORDER_CHANNELS,
  ORDER_STATUSES,
  PAYMENT_METHODS,
  PAYMENT_STATUSES,
  type DataSource,
  type DbOrderChannel,
  type OrderListResult,
  type OrderMutationResult,
  type OrderRecord,
  type PaymentStatus,
} from "@/constants/orders";
import type { TranslationKey } from "@/configs/translate/dictionary";
import { getApiError } from "@/libs/api";
import { cn } from "@/libs/cn";
import {
  formatCurrencyPrecise,
  formatNumber,
  formatOrderDateTime,
} from "@/libs/format";
import { useI18n } from "@/libs/i18n/I18nProvider";
import { Icon } from "@/components/dashboard/icons";
import { SectionCard } from "@/components/dashboard/SectionCard";
import { StatusPill } from "@/components/dashboard/StatusPill";

type StatusFilter = "all" | OrderStatus;

interface OrdersRequest {
  search: string;
  status: StatusFilter;
  page: number;
  nonce: number;
}

interface DraftItem {
  key: string;
  productName: string;
  sku: string;
  quantity: string;
  unitPrice: string;
}

const PAGE_SIZE = 8;

const STATUS_FILTERS: readonly {
  value: StatusFilter;
  labelKey: TranslationKey;
}[] = [
  { value: "all", labelKey: "overview.orders.filterAll" },
  { value: "pending", labelKey: "status.pending" },
  { value: "processing", labelKey: "status.processing" },
  { value: "shipped", labelKey: "status.shipped" },
  { value: "delivered", labelKey: "status.delivered" },
  { value: "cancelled", labelKey: "status.cancelled" },
];

const PAYMENT_LABEL_KEYS: Record<PaymentMethod, TranslationKey> = {
  card: "overview.orders.payment.card",
  cash: "overview.orders.payment.cash",
  wallet: "overview.orders.payment.wallet",
};

const PAYMENT_STATUS_KEYS: Record<PaymentStatus, TranslationKey> = {
  unpaid: "orders.paymentStatus.unpaid",
  paid: "orders.paymentStatus.paid",
  refunded: "orders.paymentStatus.refunded",
};

const CHANNEL_LABEL_KEYS: Record<DbOrderChannel, TranslationKey> = {
  online: "overview.orders.channel.online",
  in_store: "overview.orders.channel.inStore",
  phone: "overview.orders.channel.phone",
};

const INPUT_CLASS =
  "h-10 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg)] px-3 text-sm text-[var(--text-default-color)] outline-none transition-colors placeholder:text-[var(--text-muted-color)] focus:border-[#DC2626] focus:ring-2 focus:ring-[#DC2626]/15";

const SELECT_CLASS = `${INPUT_CLASS} cursor-pointer`;

const LABEL_CLASS =
  "mb-1.5 block text-xs font-semibold text-[var(--text-muted-color)]";

function newDraftItem(): DraftItem {
  return {
    key: crypto.randomUUID(),
    productName: "",
    sku: "",
    quantity: "1",
    unitPrice: "",
  };
}

export default function OrdersPart() {
  const { t, lang } = useI18n();
  const [searchInput, setSearchInput] = useState("");
  const [request, setRequest] = useState<OrdersRequest>({
    search: "",
    status: "all",
    page: 1,
    nonce: 0,
  });
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [source, setSource] = useState<DataSource>("mock");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [noticeKey, setNoticeKey] = useState<TranslationKey | null>(null);
  const [statusMessage, setStatusMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({
      search: request.search,
      status: request.status,
      page: String(request.page),
      pageSize: String(PAGE_SIZE),
    });

    async function loadOrders() {
      try {
        const response = await fetch(`/api/orders?${params.toString()}`, {
          signal: controller.signal,
          cache: "no-store",
        });
        const payload: unknown = await response.json().catch(() => null);

        if (!response.ok) {
          throw new Error(getApiError(payload, t("orders.error.body")));
        }

        const data = payload as OrderListResult;
        if (controller.signal.aborted) {
          return;
        }

        setOrders(data.orders);
        setTotal(data.total);
        setTotalPages(data.totalPages);
        setSource(data.source);
        setError(null);
      } catch (loadError) {
        if (controller.signal.aborted) {
          return;
        }
        setError(
          loadError instanceof Error
            ? loadError.message
            : t("orders.error.body"),
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadOrders();
    return () => controller.abort();
  }, [request, t]);

  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === request.search) {
      return;
    }

    const timer = setTimeout(() => {
      setLoading(true);
      setRequest((current) => ({
        ...current,
        search: trimmed,
        page: 1,
      }));
    }, 300);

    return () => clearTimeout(timer);
  }, [searchInput, request.search]);

  useEffect(() => {
    if (!selectedOrderId && !createOpen) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSelectedOrderId(null);
        setCreateOpen(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [selectedOrderId, createOpen]);

  const selectedOrder = useMemo(
    () => orders.find((order) => order.id === selectedOrderId) ?? null,
    [orders, selectedOrderId],
  );

  const hasActiveFilters =
    request.search.length > 0 || request.status !== "all";
  const currentPage = Math.min(request.page, totalPages);
  const rangeFrom = total === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const rangeTo = Math.min(currentPage * PAGE_SIZE, total);

  const updateRequest = (patch: Partial<OrdersRequest>) => {
    setLoading(true);
    setRequest((current) => ({ ...current, ...patch }));
  };

  const handleStatusFilter = (status: StatusFilter) => {
    if (status === request.status) {
      return;
    }
    setNoticeKey(null);
    updateRequest({ status, page: 1 });
  };

  const handlePage = (page: number) => {
    if (page < 1 || page > totalPages || page === request.page) {
      return;
    }
    setNoticeKey(null);
    updateRequest({ page });
  };

  const handleRefresh = () => {
    setNoticeKey(null);
    updateRequest({ nonce: request.nonce + 1 });
  };

  const clearFilters = () => {
    setSearchInput("");
    setNoticeKey(null);
    updateRequest({ search: "", status: "all", page: 1 });
  };

  const clearSearch = () => {
    setSearchInput("");
    if (request.search) {
      updateRequest({ search: "", page: 1 });
    }
  };

  const openOrder = (order: OrderRecord) => {
    setSelectedOrderId(order.id);
    setStatusMessage(null);
  };

  const closeOrder = () => {
    setSelectedOrderId(null);
    setStatusMessage(null);
  };

  const handleCreated = () => {
    setCreateOpen(false);
    setNoticeKey("orders.create.success");
    setSearchInput("");
    updateRequest({ search: "", status: "all", page: 1, nonce: request.nonce + 1 });
  };

  const handleStatusUpdate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedOrder || updatingStatus) {
      return;
    }

    const formData = new FormData(event.currentTarget);
    const nextStatus = String(formData.get("status") ?? "");
    if (!ORDER_STATUSES.includes(nextStatus as OrderStatus)) {
      return;
    }

    if (nextStatus === selectedOrder.status) {
      setStatusMessage({
        type: "success",
        text: t("orders.updateStatusSuccess"),
      });
      return;
    }

    setUpdatingStatus(true);
    setStatusMessage(null);

    try {
      const response = await fetch(
        `/api/orders/${encodeURIComponent(selectedOrder.id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: nextStatus }),
        },
      );
      const payload: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(getApiError(payload, t("orders.updateStatusError")));
      }

      const result = payload as OrderMutationResult;
      setOrders((current) =>
        current.map((order) =>
          order.id === result.order.id ? result.order : order,
        ),
      );
      setSource(result.source);
      setStatusMessage({
        type: "success",
        text: t("orders.updateStatusSuccess"),
      });
    } catch (updateError) {
      setStatusMessage({
        type: "error",
        text:
          updateError instanceof Error
            ? updateError.message
            : t("orders.updateStatusError"),
      });
    } finally {
      setUpdatingStatus(false);
    }
  };

  return (
    <div className="space-y-4 md:space-y-5">
      {noticeKey ? (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-400"
        >
          <span className="flex items-center gap-2">
            <Icon name="check" className="h-4 w-4" />
            {t(noticeKey)}
          </span>
          <button
            type="button"
            onClick={() => setNoticeKey(null)}
            aria-label={t("header.searchClear")}
            className="cursor-pointer rounded-md p-1 transition-colors hover:bg-emerald-100 dark:hover:bg-emerald-500/20"
          >
            <Icon name="close" className="h-3.5 w-3.5" strokeWidth={2.2} />
          </button>
        </div>
      ) : null}

      <SectionCard
        title={t("orders.list.title")}
        subtitle={t("orders.list.subtitle")}
        action={
          <>
            <span
              title={t("orders.demoHint")}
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
              {source === "mock" ? t("orders.demo") : t("orders.live")}
            </span>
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
            <button
              type="button"
              onClick={() => {
                setNoticeKey(null);
                setCreateOpen(true);
              }}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl bg-[#DC2626] px-3 text-xs font-bold text-white transition-colors hover:bg-[#B91C1C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626]/40"
            >
              <Icon name="cart" className="h-4 w-4" />
              {t("orders.new")}
            </button>
          </>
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
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder={t("overview.orders.searchPlaceholder")}
              aria-label={t("overview.orders.searchPlaceholder")}
              className="h-10 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg)] ps-9 pe-9 text-sm text-[var(--text-default-color)] outline-none transition-colors placeholder:text-[var(--text-muted-color)] focus:border-[#DC2626] focus:ring-2 focus:ring-[#DC2626]/15 [&::-webkit-search-cancel-button]:hidden"
            />
            {searchInput ? (
              <button
                type="button"
                onClick={clearSearch}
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
              const isActive = request.status === filter.value;
              return (
                <button
                  key={filter.value}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => handleStatusFilter(filter.value)}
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

        {error && orders.length > 0 ? (
          <div
            role="alert"
            className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-semibold text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-400"
          >
            <span>{error}</span>
            <button
              type="button"
              onClick={handleRefresh}
              className="shrink-0 cursor-pointer rounded-lg border border-current/20 px-2.5 py-1 font-bold transition-colors hover:bg-red-100 dark:hover:bg-red-500/20"
            >
              {t("orders.retry")}
            </button>
          </div>
        ) : null}

        {error && orders.length === 0 && !loading ? (
          <div className="mt-4 flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-red-200 bg-red-50/60 px-4 py-12 text-center dark:border-red-500/20 dark:bg-red-500/5">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-100 text-red-600 dark:bg-red-500/10 dark:text-red-400">
              <Icon name="alert" className="h-6 w-6" />
            </span>
            <p className="mt-1 text-sm font-bold text-[var(--text-default-color)]">
              {t("orders.error.title")}
            </p>
            <p className="max-w-md text-xs text-[var(--text-muted-color)]">
              {error}
            </p>
            <button
              type="button"
              onClick={handleRefresh}
              className="mt-2 inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#DC2626] px-3 py-1.5 text-xs font-bold text-white transition-colors hover:bg-[#B91C1C]"
            >
              <Icon name="refresh" className="h-3.5 w-3.5" />
              {t("orders.retry")}
            </button>
          </div>
        ) : (
          <div className="relative mt-4 overflow-x-auto rounded-xl border border-[var(--border-color)]">
            <table
              className="w-full min-w-[680px] border-collapse text-start text-sm md:min-w-[820px]"
              aria-busy={loading}
            >
              <thead className="bg-[var(--bg)] text-xs text-[var(--text-muted-color)]">
                <tr>
                  <th scope="col" className="px-4 py-3 text-start font-semibold">
                    {t("overview.orders.col.order")}
                  </th>
                  <th scope="col" className="px-4 py-3 text-start font-semibold">
                    {t("overview.orders.col.customer")}
                  </th>
                  <th
                    scope="col"
                    className="hidden px-4 py-3 text-start font-semibold lg:table-cell"
                  >
                    {t("overview.orders.col.product")}
                  </th>
                  <th
                    scope="col"
                    className="hidden px-4 py-3 text-start font-semibold md:table-cell"
                  >
                    {t("overview.orders.col.date")}
                  </th>
                  <th scope="col" className="px-4 py-3 text-end font-semibold">
                    {t("overview.orders.col.amount")}
                  </th>
                  <th scope="col" className="px-4 py-3 text-start font-semibold">
                    {t("overview.orders.col.status")}
                  </th>
                  <th scope="col" className="px-4 py-3 text-end font-semibold">
                    <span className="sr-only">{t("orders.actions")}</span>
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

                {!loading && orders.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-12">
                      <div className="flex flex-col items-center justify-center gap-2 text-center">
                        <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--border-color)] bg-[var(--bg)] text-[var(--text-muted-color)]">
                          <Icon name="receipt" className="h-6 w-6" />
                        </span>
                        <p className="mt-1 text-sm font-bold text-[var(--text-default-color)]">
                          {hasActiveFilters
                            ? t("overview.orders.emptyTitle")
                            : t("orders.emptyTitle")}
                        </p>
                        <p className="max-w-sm text-xs text-[var(--text-muted-color)]">
                          {hasActiveFilters
                            ? t("overview.orders.emptyBody")
                            : t("orders.emptyBody")}
                        </p>
                        {hasActiveFilters ? (
                          <button
                            type="button"
                            onClick={clearFilters}
                            className="mt-2 cursor-pointer rounded-lg border border-[var(--border-color)] px-3 py-1.5 text-xs font-bold text-[var(--button-color)] transition-colors hover:bg-[var(--surface-hover)]"
                          >
                            {t("overview.orders.clearFilters")}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setCreateOpen(true)}
                            className="mt-2 inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#DC2626] px-3 py-1.5 text-xs font-bold text-white transition-colors hover:bg-[#B91C1C]"
                          >
                            <Icon name="cart" className="h-3.5 w-3.5" />
                            {t("orders.new")}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ) : null}

                {!loading
                  ? orders.map((order) => (
                      <tr
                        key={order.id}
                        tabIndex={0}
                        onClick={() => openOrder(order)}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            openOrder(order);
                          }
                        }}
                        aria-label={t("overview.orders.viewDetails", {
                          id: order.orderNumber,
                        })}
                        className="cursor-pointer border-t border-[var(--border-color)] transition-colors hover:bg-[var(--surface-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#DC2626]/40"
                      >
                        <td className="whitespace-nowrap px-4 py-3.5 font-bold text-[var(--text-default-color)]">
                          {order.orderNumber}
                        </td>
                        <td className="px-4 py-3.5 text-[var(--text-default-color)]">
                          <span className="block font-semibold">
                            {order.customerName}
                          </span>
                          {order.customerEmail ? (
                            <span className="block text-xs text-[var(--text-muted-color)]">
                              {order.customerEmail}
                            </span>
                          ) : null}
                        </td>
                        <td className="hidden max-w-[220px] truncate px-4 py-3.5 text-[var(--text-muted-color)] lg:table-cell">
                          {order.items.length > 0
                            ? order.items
                                .map((item) => item.productName)
                                .join(", ")
                            : t("orders.noItems")}
                        </td>
                        <td className="hidden whitespace-nowrap px-4 py-3.5 text-[var(--text-muted-color)] md:table-cell">
                          {formatOrderDateTime(order.placedAt, lang)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-end font-bold text-[var(--text-default-color)]">
                          {formatCurrencyPrecise(order.total, lang)}
                        </td>
                        <td className="px-4 py-3.5">
                          <StatusPill status={order.status} />
                        </td>
                        <td className="px-4 py-3.5 text-end">
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              openOrder(order);
                            }}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-xs font-bold text-[var(--button-color)] transition-colors hover:bg-[var(--surface-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626]/40"
                          >
                            {t("orders.view")}
                            <Icon
                              name="chevronDown"
                              className="h-3.5 w-3.5 -rotate-90 rtl:rotate-90"
                            />
                          </button>
                        </td>
                      </tr>
                    ))
                  : null}
              </tbody>
            </table>
          </div>
        )}

        {total > 0 ? (
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs font-medium text-[var(--text-muted-color)]">
              {t("orders.pagination.range", {
                from: formatNumber(rangeFrom, lang),
                to: formatNumber(rangeTo, lang),
                total: formatNumber(total, lang),
              })}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handlePage(currentPage - 1)}
                disabled={loading || currentPage <= 1}
                className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-xl border border-[var(--border-color)] bg-[var(--surface)] px-3 text-xs font-bold text-[var(--text-default-color)] transition-colors hover:bg-[var(--surface-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626]/40 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Icon
                  name="chevronDown"
                  className="h-3.5 w-3.5 rotate-90 rtl:-rotate-90"
                />
                {t("orders.pagination.previous")}
              </button>
              <span className="px-1 text-xs font-semibold text-[var(--text-muted-color)]">
                {t("orders.pagination.page", {
                  page: formatNumber(currentPage, lang),
                  pages: formatNumber(totalPages, lang),
                })}
              </span>
              <button
                type="button"
                onClick={() => handlePage(currentPage + 1)}
                disabled={loading || currentPage >= totalPages}
                className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-xl border border-[var(--border-color)] bg-[var(--surface)] px-3 text-xs font-bold text-[var(--text-default-color)] transition-colors hover:bg-[var(--surface-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626]/40 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {t("orders.pagination.next")}
                <Icon
                  name="chevronDown"
                  className="h-3.5 w-3.5 -rotate-90 rtl:rotate-90"
                />
              </button>
            </div>
          </div>
        ) : null}
      </SectionCard>

      {selectedOrder ? (
        <div className="fixed inset-0 z-50">
          <div
            className="absolute inset-0 bg-[var(--overlay)] backdrop-blur-[1px]"
            onClick={closeOrder}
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
                    {selectedOrder.orderNumber}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeOrder}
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
                    {formatCurrencyPrecise(selectedOrder.total, lang)}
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
                    {selectedOrder.customerName}
                  </dd>
                </div>
                {selectedOrder.customerEmail ? (
                  <div className="flex items-start justify-between gap-4 py-3">
                    <dt className="text-[var(--text-muted-color)]">
                      {t("orders.customerEmail")}
                    </dt>
                    <dd className="break-all text-end font-semibold text-[var(--text-default-color)]">
                      {selectedOrder.customerEmail}
                    </dd>
                  </div>
                ) : null}
                {selectedOrder.customerPhone ? (
                  <div className="flex items-start justify-between gap-4 py-3">
                    <dt className="text-[var(--text-muted-color)]">
                      {t("orders.customerPhone")}
                    </dt>
                    <dd className="text-end font-semibold text-[var(--text-default-color)]">
                      {selectedOrder.customerPhone}
                    </dd>
                  </div>
                ) : null}
                <div className="flex items-start justify-between gap-4 py-3">
                  <dt className="text-[var(--text-muted-color)]">
                    {t("overview.orders.date")}
                  </dt>
                  <dd className="text-end font-semibold text-[var(--text-default-color)]">
                    {formatOrderDateTime(selectedOrder.placedAt, lang)}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-4 py-3">
                  <dt className="text-[var(--text-muted-color)]">
                    {t("overview.orders.payment")}
                  </dt>
                  <dd className="text-end font-semibold text-[var(--text-default-color)]">
                    {t(PAYMENT_LABEL_KEYS[selectedOrder.paymentMethod])}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-4 py-3">
                  <dt className="text-[var(--text-muted-color)]">
                    {t("orders.paymentStatus")}
                  </dt>
                  <dd className="text-end font-semibold text-[var(--text-default-color)]">
                    {t(PAYMENT_STATUS_KEYS[selectedOrder.paymentStatus])}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-4 py-3">
                  <dt className="text-[var(--text-muted-color)]">
                    {t("overview.orders.channel")}
                  </dt>
                  <dd className="text-end font-semibold text-[var(--text-default-color)]">
                    {t(CHANNEL_LABEL_KEYS[selectedOrder.channel])}
                  </dd>
                </div>
              </dl>

              <div className="mt-5">
                <h3 className="text-sm font-bold text-[var(--text-default-color)]">
                  {t("orders.itemsList")}
                </h3>
                {selectedOrder.items.length === 0 ? (
                  <p className="mt-2 rounded-xl border border-dashed border-[var(--border-color)] px-3 py-4 text-center text-xs text-[var(--text-muted-color)]">
                    {t("orders.noItems")}
                  </p>
                ) : (
                  <ul className="mt-2 divide-y divide-[var(--border-color)] rounded-xl border border-[var(--border-color)]">
                    {selectedOrder.items.map((item) => (
                      <li
                        key={item.id}
                        className="flex items-start justify-between gap-3 px-3 py-3"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[var(--text-default-color)]">
                            {item.productName}
                          </p>
                          <p className="mt-0.5 text-xs text-[var(--text-muted-color)]">
                            {t("orders.itemQuantity", {
                              count: formatNumber(item.quantity, lang),
                            })}{" "}
                            ·{" "}
                            {t("orders.itemUnitPrice", {
                              price: formatCurrencyPrecise(
                                item.unitPrice,
                                lang,
                              ),
                            })}
                          </p>
                        </div>
                        <span className="shrink-0 text-sm font-bold text-[var(--text-default-color)]">
                          {formatCurrencyPrecise(item.lineTotal, lang)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <dl className="mt-4 space-y-2 rounded-xl bg-[var(--bg)] p-4 text-sm">
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-[var(--text-muted-color)]">
                    {t("orders.subtotal")}
                  </dt>
                  <dd className="font-semibold text-[var(--text-default-color)]">
                    {formatCurrencyPrecise(selectedOrder.subtotal, lang)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-[var(--text-muted-color)]">
                    {t("orders.tax")}
                  </dt>
                  <dd className="font-semibold text-[var(--text-default-color)]">
                    {formatCurrencyPrecise(selectedOrder.tax, lang)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-[var(--text-muted-color)]">
                    {t("orders.shipping")}
                  </dt>
                  <dd className="font-semibold text-[var(--text-default-color)]">
                    {formatCurrencyPrecise(selectedOrder.shipping, lang)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-[var(--text-muted-color)]">
                    {t("orders.discount")}
                  </dt>
                  <dd className="font-semibold text-[var(--text-default-color)]">
                    {formatCurrencyPrecise(selectedOrder.discount, lang)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4 border-t border-[var(--border-color)] pt-2">
                  <dt className="font-bold text-[var(--text-default-color)]">
                    {t("orders.total")}
                  </dt>
                  <dd className="font-extrabold text-[var(--text-default-color)]">
                    {formatCurrencyPrecise(selectedOrder.total, lang)}
                  </dd>
                </div>
              </dl>

              {selectedOrder.notes ? (
                <div className="mt-4">
                  <h3 className="text-sm font-bold text-[var(--text-default-color)]">
                    {t("orders.notes")}
                  </h3>
                  <p className="mt-1 whitespace-pre-wrap rounded-xl border border-[var(--border-color)] bg-[var(--bg)] px-3 py-2.5 text-sm text-[var(--text-muted-color)]">
                    {selectedOrder.notes}
                  </p>
                </div>
              ) : null}

              <form
                onSubmit={handleStatusUpdate}
                className="mt-5 rounded-2xl border border-[var(--border-color)] bg-[var(--bg)] p-4"
              >
                <label
                  htmlFor="order-status-select"
                  className={LABEL_CLASS}
                >
                  {t("orders.updateStatus")}
                </label>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <select
                    key={`${selectedOrder.id}-${selectedOrder.status}`}
                    id="order-status-select"
                    name="status"
                    defaultValue={selectedOrder.status}
                    className={SELECT_CLASS}
                  >
                    {ORDER_STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {t(`status.${status}` as TranslationKey)}
                      </option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    disabled={updatingStatus}
                    className="inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#DC2626] px-4 text-sm font-bold text-white transition-colors hover:bg-[#B91C1C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626]/40 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <Icon
                      name={updatingStatus ? "refresh" : "check"}
                      className={cn(
                        "h-4 w-4",
                        updatingStatus && "animate-spin",
                      )}
                    />
                    {updatingStatus
                      ? t("orders.updateStatusSaving")
                      : t("orders.updateStatus")}
                  </button>
                </div>
                {statusMessage ? (
                  <p
                    role="status"
                    className={cn(
                      "mt-2 text-xs font-semibold",
                      statusMessage.type === "success"
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-red-600 dark:text-red-400",
                    )}
                  >
                    {statusMessage.text}
                  </p>
                ) : null}
              </form>
            </div>
          </aside>
        </div>
      ) : null}

      {createOpen ? (
        <CreateOrderDialog
          onClose={() => setCreateOpen(false)}
          onCreated={handleCreated}
        />
      ) : null}
    </div>
  );
}

function CreateOrderDialog({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: () => void;
}) {
  const { t, lang } = useI18n();
  const [orderNumber, setOrderNumber] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [status, setStatus] = useState<OrderStatus>("pending");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("card");
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>("unpaid");
  const [channel, setChannel] = useState<DbOrderChannel>("online");
  const [taxRate, setTaxRate] = useState("0");
  const [shipping, setShipping] = useState("0");
  const [discount, setDiscount] = useState("0");
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<DraftItem[]>(() => [newDraftItem()]);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const subtotal = useMemo(
    () =>
      items.reduce(
        (sum, item) =>
          sum +
          (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0),
        0,
      ),
    [items],
  );
  const tax = subtotal * ((Number(taxRate) || 0) / 100);
  const total = Math.max(
    0,
    subtotal + tax + (Number(shipping) || 0) - (Number(discount) || 0),
  );

  const updateItem = (key: string, patch: Partial<DraftItem>) => {
    setItems((current) =>
      current.map((item) =>
        item.key === key ? { ...item, ...patch } : item,
      ),
    );
  };

  const addItem = () => {
    setItems((current) => [...current, newDraftItem()]);
  };

  const removeItem = (key: string) => {
    setItems((current) =>
      current.length > 1
        ? current.filter((item) => item.key !== key)
        : current,
    );
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) {
      return;
    }

    setFormError(null);
    const trimmedName = customerName.trim();
    if (!trimmedName) {
      setFormError(t("orders.create.required"));
      return;
    }

    const parsedItems = items.map((item) => ({
      productName: item.productName.trim(),
      sku: item.sku.trim() || undefined,
      quantity: Number(item.quantity),
      unitPrice: Number(item.unitPrice),
    }));

    if (
      parsedItems.length === 0 ||
      parsedItems.some(
        (item) =>
          !item.productName ||
          !Number.isInteger(item.quantity) ||
          item.quantity < 1 ||
          !Number.isFinite(item.unitPrice) ||
          item.unitPrice < 0,
      )
    ) {
      setFormError(t("orders.create.invalidItem"));
      return;
    }

    const numericTaxRate = Number(taxRate);
    const numericShipping = Number(shipping);
    const numericDiscount = Number(discount);
    if (
      ![numericTaxRate, numericShipping, numericDiscount].every(
        Number.isFinite,
      ) ||
      numericTaxRate < 0 ||
      numericShipping < 0 ||
      numericDiscount < 0
    ) {
      setFormError(t("orders.create.invalidItem"));
      return;
    }

    if (numericDiscount > subtotal + tax + numericShipping) {
      setFormError(t("orders.create.discountTooHigh"));
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderNumber: orderNumber.trim() || undefined,
          customerName: trimmedName,
          customerEmail: customerEmail.trim() || undefined,
          customerPhone: customerPhone.trim() || undefined,
          status,
          paymentMethod,
          paymentStatus,
          channel,
          taxRate: numericTaxRate,
          shipping: numericShipping,
          discount: numericDiscount,
          notes: notes.trim() || undefined,
          items: parsedItems,
        }),
      });
      const payload: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(getApiError(payload, t("orders.create.error")));
      }

      onCreated();
    } catch (submitError) {
      setFormError(
        submitError instanceof Error
          ? submitError.message
          : t("orders.create.error"),
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6">
      <div
        className="absolute inset-0 bg-[var(--overlay)] backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-order-title"
        className="relative flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[var(--border-color)] bg-[var(--surface)] shadow-2xl"
      >
        <header className="flex items-start justify-between gap-3 border-b border-[var(--border-color)] px-5 py-4">
          <div className="min-w-0">
            <h2
              id="create-order-title"
              className="text-base font-bold text-[var(--text-default-color)]"
            >
              {t("orders.create.title")}
            </h2>
            <p className="mt-0.5 text-sm text-[var(--text-muted-color)]">
              {t("orders.create.subtitle")}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("orders.create.close")}
            className="cursor-pointer rounded-xl border border-[var(--border-color)] p-2 text-[var(--text-muted-color)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--text-default-color)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626]/40"
          >
            <Icon name="close" className="h-4 w-4" strokeWidth={2.2} />
          </button>
        </header>

        <form
          onSubmit={handleSubmit}
          className="flex min-h-0 flex-1 flex-col"
          noValidate
        >
          <div className="flex-1 space-y-6 overflow-y-auto p-5">
            <section>
              <h3 className="text-sm font-bold text-[var(--text-default-color)]">
                {t("orders.create.customerSection")}
              </h3>
              <div className="mt-3 grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="create-order-number" className={LABEL_CLASS}>
                    {t("orders.create.orderNumber")}
                  </label>
                  <input
                    id="create-order-number"
                    type="text"
                    value={orderNumber}
                    onChange={(event) => setOrderNumber(event.target.value)}
                    placeholder={t("orders.create.orderNumberPlaceholder")}
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label htmlFor="create-customer-name" className={LABEL_CLASS}>
                    {t("orders.create.customerName")}
                  </label>
                  <input
                    id="create-customer-name"
                    type="text"
                    required
                    value={customerName}
                    onChange={(event) => setCustomerName(event.target.value)}
                    placeholder={t("orders.create.customerNamePlaceholder")}
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label htmlFor="create-customer-email" className={LABEL_CLASS}>
                    {t("orders.create.customerEmail")}
                  </label>
                  <input
                    id="create-customer-email"
                    type="email"
                    value={customerEmail}
                    onChange={(event) => setCustomerEmail(event.target.value)}
                    placeholder={t("orders.create.emailPlaceholder")}
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label htmlFor="create-customer-phone" className={LABEL_CLASS}>
                    {t("orders.create.customerPhone")}
                  </label>
                  <input
                    id="create-customer-phone"
                    type="tel"
                    value={customerPhone}
                    onChange={(event) => setCustomerPhone(event.target.value)}
                    placeholder={t("orders.create.phonePlaceholder")}
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label htmlFor="create-status" className={LABEL_CLASS}>
                    {t("orders.create.status")}
                  </label>
                  <select
                    id="create-status"
                    value={status}
                    onChange={(event) =>
                      setStatus(event.target.value as OrderStatus)
                    }
                    className={SELECT_CLASS}
                  >
                    {ORDER_STATUSES.map((option) => (
                      <option key={option} value={option}>
                        {t(`status.${option}` as TranslationKey)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="create-payment-method" className={LABEL_CLASS}>
                    {t("orders.create.paymentMethod")}
                  </label>
                  <select
                    id="create-payment-method"
                    value={paymentMethod}
                    onChange={(event) =>
                      setPaymentMethod(event.target.value as PaymentMethod)
                    }
                    className={SELECT_CLASS}
                  >
                    {PAYMENT_METHODS.map((option) => (
                      <option key={option} value={option}>
                        {t(PAYMENT_LABEL_KEYS[option])}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="create-payment-status" className={LABEL_CLASS}>
                    {t("orders.create.paymentStatus")}
                  </label>
                  <select
                    id="create-payment-status"
                    value={paymentStatus}
                    onChange={(event) =>
                      setPaymentStatus(event.target.value as PaymentStatus)
                    }
                    className={SELECT_CLASS}
                  >
                    {PAYMENT_STATUSES.map((option) => (
                      <option key={option} value={option}>
                        {t(PAYMENT_STATUS_KEYS[option])}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="create-channel" className={LABEL_CLASS}>
                    {t("orders.create.channel")}
                  </label>
                  <select
                    id="create-channel"
                    value={channel}
                    onChange={(event) =>
                      setChannel(event.target.value as DbOrderChannel)
                    }
                    className={SELECT_CLASS}
                  >
                    {ORDER_CHANNELS.map((option) => (
                      <option key={option} value={option}>
                        {t(CHANNEL_LABEL_KEYS[option])}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </section>

            <section>
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-sm font-bold text-[var(--text-default-color)]">
                  {t("orders.create.itemsSection")}
                </h3>
                <button
                  type="button"
                  onClick={addItem}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-color)] px-2.5 py-1.5 text-xs font-bold text-[var(--button-color)] transition-colors hover:bg-[var(--surface-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626]/40"
                >
                  <Icon name="cart" className="h-3.5 w-3.5" />
                  {t("orders.create.addItem")}
                </button>
              </div>

              <div className="mt-3 space-y-3">
                {items.map((item, index) => (
                  <div
                    key={item.key}
                    className="rounded-xl border border-[var(--border-color)] bg-[var(--bg)] p-3"
                  >
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <p className="text-xs font-bold text-[var(--text-muted-color)]">
                        {t("orders.create.itemLabel", { index: index + 1 })}
                      </p>
                      <button
                        type="button"
                        onClick={() => removeItem(item.key)}
                        disabled={items.length <= 1}
                        aria-label={t("orders.create.removeItemLabel", {
                          index: index + 1,
                        })}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-red-600 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40 dark:text-red-400 dark:hover:bg-red-500/10"
                      >
                        <Icon name="close" className="h-3.5 w-3.5" />
                        {t("orders.create.removeItem")}
                      </button>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-12">
                      <div className="sm:col-span-5">
                        <label
                          htmlFor={`item-name-${item.key}`}
                          className={LABEL_CLASS}
                        >
                          {t("orders.create.productName")}
                        </label>
                        <input
                          id={`item-name-${item.key}`}
                          type="text"
                          value={item.productName}
                          onChange={(event) =>
                            updateItem(item.key, {
                              productName: event.target.value,
                            })
                          }
                          placeholder={t(
                            "orders.create.productNamePlaceholder",
                          )}
                          className={INPUT_CLASS}
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label
                          htmlFor={`item-sku-${item.key}`}
                          className={LABEL_CLASS}
                        >
                          {t("orders.create.sku")}
                        </label>
                        <input
                          id={`item-sku-${item.key}`}
                          type="text"
                          value={item.sku}
                          onChange={(event) =>
                            updateItem(item.key, { sku: event.target.value })
                          }
                          placeholder={t("orders.create.skuPlaceholder")}
                          className={INPUT_CLASS}
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label
                          htmlFor={`item-qty-${item.key}`}
                          className={LABEL_CLASS}
                        >
                          {t("orders.create.quantity")}
                        </label>
                        <input
                          id={`item-qty-${item.key}`}
                          type="number"
                          min={1}
                          step={1}
                          value={item.quantity}
                          onChange={(event) =>
                            updateItem(item.key, {
                              quantity: event.target.value,
                            })
                          }
                          className={INPUT_CLASS}
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label
                          htmlFor={`item-price-${item.key}`}
                          className={LABEL_CLASS}
                        >
                          {t("orders.create.unitPrice")}
                        </label>
                        <input
                          id={`item-price-${item.key}`}
                          type="number"
                          min={0}
                          step="0.01"
                          value={item.unitPrice}
                          onChange={(event) =>
                            updateItem(item.key, {
                              unitPrice: event.target.value,
                            })
                          }
                          className={INPUT_CLASS}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section>
              <h3 className="text-sm font-bold text-[var(--text-default-color)]">
                {t("orders.create.notes")}
              </h3>
              <div className="mt-3 grid gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="create-tax-rate" className={LABEL_CLASS}>
                    {t("orders.create.taxRate")}
                  </label>
                  <input
                    id="create-tax-rate"
                    type="number"
                    min={0}
                    max={100}
                    step="0.01"
                    value={taxRate}
                    onChange={(event) => setTaxRate(event.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label htmlFor="create-shipping" className={LABEL_CLASS}>
                    {t("orders.create.shipping")}
                  </label>
                  <input
                    id="create-shipping"
                    type="number"
                    min={0}
                    step="0.01"
                    value={shipping}
                    onChange={(event) => setShipping(event.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label htmlFor="create-discount" className={LABEL_CLASS}>
                    {t("orders.create.discount")}
                  </label>
                  <input
                    id="create-discount"
                    type="number"
                    min={0}
                    step="0.01"
                    value={discount}
                    onChange={(event) => setDiscount(event.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>
              </div>
              <div className="mt-4">
                <label htmlFor="create-notes" className={LABEL_CLASS}>
                  {t("orders.create.notes")}
                </label>
                <textarea
                  id="create-notes"
                  rows={2}
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  placeholder={t("orders.create.notesPlaceholder")}
                  className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--text-default-color)] outline-none transition-colors placeholder:text-[var(--text-muted-color)] focus:border-[#DC2626] focus:ring-2 focus:ring-[#DC2626]/15"
                />
              </div>
            </section>

            <section className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg)] p-4">
              <dl className="space-y-2 text-sm">
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-[var(--text-muted-color)]">
                    {t("orders.create.subtotal")}
                  </dt>
                  <dd className="font-semibold text-[var(--text-default-color)]">
                    {formatCurrencyPrecise(subtotal, lang)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-[var(--text-muted-color)]">
                    {t("orders.create.tax")}
                  </dt>
                  <dd className="font-semibold text-[var(--text-default-color)]">
                    {formatCurrencyPrecise(tax, lang)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4 border-t border-[var(--border-color)] pt-2">
                  <dt className="font-bold text-[var(--text-default-color)]">
                    {t("orders.create.total")}
                  </dt>
                  <dd className="font-extrabold text-[var(--text-default-color)]">
                    {formatCurrencyPrecise(total, lang)}
                  </dd>
                </div>
              </dl>
            </section>

            {formError ? (
              <p
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-semibold text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-400"
              >
                {formError}
              </p>
            ) : null}
          </div>

          <footer className="flex items-center justify-end gap-2 border-t border-[var(--border-color)] px-5 py-4">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="inline-flex h-10 cursor-pointer items-center justify-center rounded-xl border border-[var(--border-color)] bg-[var(--surface)] px-4 text-sm font-bold text-[var(--text-default-color)] transition-colors hover:bg-[var(--surface-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626]/40 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {t("orders.create.cancel")}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#DC2626] px-4 text-sm font-bold text-white transition-colors hover:bg-[#B91C1C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626]/40 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Icon
                name={submitting ? "refresh" : "check"}
                className={cn("h-4 w-4", submitting && "animate-spin")}
              />
              {submitting
                ? t("orders.create.submitting")
                : t("orders.create.submit")}
            </button>
          </footer>
        </form>
      </div>
    </div>
  );
}
