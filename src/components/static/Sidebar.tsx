"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { navItems } from "@/configs/dashboard/mockData";
import { cn } from "@/libs/cn";
import { useI18n } from "@/libs/i18n/I18nProvider";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/dashboard/icons";
import { AccountP } from "@/components/ui/sidebar/AccountP";
import { SidebarHeader } from "@/components/ui/sidebar/SidebarHeader";

export interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export default function SideBar({ mobileOpen, onCloseMobile }: SidebarProps) {
  const pathname = usePathname();
  const { t } = useI18n();
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [loggedOut, setLoggedOut] = useState(false);
  const loggedOutTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (loggedOutTimer.current) {
        clearTimeout(loggedOutTimer.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!mobileOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onCloseMobile();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [mobileOpen, onCloseMobile]);

  useEffect(() => {
    if (!confirmLogout) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setConfirmLogout(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [confirmLogout]);

  const handleConfirmLogout = () => {
    setConfirmLogout(false);
    setLoggedOut(true);

    try {
      localStorage.removeItem("store_session");
    } catch {
      // Logging out should still succeed if storage is unavailable.
    }

    if (loggedOutTimer.current) {
      clearTimeout(loggedOutTimer.current);
    }
    loggedOutTimer.current = setTimeout(() => setLoggedOut(false), 2400);
  };

  const sidebarContent = (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center justify-between gap-2">
        <SidebarHeader />
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label={t("sidebar.closeMenu")}
          className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[var(--border-color)] text-[var(--text-muted-color)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--text-default-color)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626]/40 md:hidden"
        >
          <Icon name="close" className="h-4 w-4" strokeWidth={2.2} />
        </button>
      </div>

      <nav
        aria-label={t("sidebar.navigation")}
        className="mt-8 flex-1 overflow-y-auto"
      >
        <ul className="flex flex-col gap-1.5">
          {navItems.map((item) => {
            const isCurrent = pathname === item.href;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={onCloseMobile}
                  aria-current={isCurrent ? "page" : undefined}
                  className={cn(
                    "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626]/40",
                    isCurrent
                      ? "bg-[var(--surface-hover)] text-[var(--button-color)]"
                      : "text-[var(--text-muted-color)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-default-color)]",
                  )}
                >
                  <Icon
                    name={item.icon}
                    className={cn(
                      "h-5 w-5 transition-colors",
                      isCurrent
                        ? "text-[var(--button-color)]"
                        : "text-[var(--text-muted-color)] group-hover:text-[var(--text-default-color)]",
                    )}
                  />
                  <span className="min-w-0 flex-1 truncate">
                    {t(item.labelKey)}
                  </span>
                  {isCurrent ? (
                    <span
                      aria-hidden="true"
                      className="h-2 w-2 shrink-0 rounded-full bg-[#DC2626]"
                    />
                  ) : null}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="mt-6 border-t border-[var(--border-color)] pt-5">
        <AccountP />
        <Button
          title={loggedOut ? t("sidebar.loggedOut") : t("sidebar.logout")}
          onClick={() => setConfirmLogout(true)}
          disabled={loggedOut}
          ariaLabel={t("sidebar.logout")}
          className="mt-4 w-full"
        />
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile drawer */}
      <div
        className={cn(
          "fixed inset-0 z-50 md:hidden",
          mobileOpen ? "pointer-events-auto" : "pointer-events-none",
        )}
        aria-hidden={!mobileOpen}
        inert={!mobileOpen}
      >
        <div
          className={cn(
            "absolute inset-0 bg-[var(--overlay)] backdrop-blur-[1px] transition-opacity duration-300",
            mobileOpen ? "opacity-100" : "opacity-0",
          )}
          onClick={onCloseMobile}
        />
        <aside
          role="dialog"
          aria-modal="true"
          aria-label={t("sidebar.navigation")}
          className={cn(
            "absolute start-0 top-0 flex h-dvh w-72 max-w-[85vw] flex-col border-e border-[var(--border-color)] bg-[var(--bg-secondary)] p-5 shadow-2xl transition-transform duration-300 ease-out",
            mobileOpen
              ? "translate-x-0"
              : "-translate-x-full rtl:translate-x-full",
          )}
        >
          {sidebarContent}
        </aside>
      </div>

      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col overflow-y-auto border-e border-[var(--border-color)] bg-[var(--bg-secondary)] p-5 md:flex lg:w-72 lg:p-6">
        {sidebarContent}
      </aside>

      {/* Logout confirmation */}
      {confirmLogout ? (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-[var(--overlay)] backdrop-blur-[1px]"
            onClick={() => setConfirmLogout(false)}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="logout-dialog-title"
            className="relative z-10 w-full max-w-sm rounded-2xl border border-[var(--border-color)] bg-[var(--surface)] p-5 shadow-2xl"
          >
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50 text-[#DC2626] dark:bg-red-500/10 dark:text-red-400">
                <Icon name="logout" className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <h2
                  id="logout-dialog-title"
                  className="text-base font-bold text-[var(--text-default-color)]"
                >
                  {t("sidebar.logoutConfirmTitle")}
                </h2>
                <p className="mt-1 text-sm text-[var(--text-muted-color)]">
                  {t("sidebar.logoutConfirmBody")}
                </p>
              </div>
            </div>
            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmLogout(false)}
                autoFocus
                className="cursor-pointer rounded-xl border border-[var(--border-color)] px-4 py-2.5 text-sm font-bold text-[var(--text-default-color)] transition-colors hover:bg-[var(--surface-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626]/40"
              >
                {t("sidebar.cancel")}
              </button>
              <Button
                title={t("sidebar.confirmLogout")}
                onClick={handleConfirmLogout}
              />
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
