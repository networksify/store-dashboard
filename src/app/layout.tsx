import type { Metadata } from "next";
import "./globals.css";
import { ThemeSync } from "@/components/static/ThemeSync";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { themeStyles } from "@/configs/colors_mode";
import { I18nProvider } from "@/libs/i18n/I18nProvider";

export const metadata: Metadata = {
  title: "Store Dashboard",
  description: "Store overview, sales, orders and inventory dashboard",
};

const initScript = `
(function () {
  var root = document.documentElement;
  try {
    var storedTheme = localStorage.getItem("theme");
    var theme = storedTheme === "light" || storedTheme === "dark"
      ? storedTheme
      : (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    root.classList.toggle("dark", theme === "dark");
    root.setAttribute("data-theme", theme);

    var storedLang = localStorage.getItem("lang");
    var lang = storedLang === "en" || storedLang === "ar" || storedLang === "tr" ? storedLang : "en";
    root.lang = lang;
    root.dir = lang === "ar" ? "rtl" : "ltr";
  } catch (error) {
    root.classList.add("dark");
    root.setAttribute("data-theme", "dark");
    root.lang = "en";
    root.dir = "ltr";
  }
})();
`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      dir="ltr"
      suppressHydrationWarning
      className="h-full antialiased"
    >
      <head>
        <style dangerouslySetInnerHTML={{ __html: themeStyles }} />
        <script dangerouslySetInnerHTML={{ __html: initScript }} />
      </head>
      <body className="min-h-full">
        <I18nProvider>
          <ThemeSync />
          <DashboardShell>{children}</DashboardShell>
        </I18nProvider>
      </body>
    </html>
  );
}
