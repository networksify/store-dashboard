import type { TranslationKey } from "@/configs/translate/dictionary";

export type IconName =
  | "store"
  | "overview"
  | "box"
  | "receipt"
  | "trending"
  | "users"
  | "settings"
  | "user"
  | "logout"
  | "search"
  | "bell"
  | "sun"
  | "moon"
  | "globe"
  | "menu"
  | "close"
  | "chevronDown"
  | "arrowUpRight"
  | "arrowDownRight"
  | "wallet"
  | "cart"
  | "alert"
  | "refresh"
  | "check"
  | "filter"
  | "calendar"
  | "clock"
  | "creditCard"
  | "banknote"
  | "smartphone";

export interface NavItem {
  href: string;
  labelKey: TranslationKey;
  icon: IconName;
}

export type SalesRange = "7d" | "30d" | "90d";

export type SalesSeriesMap = Record<SalesRange, number[]>;

export interface KpiDatum {
  id: string;
  labelKey: TranslationKey;
  value: number;
  format: "currency" | "number";
  delta: number;
  invertDelta?: boolean;
  icon: IconName;
}

export type OrderStatus =
  | "pending"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled";

export type PaymentMethod = "card" | "cash" | "wallet";
export type OrderChannel = "online" | "inStore" | "phone";

export interface Order {
  id: string;
  customer: string;
  productKey: TranslationKey;
  items: number;
  amount: number;
  status: OrderStatus;
  date: string;
  payment: PaymentMethod;
  channel: OrderChannel;
}

export interface LowStockItem {
  id: string;
  nameKey: TranslationKey;
  sku: string;
  stock: number;
  threshold: number;
  restockQuantity: number;
}

export interface NotificationItem {
  id: string;
  titleKey: TranslationKey;
  bodyKey: TranslationKey;
  minutesAgo: number;
  read: boolean;
  tone: "primary" | "warning" | "success" | "neutral";
}

export interface SearchEntry {
  id: string;
  title: string;
  subtitle: string;
  href: string;
  kind: "page" | "order" | "product";
  keywords: string;
}
