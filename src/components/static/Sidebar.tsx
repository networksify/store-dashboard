"use client";

import { sidebar } from "@/configs/translate/config";
import { applyLanguage } from "@/libs/funcs/languageDetection";
import { useLanguage } from "@/libs/funcs/useLanguage";
import { useEffect, useState } from "react";
import { SidebarHeader } from "../ui/sidebar/SidebarHeader";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LinkCircle } from "../ui/sidebar/LinkCircle";
import { AccountP } from "../ui/sidebar/AccountP";
import { Button } from "../ui/Button";
import { LanguageButton } from "../ui/LanguageButton";
import { ThemeButton } from "../ui/ThemeButton";

export default function SideBar() {
  const pathname = usePathname();
  const lang = useLanguage();
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    applyLanguage(lang);
  }, [lang]);

  useEffect(() => {
    setIsOpen(false);
  }, [pathname]);

  const links = [
    { title: sidebar[lang]?.overview, href: "/" },
    { title: sidebar[lang]?.stock, href: "/stock" },
    { title: sidebar[lang]?.settings, href: "/settings" },
    { title: sidebar[lang]?.sales, href: "/sales" },
    { title: sidebar[lang]?.employees, href: "/employees" },
    { title: sidebar[lang]?.orders, href: "/orders" },
  ];

  const sidebarContent = (
    <>
      <div className="flex items-center justify-between gap-2">
        <SidebarHeader />
        <div className="flex items-center gap-2">
          <ThemeButton />
          <LanguageButton />
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            aria-label="Close menu"
            className="md:hidden rounded-lg border border-[color:var(--glass-border)] px-2.5 py-1 text-sm text-[color:var(--text-muted-color)] transition-colors duration-200 hover:text-[color:var(--text-hove-color)]"
          >
            ✕
          </button>
        </div>
      </div>

      <hr className="border-[color:var(--glass-border)]" />

      <nav className="flex-1">
        <ul className="flex flex-col gap-4 lg:gap-6">
          {links.map((item) => {
            const isCurrent = pathname === item.href;
            return (
              <li key={item.href} className="flex items-center gap-1">
                <div
                  className={`transition-transform duration-300 ease-out ${
                    isCurrent ? "scale-125" : "scale-90 opacity-60"
                  }`}
                >
                  <LinkCircle isCurrent={isCurrent} />
                </div>
                <Link
                  href={item.href}
                  className={`font-semibold transition-all duration-300 ease-out hover:text-[color:var(--text-hove-color)] ${
                    isCurrent
                      ? "translate-x-3 rtl:-translate-x-3 text-lg lg:text-xl text-[color:var(--text-focus-color)]"
                      : "text-[color:var(--text-muted-color)] text-base"
                  }`}
                >
                  {item.title}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <hr className="border-[color:var(--glass-border)]" />

      <div className="w-full gap-4 flex flex-col">
        <AccountP />
        <Button
          title="Logout"
          onClick={() => console.log("Logout")}
          className="w-full"
        />
      </div>
    </>
  );

  return (
    <>
      {/* شريط الموبايل العلوي */}
      <div className="md:hidden sticky top-0 z-30 flex w-full items-center justify-between border-b border-[color:var(--glass-border)] glass px-4 py-3">
        <span className="font-bold text-base">
          {sidebar[lang]?.title ?? "Store"}
        </span>
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Open menu"
          className="rounded-lg border border-[color:var(--glass-border)] px-3 py-1.5 text-sm font-medium transition-transform duration-200 active:scale-95"
        >
          ☰
        </button>
      </div>

      {/* قائمة الموبايل المنزلقة بأنيميشن سلس */}
      <div
        className={`fixed inset-0 z-40 flex md:hidden transition-opacity duration-300 ${
          isOpen
            ? "pointer-events-auto opacity-100"
            : "pointer-events-none opacity-0"
        }`}
      >
        <div
          className="fixed inset-0 bg-[var(--overlay)] backdrop-blur-[1px]"
          onClick={() => setIsOpen(false)}
        />
        <aside
          className={`relative z-50 w-72 max-w-[85vw] glass border-e border-e-[color:var(--glass-border)] h-dvh overflow-y-auto flex flex-col gap-6 p-6 justify-between transition-transform duration-300 ease-out ${
            isOpen
              ? "translate-x-0 rtl:translate-x-0"
              : "-translate-x-full rtl:translate-x-full"
          }`}
        >
          {sidebarContent}
        </aside>
      </div>

      {/* الـ Sidebar الثابت على الشاشات المتوسطة والكبيرة */}
      <aside className="hidden md:flex md:w-64 lg:w-72 shrink-0 glass border-e border-e-[color:var(--glass-border)] min-h-screen overflow-y-auto flex-col gap-6 lg:gap-10 p-5 lg:p-8 justify-between">
        {sidebarContent}
      </aside>
    </>
  );
}
