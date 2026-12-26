import type { Lang } from "@/constants/interfaces";

const INTL_LOCALES: Record<Lang, string> = {
  en: "en-US",
  ar: "ar-EG",
  tr: "tr-TR",
};

export function getIntlLocale(lang: Lang): string {
  return INTL_LOCALES[lang] ?? "en-US";
}

export function formatCurrency(value: number, lang: Lang): string {
  return new Intl.NumberFormat(getIntlLocale(lang), {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatCurrencyPrecise(value: number, lang: Lang): string {
  return new Intl.NumberFormat(getIntlLocale(lang), {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatCompactCurrency(value: number, lang: Lang): string {
  return new Intl.NumberFormat(getIntlLocale(lang), {
    style: "currency",
    currency: "USD",
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}

export function formatNumber(value: number, lang: Lang): string {
  return new Intl.NumberFormat(getIntlLocale(lang)).format(value);
}

export function formatPercent(value: number, lang: Lang): string {
  return new Intl.NumberFormat(getIntlLocale(lang), {
    style: "percent",
    maximumFractionDigits: 1,
    signDisplay: "never",
  }).format(Math.abs(value) / 100);
}

export function formatOrderDate(iso: string, lang: Lang): string {
  return new Intl.DateTimeFormat(getIntlLocale(lang), {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(iso));
}

export function formatOrderDateTime(iso: string, lang: Lang): string {
  return new Intl.DateTimeFormat(getIntlLocale(lang), {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function formatLongDate(date: Date, lang: Lang): string {
  return new Intl.DateTimeFormat(getIntlLocale(lang), {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

export function formatRelativeMinutes(
  minutesAgo: number,
  lang: Lang,
): string {
  return new Intl.RelativeTimeFormat(getIntlLocale(lang), {
    numeric: "auto",
  }).format(-minutesAgo, "minute");
}

export function formatChartLabel(
  date: Date,
  range: "7d" | "30d" | "90d",
  lang: Lang,
): string {
  const locale = getIntlLocale(lang);

  if (range === "7d") {
    return new Intl.DateTimeFormat(locale, { weekday: "short" }).format(date);
  }

  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
  }).format(date);
}
