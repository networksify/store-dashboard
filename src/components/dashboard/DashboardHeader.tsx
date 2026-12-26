"use client";

import {
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import type {
  IconName,
  NotificationItem,
  SearchEntry,
} from "@/constants/dashboard";
import type { TranslationKey } from "@/configs/translate/dictionary";
import { translate } from "@/configs/translate/dictionary";
import {
  initialNotifications,
  lowStockItems,
  navItems,
  recentOrders,
} from "@/configs/dashboard/mockData";
import { getRouteMeta } from "@/configs/dashboard/routes";
import { cn } from "@/libs/cn";
import {
  formatLongDate,
  formatRelativeMinutes,
  getIntlLocale,
} from "@/libs/format";
import { useClickOutside } from "@/libs/hooks/useClickOutside";
import { useTodayIso } from "@/libs/hooks/useTodayIso";
import { useI18n } from "@/libs/i18n/I18nProvider";
import { LanguageButton } from "@/components/ui/LanguageButton";
import { ThemeButton } from "@/components/ui/ThemeButton";
import { Icon } from "./icons";

const KIND_ICONS: Record<SearchEntry["kind"], IconName> = {
  page: "overview",
  order: "receipt",
  product: "box",
};

const KIND_LABEL_KEYS: Record<SearchEntry["kind"], TranslationKey> = {
  page: "header.search.kind.page",
  order: "header.search.kind.order",
  product: "header.search.kind.product",
};

const NOTIFICATION_TONE_STYLES: Record<
  NotificationItem["tone"],
  { wrapper: string; icon: IconName }
> = {
  primary: {
    wrapper: "bg-red-50 text-[#DC2626] dark:bg-red-500/10 dark:text-red-400",
    icon: "bell",
  },
  warning: {
    wrapper:
      "bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400",
    icon: "alert",
  },
  success: {
    wrapper:
      "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400",
    icon: "check",
  },
  neutral: {
    wrapper: "bg-[var(--surface-hover)] text-[var(--text-muted-color)]",
    icon: "receipt",
  },
};

export interface DashboardHeaderProps {
  onOpenSidebar: () => void;
  /** Optional primary action button rendered at the end of the controls. */
  actions?: ReactNode;
  /** Optional callback fired whenever the global search query changes. */
  onSearchChange?: (query: string) => void;
  className?: string;
}

export function DashboardHeader({
  onOpenSidebar,
  actions,
  onSearchChange,
  className,
}: DashboardHeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { t, lang } = useI18n();

  const routeMeta = getRouteMeta(pathname);

  const [query, setQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);
  useClickOutside(searchRef, () => setSearchFocused(false), searchFocused);

  const [notifications, setNotifications] =
    useState<NotificationItem[]>(initialNotifications);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const notificationsRef = useRef<HTMLDivElement>(null);
  useClickOutside(
    notificationsRef,
    () => setNotificationsOpen(false),
    notificationsOpen,
  );

  const unreadCount = notifications.filter((item) => !item.read).length;

  const searchIndex = useMemo<SearchEntry[]>(() => {
    const pages = navItems.map<SearchEntry>((item) => ({
      id: `page:${item.href}`,
      title: t(item.labelKey),
      subtitle: item.href,
      href: item.href,
      kind: "page",
      keywords: [
        t(item.labelKey),
        translate("en", item.labelKey),
        item.href,
      ].join(" "),
    }));

    const orders = recentOrders.map<SearchEntry>((order) => ({
      id: `order:${order.id}`,
      title: order.id,
      subtitle: `${order.customer} · ${t(order.productKey)}`,
      href: "/orders",
      kind: "order",
      keywords: [
        order.id,
        order.customer,
        t(order.productKey),
        translate("en", order.productKey),
      ].join(" "),
    }));

    const products = lowStockItems.map<SearchEntry>((item) => ({
      id: `product:${item.id}`,
      title: t(item.nameKey),
      subtitle: item.sku,
      href: "/stock",
      kind: "product",
      keywords: [
        item.sku,
        t(item.nameKey),
        translate("en", item.nameKey),
      ].join(" "),
    }));

    return [...pages, ...orders, ...products];
  }, [t]);

  const normalizedQuery = query.trim().toLocaleLowerCase(getIntlLocale(lang));
  const searchResults = useMemo(() => {
    if (!normalizedQuery) {
      return [];
    }

    return searchIndex
      .filter((entry) => {
        const haystack = `${entry.title} ${entry.subtitle} ${entry.keywords}`
          .toLocaleLowerCase(getIntlLocale(lang));
        return haystack.includes(normalizedQuery);
      })
      .slice(0, 6);
  }, [searchIndex, normalizedQuery, lang]);

  const showSearchPanel = searchFocused;

  const handleQueryChange = (value: string) => {
    setQuery(value);
    setSearchFocused(true);
    onSearchChange?.(value);
  };

  const clearSearch = () => {
    setQuery("");
    onSearchChange?.("");
    setSearchFocused(false);
    searchInputRef.current?.blur();
  };

  const handleResultSelect = (entry: SearchEntry) => {
    router.push(entry.href);
    setQuery("");
    onSearchChange?.("");
    setSearchFocused(false);
    searchInputRef.current?.blur();
  };

  const markAsRead = (id: string) => {
    setNotifications((current) =>
      current.map((item) =>
        item.id === id ? { ...item, read: true } : item,
      ),
    );
  };

  const markAllAsRead = () => {
    setNotifications((current) =>
      current.map((item) => ({ ...item, read: true })),
    );
  };

  const todayIso = useTodayIso();
  const dateLabel = useMemo(
    () => (todayIso ? formatLongDate(new Date(todayIso), lang) : ""),
    [todayIso, lang],
  );

  return (
    <header
      className={cn(
        "sticky top-0 z-30 border-b border-[var(--border-color)] bg-[var(--bg)]",
        className,
      )}
    >
      <div className="flex flex-col gap-3 px-4 py-4 md:px-6 lg:px-8 xl:flex-row xl:items-center xl:justify-between">
        <div className="min-w-0">
          <h1 className="truncate text-xl font-extrabold tracking-tight text-[var(--text-default-color)] sm:text-2xl">
            {t(routeMeta.titleKey)}
          </h1>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-[var(--text-muted-color)]">
            <span>{t(routeMeta.subtitleKey)}</span>
            <span
              aria-hidden="true"
              className="hidden h-1 w-1 rounded-full bg-[var(--text-muted-color)] sm:inline-block"
            />
            <span
              suppressHydrationWarning
              className="inline-flex items-center gap-1.5"
            >
              <Icon name="calendar" className="h-3.5 w-3.5" />
              {dateLabel}
            </span>
          </div>
        </div>

        <div className="flex min-w-0 items-center gap-2">
          <div ref={searchRef} className="relative min-w-0 flex-1 sm:w-48 sm:flex-none lg:w-64">
            <Icon
              name="search"
              className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted-color)]"
            />
            <input
              ref={searchInputRef}
              type="search"
              value={query}
              onChange={(event) => handleQueryChange(event.target.value)}
              onFocus={() => setSearchFocused(true)}
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  setSearchFocused(false);
                  searchInputRef.current?.blur();
                }
                if (event.key === "Enter" && searchResults[0]) {
                  event.preventDefault();
                  handleResultSelect(searchResults[0]);
                }
              }}
              placeholder={t("header.searchPlaceholder")}
              aria-label={t("header.searchLabel")}
              role="combobox"
              aria-expanded={showSearchPanel}
              aria-controls="dashboard-search-panel"
              aria-autocomplete="list"
              autoComplete="off"
              className="h-10 w-full rounded-xl border border-[var(--border-color)] bg-[var(--surface)] ps-9 pe-9 text-sm text-[var(--text-default-color)] outline-none transition-colors placeholder:text-[var(--text-muted-color)] focus:border-[#DC2626] focus:ring-2 focus:ring-[#DC2626]/15 [&::-webkit-search-cancel-button]:hidden"
            />
            {query ? (
              <button
                type="button"
                onClick={clearSearch}
                aria-label={t("header.searchClear")}
                className="absolute end-2.5 top-1/2 -translate-y-1/2 cursor-pointer rounded-md p-1 text-[var(--text-muted-color)] transition-colors hover:text-[var(--text-default-color)]"
              >
                <Icon name="close" className="h-3.5 w-3.5" strokeWidth={2.2} />
              </button>
            ) : null}

            {showSearchPanel ? (
              <div
                id="dashboard-search-panel"
                className="absolute start-0 top-full z-50 mt-2 w-[min(20rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-[var(--border-color)] bg-[var(--surface)] shadow-xl"
              >
                {normalizedQuery ? (
                  searchResults.length > 0 ? (
                    <ul
                      role="list"
                      aria-label={t("header.searchResultsLabel")}
                      className="max-h-80 divide-y divide-[var(--border-color)] overflow-y-auto py-1"
                    >
                      {searchResults.map((entry) => (
                        <li key={entry.id}>
                          <button
                            type="button"
                            onClick={() => handleResultSelect(entry)}
                            className="flex w-full cursor-pointer items-center gap-3 px-3 py-2.5 text-start transition-colors hover:bg-[var(--surface-hover)] focus-visible:outline-none focus-visible:bg-[var(--surface-hover)]"
                          >
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border-color)] bg-[var(--bg)] text-[var(--text-muted-color)]">
                              <Icon
                                name={KIND_ICONS[entry.kind]}
                                className="h-4 w-4"
                              />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-sm font-bold text-[var(--text-default-color)]">
                                {entry.title}
                              </span>
                              <span className="block truncate text-xs text-[var(--text-muted-color)]">
                                {entry.subtitle}
                              </span>
                            </span>
                            <span className="shrink-0 rounded-full border border-[var(--border-color)] px-2 py-0.5 text-[10px] font-semibold text-[var(--text-muted-color)]">
                              {t(KIND_LABEL_KEYS[entry.kind])}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <div className="flex flex-col items-center gap-2 px-4 py-8 text-center">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-color)] bg-[var(--bg)] text-[var(--text-muted-color)]">
                        <Icon name="search" className="h-4 w-4" />
                      </span>
                      <p className="text-sm font-semibold text-[var(--text-default-color)]">
                        {t("header.searchNoResults")}
                      </p>
                      <p className="text-xs text-[var(--text-muted-color)]">
                        {t("header.searchHint")}
                      </p>
                    </div>
                  )
                ) : (
                  <div className="flex items-center gap-2 px-4 py-3 text-xs text-[var(--text-muted-color)]">
                    <Icon name="search" className="h-4 w-4" />
                    {t("header.searchHint")}
                  </div>
                )}
              </div>
            ) : null}
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <div ref={notificationsRef} className="relative">
              <button
                type="button"
                onClick={() => setNotificationsOpen((open) => !open)}
                aria-label={t("header.notifications")}
                aria-haspopup="true"
                aria-expanded={notificationsOpen}
                title={t("header.notifications")}
                className="relative inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-[var(--border-color)] bg-[var(--surface)] text-[var(--text-default-color)] transition-colors hover:bg-[var(--surface-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626]/40"
              >
                <Icon name="bell" className="h-5 w-5" />
                {unreadCount > 0 ? (
                  <span className="absolute end-2 top-2 h-2 w-2 rounded-full bg-[#DC2626] ring-2 ring-[var(--surface)]">
                    <span className="sr-only">
                      {t("header.unreadNotifications", { count: unreadCount })}
                    </span>
                  </span>
                ) : null}
              </button>

              {notificationsOpen ? (
                <div className="fixed inset-x-3 bottom-3 z-50 max-h-[calc(100dvh-1.5rem)] overflow-y-auto rounded-2xl border border-[var(--border-color)] bg-[var(--surface)] shadow-2xl sm:absolute sm:inset-x-auto sm:bottom-auto sm:end-0 sm:top-full sm:mt-2 sm:w-[22rem] sm:max-h-none sm:overflow-hidden sm:shadow-xl">
                  <div className="flex items-start justify-between gap-3 border-b border-[var(--border-color)] px-4 py-3">
                    <div>
                      <p className="text-sm font-bold text-[var(--text-default-color)]">
                        {t("header.notifications")}
                      </p>
                      <p className="mt-0.5 text-xs text-[var(--text-muted-color)]">
                        {unreadCount > 0
                          ? t("header.unreadNotifications", {
                              count: unreadCount,
                            })
                          : t("header.allRead")}
                      </p>
                    </div>
                    {unreadCount > 0 ? (
                      <button
                        type="button"
                        onClick={markAllAsRead}
                        className="shrink-0 cursor-pointer text-xs font-bold text-[var(--button-color)] transition-colors hover:text-[#B91C1C] focus-visible:outline-none focus-visible:underline dark:hover:text-red-300"
                      >
                        {t("header.markAllRead")}
                      </button>
                    ) : null}
                  </div>

                  {notifications.length > 0 ? (
                    <ul className="max-h-96 divide-y divide-[var(--border-color)] overflow-y-auto">
                      {notifications.map((notification) => {
                        const tone = NOTIFICATION_TONE_STYLES[notification.tone];
                        return (
                          <li key={notification.id}>
                            <button
                              type="button"
                              onClick={() => markAsRead(notification.id)}
                              className={cn(
                                "flex w-full cursor-pointer items-start gap-3 px-4 py-3 text-start transition-colors hover:bg-[var(--surface-hover)] focus-visible:outline-none",
                                !notification.read &&
                                  "bg-red-50/60 dark:bg-red-500/[0.06]",
                              )}
                            >
                              <span
                                className={cn(
                                  "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
                                  tone.wrapper,
                                )}
                              >
                                <Icon name={tone.icon} className="h-4 w-4" />
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="flex items-start justify-between gap-2">
                                  <span
                                    className={cn(
                                      "text-sm text-[var(--text-default-color)]",
                                      notification.read
                                        ? "font-semibold"
                                        : "font-bold",
                                    )}
                                  >
                                    {t(notification.titleKey)}
                                  </span>
                                  {!notification.read ? (
                                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#DC2626]" />
                                  ) : null}
                                </span>
                                <span className="mt-0.5 block text-xs text-[var(--text-muted-color)]">
                                  {t(notification.bodyKey)}
                                </span>
                                <span className="mt-1 block text-[11px] text-[var(--text-muted-color)]">
                                  {formatRelativeMinutes(
                                    notification.minutesAgo,
                                    lang,
                                  )}
                                </span>
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <p className="px-4 py-8 text-center text-sm text-[var(--text-muted-color)]">
                      {t("header.noNotifications")}
                    </p>
                  )}
                </div>
              ) : null}
            </div>

            <ThemeButton />
            <LanguageButton />

            <button
              type="button"
              onClick={onOpenSidebar}
              aria-label={t("header.openSidebar")}
              title={t("header.openSidebar")}
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-[var(--border-color)] bg-[var(--surface)] text-[var(--text-default-color)] transition-colors hover:bg-[var(--surface-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626]/40 md:hidden"
            >
              <Icon name="menu" className="h-5 w-5" />
            </button>
          </div>

          {actions ? (
            <div className="hidden shrink-0 items-center gap-2 sm:flex">
              {actions}
            </div>
          ) : null}
        </div>
      </div>
    </header>
  );
}
