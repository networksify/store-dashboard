import type {
  KpiDatum,
  LowStockItem,
  NavItem,
  NotificationItem,
  Order,
  SalesSeriesMap,
} from "@/constants/dashboard";

export const navItems: NavItem[] = [
  { href: "/", labelKey: "nav.overview", icon: "overview" },
  { href: "/stock", labelKey: "nav.stock", icon: "box" },
  { href: "/sales", labelKey: "nav.sales", icon: "trending" },
  { href: "/orders", labelKey: "nav.orders", icon: "receipt" },
  { href: "/employees", labelKey: "nav.employees", icon: "users" },
  { href: "/settings", labelKey: "nav.settings", icon: "settings" },
];

export const kpiData: KpiDatum[] = [
  {
    id: "revenue",
    labelKey: "overview.kpi.revenue",
    value: 128450,
    format: "currency",
    delta: 12.5,
    icon: "wallet",
  },
  {
    id: "orders",
    labelKey: "overview.kpi.orders",
    value: 1428,
    format: "number",
    delta: 8.2,
    icon: "cart",
  },
  {
    id: "customers",
    labelKey: "overview.kpi.customers",
    value: 312,
    format: "number",
    delta: 4.6,
    icon: "users",
  },
  {
    id: "lowStock",
    labelKey: "overview.kpi.lowStock",
    value: 4,
    format: "number",
    delta: -2.1,
    invertDelta: true,
    icon: "alert",
  },
];

/**
 * Daily revenue series for each selectable time range.
 * 7d → 7 daily points, 30d → 15 points (every 2 days), 90d → 18 points (every 5 days).
 */
export const salesSeries: SalesSeriesMap = {
  "7d": [12400, 15100, 13800, 17600, 16400, 21300, 19700],
  "30d": [
    11800, 13600, 12900, 15200, 14800, 17100, 16200, 18400, 17600, 20100,
    19400, 22600, 21800, 24300, 25900,
  ],
  "90d": [
    9800, 10400, 11200, 12100, 11800, 13500, 14200, 13900, 15800, 16600, 17100,
    18300, 17900, 19800, 21400, 22100, 23600, 25200,
  ],
};

export const recentOrders: Order[] = [
  {
    id: "ORD-1048",
    customer: "Layla Hassan",
    productKey: "product.arabicCoffee",
    items: 3,
    amount: 248,
    status: "pending",
    date: "2026-12-26T09:42:00.000Z",
    payment: "card",
    channel: "online",
  },
  {
    id: "ORD-1047",
    customer: "Omar Saleh",
    productKey: "product.medjoolDates",
    items: 2,
    amount: 156,
    status: "processing",
    date: "2026-12-26T08:15:00.000Z",
    payment: "wallet",
    channel: "online",
  },
  {
    id: "ORD-1046",
    customer: "Sara Al-Ahmad",
    productKey: "product.oliveOil",
    items: 4,
    amount: 312,
    status: "shipped",
    date: "2026-12-25T17:30:00.000Z",
    payment: "card",
    channel: "phone",
  },
  {
    id: "ORD-1045",
    customer: "Khalid Mansour",
    productKey: "product.honey",
    items: 1,
    amount: 89,
    status: "delivered",
    date: "2026-12-25T13:05:00.000Z",
    payment: "cash",
    channel: "inStore",
  },
  {
    id: "ORD-1044",
    customer: "Noura Abdullah",
    productKey: "product.greenTea",
    items: 5,
    amount: 175,
    status: "delivered",
    date: "2026-12-25T10:48:00.000Z",
    payment: "card",
    channel: "online",
  },
  {
    id: "ORD-1043",
    customer: "Youssef Karim",
    productKey: "product.spices",
    items: 2,
    amount: 64,
    status: "cancelled",
    date: "2026-12-24T16:20:00.000Z",
    payment: "cash",
    channel: "inStore",
  },
  {
    id: "ORD-1042",
    customer: "Mariam Ali",
    productKey: "product.freshMilk",
    items: 6,
    amount: 108,
    status: "delivered",
    date: "2026-12-24T11:12:00.000Z",
    payment: "wallet",
    channel: "online",
  },
  {
    id: "ORD-1041",
    customer: "Tariq Zayed",
    productKey: "product.paperCups",
    items: 3,
    amount: 72,
    status: "processing",
    date: "2026-12-24T09:00:00.000Z",
    payment: "card",
    channel: "phone",
  },
];

export const lowStockItems: LowStockItem[] = [
  {
    id: "arabic-coffee-250",
    nameKey: "product.arabicCoffee",
    sku: "COF-250",
    stock: 4,
    threshold: 15,
    restockQuantity: 40,
  },
  {
    id: "fresh-milk-1l",
    nameKey: "product.freshMilk",
    sku: "MLK-1L",
    stock: 6,
    threshold: 20,
    restockQuantity: 48,
  },
  {
    id: "paper-cups-50",
    nameKey: "product.paperCups",
    sku: "CUP-50",
    stock: 12,
    threshold: 50,
    restockQuantity: 100,
  },
  {
    id: "medjool-dates-500",
    nameKey: "product.medjoolDates",
    sku: "DAT-500",
    stock: 3,
    threshold: 10,
    restockQuantity: 24,
  },
];

export const initialNotifications: NotificationItem[] = [
  {
    id: "notif-1",
    titleKey: "notification.newOrder.title",
    bodyKey: "notification.newOrder.body",
    minutesAgo: 4,
    read: false,
    tone: "primary",
  },
  {
    id: "notif-2",
    titleKey: "notification.lowStock.title",
    bodyKey: "notification.lowStock.body",
    minutesAgo: 18,
    read: false,
    tone: "warning",
  },
  {
    id: "notif-3",
    titleKey: "notification.payout.title",
    bodyKey: "notification.payout.body",
    minutesAgo: 65,
    read: true,
    tone: "success",
  },
  {
    id: "notif-4",
    titleKey: "notification.review.title",
    bodyKey: "notification.review.body",
    minutesAgo: 140,
    read: true,
    tone: "neutral",
  },
];
